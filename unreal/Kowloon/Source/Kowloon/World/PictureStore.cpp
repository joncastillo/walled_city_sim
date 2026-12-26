#include "World/PictureStore.h"
#include "World/Download.h"
#include "Kowloon.h"
#include "Async/Async.h"
#include "Engine/Texture2D.h"
#include "ImageCore.h"
#include "ImageUtils.h"
#include "TextureResource.h"

namespace
{
	// The picture and each half-size copy of it down to one pixel, so that it stays calm in the distance.
	// Returns nothing for a file that is not a picture. Safe on any thread.
	TArray<FImage> Unpack(const TArray<uint8>& Bytes, bool bColour)
	{
		TArray<FImage> Sizes;
		FImage Full;
		if (!FImageUtils::DecompressImage(Bytes.GetData(), Bytes.Num(), Full)) return Sizes;
		if (Full.Format != ERawImageFormat::BGRA8) Full.ChangeFormat(ERawImageFormat::BGRA8, Full.GammaSpace);
		// Numbers such as a surface's slope must be averaged as they are, not as colours for the eye.
		Full.GammaSpace = bColour ? EGammaSpace::sRGB : EGammaSpace::Linear;
		Sizes.Add(MoveTemp(Full));
		while (Sizes.Last().SizeX > 1 || Sizes.Last().SizeY > 1)
		{
			const FImage& From = Sizes.Last();
			FImage Half;
			FImageCore::ResizeImageAllocDest(From, Half, FMath::Max(1, From.SizeX / 2), FMath::Max(1, From.SizeY / 2), From.Format, From.GammaSpace);
			Sizes.Add(MoveTemp(Half));
		}
		return Sizes;
	}

	UTexture2D* Texture(const TArray<FImage>& Sizes, bool bColour, bool bRepeat)
	{
		UTexture2D* Picture = UTexture2D::CreateTransient(Sizes[0].SizeX, Sizes[0].SizeY, PF_B8G8R8A8, NAME_None, Sizes[0].RawData);
		if (!Picture) return nullptr;
		for (int32 i = 1; i < Sizes.Num(); i++)
		{
			FTexture2DMipMap* Smaller = new FTexture2DMipMap(Sizes[i].SizeX, Sizes[i].SizeY, 1);
			Picture->GetPlatformData()->Mips.Add(Smaller);
			Smaller->BulkData.Lock(LOCK_READ_WRITE);
			FMemory::Memcpy(Smaller->BulkData.Realloc(Sizes[i].RawData.Num()), Sizes[i].RawData.GetData(), Sizes[i].RawData.Num());
			Smaller->BulkData.Unlock();
		}
		Picture->SRGB = bColour;
		Picture->AddressX = Picture->AddressY = bRepeat ? TA_Wrap : TA_Clamp;
		Picture->UpdateResource();
		return Picture;
	}
}

void UPictureStore::Want(const FString& Address, bool bColour, bool bRepeat, TFunction<void(UTexture2D*)> Then)
{
	const FString Key = Address + (bColour ? TEXT("|colour") : TEXT("|numbers")) + (bRepeat ? TEXT("|repeat") : TEXT("|once"));
	if (const TObjectPtr<UTexture2D>* Have = Ready.Find(Key)) return Then(*Have);
	const bool bAsked = Waiting.Contains(Key);
	Waiting.FindOrAdd(Key).Add(MoveTemp(Then));
	if (bAsked) return;
	const TWeakObjectPtr<UPictureStore> Self(this);
	FetchFile(Server + Address, [Self, Key, Address, bColour, bRepeat](bool bOk, const TArray<uint8>& Bytes)
	{
		if (!bOk) UE_LOG(LogKowloon, Warning, TEXT("Picture %s did not arrive."), *Address);
		// Unpacking a large picture takes tens of milliseconds, so it happens off the game thread.
		AsyncTask(ENamedThreads::AnyBackgroundThreadNormalTask, [Self, Key, bColour, bRepeat, Bytes]()
		{
			TArray<FImage> Sizes = Unpack(Bytes, bColour);
			AsyncTask(ENamedThreads::GameThread, [Self, Key, bColour, bRepeat, Sizes = MoveTemp(Sizes)]()
			{
				if (Self.IsValid()) Self->Arrived(Key, Sizes.Num() ? Texture(Sizes, bColour, bRepeat) : nullptr);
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
