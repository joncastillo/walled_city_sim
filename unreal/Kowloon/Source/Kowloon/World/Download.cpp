#include "World/Download.h"
#include "HttpModule.h"
#include "Interfaces/IHttpRequest.h"
#include "Interfaces/IHttpResponse.h"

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
