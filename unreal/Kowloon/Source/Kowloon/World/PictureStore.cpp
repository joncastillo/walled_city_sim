#include "World/PictureStore.h"
#include "World/Download.h"
#include "World/GlbFile.h"
#include "Kowloon.h"
#include "Async/Async.h"
#include "Engine/Texture2D.h"
#include "ImageCore.h"
#include "ImageUtils.h"
#include "TextureResource.h"
#include "Misc/CommandLine.h"
#include "RHIGlobals.h"
#if WITH_DEV_AUTOMATION_TESTS
#include "Misc/AutomationTest.h"
#include "RenderingThread.h"
#endif

namespace
{
	// Filter on the worker. RGB uses linear light for the average, while normals and roughness are already linear.
	// Leave cut-out colour maps at full resolution so a thin grille cannot disappear below the alpha test.
	void SmallerCopies(TArray<FImage>& Sizes, EGlbWrap Across, EGlbWrap Down)
	{
		using EFilter = FImageCore::EResizeImageFilter;
		EFilter Filter = EFilter::Box;
		if (Across == EGlbWrap::Repeat) Filter |= EFilter::Flag_WrapX;
		if (Down == EGlbWrap::Repeat) Filter |= EFilter::Flag_WrapY;
		while (Sizes.Num() < GMaxTextureMipCount)
		{
			const FImage& From = Sizes.Last();
			if (From.SizeX == 1 && From.SizeY == 1) break;
			const int32 Width = FMath::Max(1, From.SizeX / 2), Height = FMath::Max(1, From.SizeY / 2);
			FImage Half;
			FImageCore::ResizeImageAllocDest(From, Half, Width, Height, Filter);
			if (Half.SizeX != Width || Half.SizeY != Height || Half.Format != ERawImageFormat::BGRA8
				|| Half.RawData.Num() != int64(Width) * Height * 4) break;
			Sizes.Add(MoveTemp(Half));
		}
	}

	TArray<FImage> Unpack(const TArray<uint8>& Bytes, bool bColour, EGlbWrap Across, EGlbWrap Down, bool bFilter)
	{
		TArray<FImage> Sizes;
		FImage Full;
		if (!FImageUtils::DecompressImage(Bytes.GetData(), Bytes.Num(), Full) || Full.NumSlices != 1) return Sizes;
		if (Full.Format != ERawImageFormat::BGRA8) Full.ChangeFormat(ERawImageFormat::BGRA8, Full.GammaSpace);
		if (Full.SizeX < 1 || Full.SizeY < 1 || Full.RawData.Num() != int64(Full.SizeX) * Full.SizeY * 4) return Sizes;
		Full.GammaSpace = bColour ? EGammaSpace::sRGB : EGammaSpace::Linear;
		Sizes.Add(MoveTemp(Full));
		if (bFilter) SmallerCopies(Sizes, Across, Down);
		return Sizes;
	}

	TextureAddress AddressMode(EGlbWrap Wrap)
	{
		return Wrap == EGlbWrap::Mirror ? TA_Mirror : Wrap == EGlbWrap::Clamp ? TA_Clamp : TA_Wrap;
	}

	UTexture2D* Texture(const TArray<FImage>& Sizes, bool bColour, EGlbWrap Across, EGlbWrap Down)
	{
		// Passing data to CreateTransient starts an upload immediately in UE 5.8. The render thread must see
		// the complete mip chain and final sampler settings before the one and only UpdateResource call.
		UTexture2D* Picture = UTexture2D::CreateTransient(Sizes[0].SizeX, Sizes[0].SizeY, PF_B8G8R8A8);
		if (!Picture) return nullptr;
		auto& Mips = Picture->GetPlatformData()->Mips;
		for (int32 Level = 0; Level < Sizes.Num(); ++Level)
		{
			const FImage& Image = Sizes[Level];
			if (Level) Mips.Add(new FTexture2DMipMap(Image.SizeX, Image.SizeY, 1));
			FByteBulkData& Data = Mips[Level].BulkData;
			void* Dest = Data.Lock(LOCK_READ_WRITE);
			if (Level) Dest = Data.Realloc(Image.RawData.Num());
			FMemory::Memcpy(Dest, Image.RawData.GetData(), Image.RawData.Num());
			Data.Unlock();
		}
		// All of it stays on the card: the engine has no file to bring smaller copies back from.
		Picture->NeverStream = true;
		Picture->SRGB = bColour;
		Picture->AddressX = AddressMode(Across);
		Picture->AddressY = AddressMode(Down);
		Picture->UpdateResource();
		return Picture;
	}
}

void UPictureStore::Want(const FGlbPicture& From, bool bColour, bool bCutOut, TFunction<void(UTexture2D*)> Then)
{
	const EGlbWrap Across = From.Across, Down = From.Down;
	const FString& Address = From.Address;
	const bool bFilter = !bCutOut && !FParse::Param(FCommandLine::Get(), TEXT("NoTextureMips"));
	const FString Key = FString::Printf(TEXT("%s|%d|%d|%d|%d"), *Address, bColour, (int32)Across, (int32)Down, bFilter);
	if (UTexture2D* Have = Ready.FindRef(Key).Get()) return Then(Have);
	const bool bAsked = Waiting.Contains(Key);
	Waiting.FindOrAdd(Key).Add(MoveTemp(Then));
	if (bAsked) return;
	Requests.Enqueue([this, Key, Address, bColour, Across, Down, bFilter]()
	{
		const TWeakObjectPtr<UPictureStore> Self(this);
		FetchAsset(Server + Address, AssetRevision, bImmutableAssetNames,
			[Self, Key, Address, bColour, Across, Down, bFilter](bool bOk, const TArray<uint8>& Bytes)
		{
			if (!bOk) UE_LOG(LogKowloon, Warning, TEXT("Picture %s did not arrive."), *Address);
			// Decode and filter off-thread. The slot stays occupied until the texture is uploaded.
			AsyncTask(ENamedThreads::AnyBackgroundThreadNormalTask, [Self, Key, bColour, Across, Down, bFilter, Bytes]()
			{
				TArray<FImage> Sizes = Unpack(Bytes, bColour, Across, Down, bFilter);
				AsyncTask(ENamedThreads::GameThread, [Self, Key, bColour, Across, Down, Sizes = MoveTemp(Sizes)]() mutable
				{
					if (!Self.IsValid()) return;
					Self->Work.Enqueue([Self, Key, bColour, Across, Down, Sizes = MoveTemp(Sizes)]()
					{
						if (Self.IsValid()) Self->Arrived(Key, Sizes.Num() ? Texture(Sizes, bColour, Across, Down) : nullptr);
					});
				});
			});
		}, StartupDownload);
	});
	StartRequests();
}

void UPictureStore::StartRequests()
{
	TFunction<void()> Request;
	while (InFlight < 8 && Requests.Dequeue(Request))
	{
		++InFlight;
		Request();
	}
}

void UPictureStore::Arrived(const FString& Key, UTexture2D* Picture)
{
	--InFlight;
	if (Picture) Ready.Add(Key, Picture);
	TArray<TFunction<void(UTexture2D*)>> Callers;
	Waiting.RemoveAndCopyValue(Key, Callers);
	for (const TFunction<void(UTexture2D*)>& Then : Callers) Then(Picture);
	StartRequests();
}

#if WITH_DEV_AUTOMATION_TESTS
IMPLEMENT_SIMPLE_AUTOMATION_TEST(FKowloonMipTest, "Kowloon.Streaming.TextureMips",
	EAutomationTestFlags::ClientContext | EAutomationTestFlags::NonNullRHI | EAutomationTestFlags::EngineFilter)

bool FKowloonMipTest::RunTest(const FString&)
{
	for (EGammaSpace Gamma : { EGammaSpace::sRGB, EGammaSpace::Linear })
	{
		TArray<FImage> Pair;
		Pair.Emplace(2, 1, ERawImageFormat::BGRA8, Gamma);
		Pair[0].AsBGRA8()[0] = FColor::White;
		Pair[0].AsBGRA8()[1] = FColor::Black;
		SmallerCopies(Pair, EGlbWrap::Clamp, EGlbWrap::Clamp);
		if (!TestEqual(TEXT("Two pixels to one"), Pair.Num(), 2)) return false;
		const int32 Mid = Pair[1].AsBGRA8()[0].R, Expected = Gamma == EGammaSpace::sRGB ? 188 : 128;
		TestTrue(TEXT("Colours and data filter in their own space"), FMath::Abs(Mid - Expected) <= 1);
	}

	// Check awkward sizes against the actual graphics driver, including a single row and a single column.
	for (FIntPoint Size : { FIntPoint(1, 1), FIntPoint(1, 65), FIntPoint(19, 1), FIntPoint(51, 173), FIntPoint(256, 128) })
	{
		TArray<FImage> Levels;
		Levels.Emplace(Size.X, Size.Y, ERawImageFormat::BGRA8, EGammaSpace::sRGB);
		FMemory::Memzero(Levels[0].RawData.GetData(), Levels[0].RawData.Num());
		SmallerCopies(Levels, EGlbWrap::Mirror, EGlbWrap::Repeat);
		UTexture2D* Map = Texture(Levels, true, EGlbWrap::Mirror, EGlbWrap::Repeat);
		if (!TestNotNull(TEXT("Texture created"), Map)) return false;
		FlushRenderingCommands();
		if (!Map->GetResource() || !Map->GetResource()->TextureRHI.IsValid()) return false;
		TestEqual(TEXT("GPU received every level"), int32(Map->GetResource()->TextureRHI->GetNumMips()), Levels.Num());
		TestEqual(TEXT("Last level is one pixel"), Levels.Last().RawData.Num(), int64(4));
		TestTrue(TEXT("Separate axis settings"), Map->AddressX == TA_Mirror && Map->AddressY == TA_Wrap);
	}
	return true;
}
#endif
