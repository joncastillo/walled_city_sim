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

void FetchFile(const FString& Address, TFunction<void(bool bOk, const TArray<uint8>& Bytes)> Then)
{
	const TSharedRef<IHttpRequest, ESPMode::ThreadSafe> Request = FHttpModule::Get().CreateRequest();
	Request->SetURL(Address);
	Request->SetVerb(TEXT("GET"));
	Request->OnProcessRequestComplete().BindLambda(
		[Then = MoveTemp(Then)](FHttpRequestPtr, FHttpResponsePtr Answer, bool bConnected)
		{
			const bool bOk = bConnected && Answer.IsValid() && Answer->GetResponseCode() == 200;
			static const TArray<uint8> Nothing;
			Then(bOk, bOk ? Answer->GetContent() : Nothing);
		});
	Request->ProcessRequest();
}

void FetchAsset(const FString& Address, const FString& Revision, TFunction<void(bool, const TArray<uint8>&)> Then)
{
	// Older manifests do not identify the contents and cannot safely use an earlier download.
	if (Revision.Len() != 64 || !Algo::AllOf(Revision, [](TCHAR Ch) { return FChar::IsHexDigit(Ch); }))
	{
		return FetchFile(Address, MoveTemp(Then));
	}
	const FString Path = FPaths::ProjectSavedDir() / TEXT("ChunkCache") / Revision / FSHA1::HashBuffer(*Address, Address.Len() * sizeof(TCHAR)).ToString();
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
