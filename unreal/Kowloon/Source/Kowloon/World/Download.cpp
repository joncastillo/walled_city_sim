#include "World/Download.h"
#include "Algo/AllOf.h"
#include "Async/Async.h"
#include "HAL/FileManager.h"
#include "HAL/PlatformMisc.h"
#include "HttpModule.h"
#include "Interfaces/IHttpRequest.h"
#include "Interfaces/IHttpResponse.h"
#include "Misc/FileHelper.h"
#include "Misc/Paths.h"
#include "Misc/SecureHash.h"

void FetchFile(const FString& Address, TFunction<void(bool bOk, const TArray<uint8>& Bytes)> Then, float TimeoutSeconds,
	TSharedPtr<FStartupDownload> Meter)
{
	const TSharedRef<IHttpRequest, ESPMode::ThreadSafe> Request = FHttpModule::Get().CreateRequest();
	Request->SetURL(Address);
	Request->SetVerb(TEXT("GET"));
	if (TimeoutSeconds > 0.f) Request->SetTimeout(TimeoutSeconds);
	Request->SetDelegateThreadPolicy(EHttpRequestDelegateThreadPolicy::CompleteOnGameThread);
	const int32 Track = Meter ? Meter->Begin() : INDEX_NONE;
	if (Meter)
	{
		Request->OnRequestProgress64().BindLambda([Meter, Track](FHttpRequestPtr, uint64, uint64 Bytes)
		{
			Meter->Received(Track, Bytes);
		});
		Request->OnHeaderReceived().BindLambda([Meter, Track](FHttpRequestPtr, const FString& Name, const FString& Value)
		{
			if (Name.Equals(TEXT("Content-Length"), ESearchCase::IgnoreCase) && Value.IsNumeric())
				Meter->Expect(Track, FMath::Max<int64>(0, FCString::Atoi64(*Value)));
		});
	}
	Request->OnProcessRequestComplete().BindLambda(
		[Then = MoveTemp(Then), Meter, Track](FHttpRequestPtr, FHttpResponsePtr Answer, bool bConnected)
		{
			const bool bOk = bConnected && Answer.IsValid() && Answer->GetResponseCode() == 200;
			if (Meter) Meter->Finish(Track, bOk, bOk ? Answer->GetContent().Num() : 0);
			static const TArray<uint8> Nothing;
			Then(bOk, bOk ? Answer->GetContent() : Nothing);
		});
	Request->ProcessRequest();
}

namespace
{
	bool HasContentHash(const FString& Address)
	{
		const FString Extension = FPaths::GetExtension(Address);
		const FString Name = FPaths::GetBaseFilename(Address);
		if (Extension == TEXT("png") && Name.Len() == 20)
		{
			return Algo::AllOf(Name, [](TCHAR Ch) { return FChar::IsHexDigit(Ch); });
		}
		if (Extension != TEXT("glb") || Name.Len() <= 65 || Name[Name.Len() - 65] != TEXT('-')) return false;
		return Algo::AllOf(Name.Right(64), [](TCHAR Ch) { return FChar::IsHexDigit(Ch); });
	}
	// Set KOWLOON_DOWNLOADS to a full folder path to share downloaded city files between builds.
	const FString& CacheFolder()
	{
		static const FString Folder = []
		{
			FString Chosen = FPlatformMisc::GetEnvironmentVariable(TEXT("KOWLOON_DOWNLOADS")).TrimStartAndEnd();
			FPaths::NormalizeDirectoryName(Chosen);
			if (Chosen.IsEmpty() || FPaths::IsRelative(Chosen)) Chosen = FPaths::ProjectSavedDir() / TEXT("ChunkCache");
			UE_LOG(LogTemp, Display, TEXT("City files are kept in %s"), *Chosen);
			return Chosen;
		}();
		return Folder;
	}
	FString CachePath(const FString& Address, const FString& Revision, bool bImmutableAssetNames)
	{
		const bool bReuseAcrossRevisions = bImmutableAssetNames && HasContentHash(Address);
		// Older manifests and mutable names can only reuse files within one revision.
		if (!bReuseAcrossRevisions && (Revision.Len() != 64 || !Algo::AllOf(Revision, [](TCHAR Ch) { return FChar::IsHexDigit(Ch); }))) return {};
		const FString Bucket = bReuseAcrossRevisions ? TEXT("content") : Revision;
		return CacheFolder() / Bucket / FSHA1::HashBuffer(*Address, Address.Len() * sizeof(TCHAR)).ToString();
	}
}

int64 CachedAssetSize(const FString& Address, const FString& Revision, bool bImmutableAssetNames)
{
	const FString Path = CachePath(Address, Revision, bImmutableAssetNames);
	return Path.IsEmpty() ? -1 : IFileManager::Get().FileSize(*Path);
}

void FetchAsset(const FString& Address, const FString& Revision, bool bImmutableAssetNames, TFunction<void(bool, const TArray<uint8>&)> Then, TSharedPtr<FStartupDownload> Meter)
{
	const FString Path = CachePath(Address, Revision, bImmutableAssetNames);
	if (Path.IsEmpty()) return FetchFile(Address, MoveTemp(Then), 0.f, Meter);
	AsyncTask(ENamedThreads::AnyBackgroundThreadNormalTask, [Address, Path, Meter, Then = MoveTemp(Then)]() mutable
	{
		TArray<uint8> Bytes;
		if (IFileManager::Get().FileExists(*Path) && FFileHelper::LoadFileToArray(Bytes, *Path) && !Bytes.IsEmpty())
		{
			AsyncTask(ENamedThreads::GameThread, [Bytes = MoveTemp(Bytes), Meter, Then = MoveTemp(Then)]()
			{
				if (Meter) Meter->CacheHit(Bytes.Num());
				Then(true, Bytes);
			});
			return;
		}
		AsyncTask(ENamedThreads::GameThread, [Address, Path, Meter, Then = MoveTemp(Then)]() mutable
		{
			FetchFile(Address, [Path, Then = MoveTemp(Then)](bool bOk, const TArray<uint8>& Downloaded)
			{
				if (bOk && !Downloaded.IsEmpty())
				{
					AsyncTask(ENamedThreads::AnyBackgroundThreadNormalTask, [Path, Bytes = Downloaded]()
					{
						IFileManager& Files = IFileManager::Get();
						Files.MakeDirectory(*FPaths::GetPath(Path), true);
						const FString Temp = Path + FGuid::NewGuid().ToString(EGuidFormats::Digits) + TEXT(".tmp");
						if (FFileHelper::SaveArrayToFile(Bytes, *Temp)) Files.Move(*Path, *Temp, false, false, false, true);
						if (Files.FileExists(*Temp)) Files.Delete(*Temp, false, false, true);
					});
				}
				Then(bOk, Downloaded);
			}, 0.f, Meter);
		});
	});
}
