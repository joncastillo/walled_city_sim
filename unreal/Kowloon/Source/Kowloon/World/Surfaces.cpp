#include "World/Surfaces.h"
#include "World/GlbFile.h"
#include "World/PictureStore.h"
#include "Kowloon.h"
#include "Engine/Texture2D.h"
#include "Materials/Material.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "Misc/CommandLine.h"
#include "UObject/StrongObjectPtr.h"

namespace
{
	// Standing water: dark, see-through and almost perfectly smooth. The engine dims the reflections of a see-through
	// surface with its opacity, and water is nothing but reflections, so it gets a solid surface cut to the pool's shape.
	bool IsWater(const FGlbLook& Look)
	{
		return Look.Blend == EGlbBlend::Blended && !Look.bLamp && !Look.bUnlit && Look.Roughness < .06f
			&& FMath::Max3(Look.Colour.R, Look.Colour.G, Look.Colour.B) < .05f;
	}

	UMaterialInterface* Parent(const FGlbLook& Look)
	{
		const bool bBlended = Look.Blend == EGlbBlend::Blended, bCutOut = Look.Blend == EGlbBlend::CutOut;
		const TCHAR* Blend = bBlended ? TEXT("Blended") : bCutOut ? TEXT("CutOut") : TEXT("Solid");
		const FString Name = IsWater(Look) ? FString(TEXT("M_Chunk_Water"))
			: FString::Printf(TEXT("M_Chunk_%s%s"), Blend, Look.bTwoSided ? TEXT("_TwoSided") : TEXT(""));
		UMaterialInterface* Found = LoadObject<UMaterialInterface>(nullptr, *FString::Printf(TEXT("/Game/Surfaces/%s.%s"), *Name, *Name));
		if (!Found) UE_LOG(LogKowloon, Error, TEXT("Surface %s is missing. Run Tools/make_surfaces.py."), *Name);
		return Found ? Found : UMaterial::GetDefaultMaterial(MD_Surface);
	}

	// The materials of one chunk while its pictures are on the way. They are held firmly so they outlive the wait.
	struct FWait
	{
		TArray<TStrongObjectPtr<UMaterialInstanceDynamic>> Made;
		int32 Left = 1;
		TFunction<void()> Complete;

		void OneDone()
		{
			if (--Left == 0) Complete();
		}
	};
}

bool Surfaces::UsesWebBakes()
{
	return !FParse::Param(FCommandLine::Get(), TEXT("LampsOff"))
		&& FParse::Param(FCommandLine::Get(), TEXT("WebBakes"))
		&& !FParse::Param(FCommandLine::Get(), TEXT("NoWebBakes"));
}

void Surfaces::Make(UObject* Owner, const TSharedRef<const FGlbFile>& File, UPictureStore& Pictures,
	FMade MaterialsCreated, TFunction<void()> PicturesReady)
{
	const TSharedRef<FWait> Wait = MakeShared<FWait>();
	// The export is made at night, with every bulb and sign lit. They stay lit by day, as in the covered lanes.
	const bool bLampsOn = !FParse::Param(FCommandLine::Get(), TEXT("LampsOff"));
	// Some web lightmaps contain sky fill. Use local fixtures for normal play and keep the maps for comparison.
	const bool bUseWebBakes = UsesWebBakes();
	// Point lights supply the spill, so the fixture glass only needs enough emission to look lit.
	float LampGlow = 3.f;
	FParse::Value(FCommandLine::Get(), TEXT("LampGlow="), LampGlow);
	Wait->Complete = MoveTemp(PicturesReady);
	for (const FGlbLook& Look : File->Looks)
	{
		UMaterialInstanceDynamic* Surface = UMaterialInstanceDynamic::Create(Parent(Look), Owner);
		Wait->Made.Emplace(Surface);
		const bool bDark = Look.bLamp && !bLampsOn;
		// Lamp glass drawn in its own colour has no glow of its own, so its colour carries the lamp's strength.
		const float Shine = Look.bUnlit && Look.bLamp && bLampsOn ? LampGlow : 1.f;
		Surface->SetVectorParameterValue(TEXT("Tint"), FLinearColor(Look.Colour.R * Shine, Look.Colour.G * Shine, Look.Colour.B * Shine, Look.Colour.A));
		// The web game gives painted and printed things a faint light of their own, to read in the dark. Under traced
		// light that looks like glowing paint. Lamps and brighter things, such as screens, keep theirs.
		const bool bReadingLight = !Look.bLamp && FMath::Max3(Look.Glow.R, Look.Glow.G, Look.Glow.B) < .2f;
		// A silvered mirror spreads no light. Any roughness makes the traced reflection blurred and noisy.
		const bool bMirror = Look.Metalness >= .99f && Look.Roughness < .05f;
		Surface->SetVectorParameterValue(TEXT("Glow"), bDark || bReadingLight ? FLinearColor::Black : Look.bLamp ? Look.Glow * LampGlow : Look.Glow);
		Surface->SetScalarParameterValue(TEXT("Roughness"), bMirror ? 0.f : Look.Roughness);
		Surface->SetScalarParameterValue(TEXT("Metalness"), Look.Metalness);
		Surface->SetVectorParameterValue(TEXT("NormalScale"), FLinearColor(Look.NormalScale.X, Look.NormalScale.Y, 1.f));
		Surface->SetScalarParameterValue(TEXT("Cutoff"), Look.Cutoff);
		// Only a lit lamp shows its own colour whatever the light. The web game draws other things that way too, with
		// their shading painted on; under traced light they would glow, so here they are lit like any surface.
		Surface->SetScalarParameterValue(TEXT("Unlit"), Look.bUnlit && Look.bLamp && bLampsOn ? 1.f : 0.f);
		const auto Ask = [&](int32 Picture, const TCHAR* Slot, const TCHAR* Switch, bool bColour)
		{
			if (!File->Pictures.IsValidIndex(Picture) || File->Pictures[Picture].Address.IsEmpty()) return;
			Wait->Left++;
			const TWeakObjectPtr<UMaterialInstanceDynamic> Into(Surface);
			const FName SlotName(Slot), SwitchName(Switch);
			const FGlbPicture& From = File->Pictures[Picture];
			const bool bCutOut = Look.Blend == EGlbBlend::CutOut && Picture == Look.ColourPicture;
			Pictures.Want(From, bColour, bCutOut, [Wait, Into, SlotName, SwitchName](UTexture2D* Arrived)
			{
				if (Arrived && Into.IsValid())
				{
					Into->SetTextureParameterValue(SlotName, Arrived);
					Into->SetScalarParameterValue(SwitchName, 1.f);
				}
				Wait->OneDone();
			});
		};
		Ask(Look.ColourPicture, TEXT("ColourPicture"), TEXT("HasColourPicture"), true);
		Ask(Look.GlowPicture, TEXT("GlowPicture"), TEXT("HasGlowPicture"), true);
		Ask(Look.NormalPicture, TEXT("NormalPicture"), TEXT("HasNormalPicture"), false);
		Ask(Look.RoughPicture, TEXT("RoughPicture"), TEXT("HasRoughPicture"), false);
		if (bUseWebBakes && Look.BakedGain > 0.f)
		{
			Surface->SetScalarParameterValue(TEXT("BakedGain"), Look.BakedGain * UE_INV_PI);
			Ask(Look.BakedPicture, TEXT("BakedPicture"), TEXT("HasBakedPicture"), true);
		}
	}
	TArray<UMaterialInterface*> Materials;
	Materials.Reserve(Wait->Made.Num());
	for (const TStrongObjectPtr<UMaterialInstanceDynamic>& Surface : Wait->Made) Materials.Add(Surface.Get());
	MaterialsCreated(Materials);
	// The extra count keeps cached pictures from completing the chunk before its mesh is registered.
	Wait->OneDone();
}
