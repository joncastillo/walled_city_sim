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
	UMaterialInterface* Parent(const FGlbLook& Look)
	{
		const bool bBlended = Look.Blend == EGlbBlend::Blended, bCutOut = Look.Blend == EGlbBlend::CutOut;
		const TCHAR* Blend = bBlended ? TEXT("Blended") : bCutOut ? TEXT("CutOut") : TEXT("Solid");
		const FString Name = FString::Printf(TEXT("M_Chunk_%s%s"), Blend, Look.bTwoSided ? TEXT("_TwoSided") : TEXT(""));
		UMaterialInterface* Found = LoadObject<UMaterialInterface>(nullptr, *FString::Printf(TEXT("/Game/Surfaces/%s.%s"), *Name, *Name));
		if (!Found) UE_LOG(LogKowloon, Error, TEXT("Surface %s is missing. Run Tools/make_surfaces.py."), *Name);
		return Found ? Found : UMaterial::GetDefaultMaterial(MD_Surface);
	}

	// The materials of one chunk while its pictures are on the way. They are held firmly so they outlive the wait.
	struct FWait
	{
		TArray<TStrongObjectPtr<UMaterialInstanceDynamic>> Made;
		int32 Left = 1;
		Surfaces::FMade Then;

		void OneDone()
		{
			if (--Left) return;
			TArray<UMaterialInterface*> All;
			for (const TStrongObjectPtr<UMaterialInstanceDynamic>& One : Made) All.Add(One.Get());
			Then(All);
		}
	};
}

void Surfaces::Make(UObject* Owner, const TSharedRef<const FGlbFile>& File, UPictureStore& Pictures, FMade Then)
{
	const TSharedRef<FWait> Wait = MakeShared<FWait>();
	// The export is made at night, with every bulb and sign lit. They stay lit by day, as in the covered lanes.
	const bool bNight = !FParse::Param(FCommandLine::Get(), TEXT("LampsOff"));
	const bool bUseWebBakes = !FParse::Param(FCommandLine::Get(), TEXT("NoWebBakes"));
	// The web game lights the lane with a few moving lights and lets lamp glass merely look bright. Here the glass is
	// the light: it has to glow this many times brighter to light the lane by itself. -LampGlow=TIMES tries another.
	float LampGlow = 20.f;
	FParse::Value(FCommandLine::Get(), TEXT("LampGlow="), LampGlow);
	Wait->Then = MoveTemp(Then);
	for (const FGlbLook& Look : File->Looks)
	{
		UMaterialInstanceDynamic* Surface = UMaterialInstanceDynamic::Create(Parent(Look), Owner);
		Wait->Made.Emplace(Surface);
		Surface->SetVectorParameterValue(TEXT("Tint"), Look.Colour);
		const bool bDark = Look.bLamp && !bNight;
		Surface->SetVectorParameterValue(TEXT("Glow"), bDark ? FLinearColor::Black : Look.bLamp ? Look.Glow * LampGlow : Look.Glow);
		Surface->SetScalarParameterValue(TEXT("Roughness"), Look.Roughness);
		Surface->SetScalarParameterValue(TEXT("Metalness"), Look.Metalness);
		Surface->SetVectorParameterValue(TEXT("NormalScale"), FLinearColor(Look.NormalScale.X, Look.NormalScale.Y, 1.f));
		Surface->SetScalarParameterValue(TEXT("Cutoff"), Look.Cutoff);
		// Only a lit lamp shows its own colour whatever the light. The web game draws other things that way too, with
		// their shading painted on; under traced light they would glow, so here they are lit like any surface.
		Surface->SetScalarParameterValue(TEXT("Unlit"), Look.bUnlit && Look.bLamp && bNight ? 1.f : 0.f);
		const auto Ask = [&](int32 Picture, const TCHAR* Slot, const TCHAR* Switch, bool bColour)
		{
			if (!File->Pictures.IsValidIndex(Picture) || File->Pictures[Picture].Address.IsEmpty()) return;
			Wait->Left++;
			const TWeakObjectPtr<UMaterialInstanceDynamic> Into(Surface);
			const FName SlotName(Slot), SwitchName(Switch);
			const FGlbPicture& From = File->Pictures[Picture];
			Pictures.Want(From.Address, bColour, From.bRepeat, [Wait, Into, SlotName, SwitchName](UTexture2D* Arrived)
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
	// The count started at one so that pictures which arrive at once cannot finish the wait early.
	Wait->OneDone();
}
