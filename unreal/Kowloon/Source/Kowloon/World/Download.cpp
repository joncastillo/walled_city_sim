#include "World/Download.h"
#include "Algo/AllOf.h"
#include "Async/Async.h"
#include "HAL/FileManager.h"
#include "HttpModule.h"
#include "Interfaces/IHttpRequest.h"
#include "Interfaces/IHttpResponse.h"
#include "Misc/FileHelper.h"
#include "Misc/Paths.h"
#include "Misc/SecureHash.h"

void FetchFile(const FString& Address, TFunction<void(bool bOk, const TArray<uint8>& Bytes)> Then, float TimeoutSeconds)
{
	const TSharedRef<IHttpRequest, ESPMode::ThreadSafe> Request = FHttpModule::Get().CreateRequest();
	Request->SetURL(Address);
	Request->SetVerb(TEXT("GET"));
	if (TimeoutSeconds > 0.f) Request->SetTimeout(TimeoutSeconds);
	Request->OnProcessRequestComplete().BindLambda(
		[Then = MoveTemp(Then)](FHttpRequestPtr, FHttpResponsePtr Answer, bool bConnected)
		{
			const bool bOk = bConnected && Answer.IsValid() && Answer->GetResponseCode() == 200;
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
}

void FetchAsset(const FString& Address, const FString& Revision, bool bImmutableAssetNames, TFunction<void(bool, const TArray<uint8>&)> Then)
{
	const bool bReuseAcrossRevisions = bImmutableAssetNames && HasContentHash(Address);
	// Older manifests and mutable names can only reuse files within one revision.
	if (!bReuseAcrossRevisions && (Revision.Len() != 64 || !Algo::AllOf(Revision, [](TCHAR Ch) { return FChar::IsHexDigit(Ch); })))
	{
		return FetchFile(Address, MoveTemp(Then));
	}
	const FString Bucket = bReuseAcrossRevisions ? TEXT("content") : Revision;
	const FString Path = FPaths::ProjectSavedDir() / TEXT("ChunkCache") / Bucket / FSHA1::HashBuffer(*Address, Address.Len() * sizeof(TCHAR)).ToString();
	AsyncTask(ENamedThreads::AnyBackgroundThreadNormalTask, [Address, Path, Then = MoveTemp(Then)]() mutable
	{
		TArray<uint8> Bytes;
		if (IFileManager::Get().FileExists(*Path) && FFileHelper::LoadFileToArray(Bytes, *Path) && !Bytes.IsEmpty())
		{
			AsyncTask(ENamedThreads::GameThread, [Bytes = MoveTemp(Bytes), Then = MoveTemp(Then)]() { Then(true, Bytes); });
			return;
		}
		AsyncTask(ENamedThreads::GameThread, [Address, Path, Then = MoveTemp(Then)]() mutable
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
			});
		});
	});
}
