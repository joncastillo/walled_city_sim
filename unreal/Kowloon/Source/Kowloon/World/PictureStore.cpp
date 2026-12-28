#include "World/PictureStore.h"
#include "World/Download.h"
#include "World/GlbFile.h"
#include "Kowloon.h"
#include "Async/Async.h"
#include "Engine/Texture2D.h"
#include "ImageCore.h"
#include "ImageUtils.h"
#include "TextureResource.h"

namespace
{
	// The picture at full size. Half-size copies for the distance are not made yet: adding them by hand tripped the
	// graphics card's size checks (2026-12-26), so far surfaces can shimmer. Returns nothing for a file that is not a
	// picture. Safe on any thread.
	TArray<FImage> Unpack(const TArray<uint8>& Bytes, bool bColour)
	{
		TArray<FImage> Sizes;
		FImage Full;
		if (!FImageUtils::DecompressImage(Bytes.GetData(), Bytes.Num(), Full)) return Sizes;
		if (Full.Format != ERawImageFormat::BGRA8) Full.ChangeFormat(ERawImageFormat::BGRA8, Full.GammaSpace);
		// Numbers such as a surface's slope must be averaged as they are, not as colours for the eye.
		Full.GammaSpace = bColour ? EGammaSpace::sRGB : EGammaSpace::Linear;
		Sizes.Add(MoveTemp(Full));
		return Sizes;
	}

	TextureAddress AddressMode(EGlbWrap Wrap)
	{
		return Wrap == EGlbWrap::Mirror ? TA_Mirror : Wrap == EGlbWrap::Clamp ? TA_Clamp : TA_Wrap;
	}

	UTexture2D* Texture(const TArray<FImage>& Sizes, bool bColour, EGlbWrap Across, EGlbWrap Down)
	{
		UTexture2D* Picture = UTexture2D::CreateTransient(Sizes[0].SizeX, Sizes[0].SizeY, PF_B8G8R8A8, NAME_None, Sizes[0].RawData);
		if (!Picture) return nullptr;
		// All of it stays on the card: the engine has no file to bring smaller copies back from.
		Picture->NeverStream = true;
		Picture->SRGB = bColour;
		Picture->AddressX = AddressMode(Across);
		Picture->AddressY = AddressMode(Down);
		Picture->UpdateResource();
		return Picture;
	}
}

void UPictureStore::Want(const FGlbPicture& From, bool bColour, TFunction<void(UTexture2D*)> Then)
{
	const EGlbWrap Across = From.Across, Down = From.Down;
	const FString& Address = From.Address;
	const FString Key = FString::Printf(TEXT("%s|%d|%d|%d"), *Address, bColour, (int32)Across, (int32)Down);
	if (const TObjectPtr<UTexture2D>* Have = Ready.Find(Key)) return Then(*Have);
	const bool bAsked = Waiting.Contains(Key);
	Waiting.FindOrAdd(Key).Add(MoveTemp(Then));
	if (bAsked) return;
	const TWeakObjectPtr<UPictureStore> Self(this);
	FetchAsset(Server + Address, AssetRevision, bImmutableAssetNames,
		[Self, Key, Address, bColour, Across, Down](bool bOk, const TArray<uint8>& Bytes)
	{
		if (!bOk) UE_LOG(LogKowloon, Warning, TEXT("Picture %s did not arrive."), *Address);
		// Unpacking a large picture takes tens of milliseconds, so it happens off the game thread.
		AsyncTask(ENamedThreads::AnyBackgroundThreadNormalTask, [Self, Key, bColour, Across, Down, Bytes]()
		{
			TArray<FImage> Sizes = Unpack(Bytes, bColour);
			AsyncTask(ENamedThreads::GameThread, [Self, Key, bColour, Across, Down, Sizes = MoveTemp(Sizes)]()
			{
				if (Self.IsValid()) Self->Arrived(Key, Sizes.Num() ? Texture(Sizes, bColour, Across, Down) : nullptr);
			});
		});
	});
}

void UPictureStore::Arrived(const FString& Key, UTexture2D* Picture)
{
	if (Picture) Ready.Add(Key, Picture);
	TArray<TFunction<void(UTexture2D*)>> Callers;
	Waiting.RemoveAndCopyValue(Key, Callers);
	for (const TFunction<void(UTexture2D*)>& Then : Callers) Then(Picture);
}
