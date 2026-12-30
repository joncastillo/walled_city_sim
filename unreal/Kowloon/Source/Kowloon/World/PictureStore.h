#pragma once

#include "CoreMinimal.h"
#include "UObject/Object.h"
#include "World/LoadingWork.h"
#include "PictureStore.generated.h"

class UTexture2D;
struct FStartupDownload;

// Fetches the pictures chunks point at and keeps one texture for each, however many chunks use it.
UCLASS()
class UPictureStore : public UObject
{
	GENERATED_BODY()

public:
	// The server's root, ending in a slash.
	FString Server;
	FString AssetRevision;
	bool bImmutableAssetNames = false;
	TSharedPtr<FStartupDownload> StartupDownload;

	// Calls 'Then' on the game thread with the texture, or with null when the picture could not be had.
	// 'bColour' says the picture holds colours for the eye; shapes and roughness are kept as plain numbers.
	void Want(const struct FGlbPicture& From, bool bColour, bool bCutOut, TFunction<void(UTexture2D*)> Then);
	FLoadingWork Work;

private:
	void Arrived(const FString& Key, UTexture2D* Picture);
	void StartRequests();
	TQueue<TFunction<void()>> Requests;
	int32 InFlight = 0;

	// A material keeps its textures alive. After the last chunk leaves, let the collector reclaim them.
	TMap<FString, TWeakObjectPtr<UTexture2D>> Ready;

	TMap<FString, TArray<TFunction<void(UTexture2D*)>>> Waiting;
};
