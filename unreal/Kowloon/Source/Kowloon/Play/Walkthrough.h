#pragma once

#include "CoreMinimal.h"
#include <atomic>

class ACameraActor;
class AChunkStreamer;
class APlayerController;
class ULevelStreamingDynamic;

// Records the shared WebGL and Unreal route, one native frame at a time.
class FWalkthrough
{
public:
	~FWalkthrough();
	bool Read(const FString& Timeline, const FString& Output);
	void Start(APlayerController& Player, ULevelStreamingDynamic* InCastLevel);
	void Tick(const AChunkStreamer& Streamer);

private:
	struct FView
	{
		FVector Feet;
		float Eye;
		float Yaw;
		float Pitch;
		float Body;
	};
	struct FFiles
	{
		std::atomic<int32> Writing{0};
		std::atomic<bool> Failed{false};
	};

	void MoveTo(const FView& View);
	void Captured(int32 Width, int32 Height, const TArray<FColor>& Pixels);

	TArray<FView> Views;
	FString Output;
	TWeakObjectPtr<APlayerController> Player;
	TWeakObjectPtr<ACameraActor> Camera;
	TWeakObjectPtr<ULevelStreamingDynamic> CastLevel;
	TSharedRef<FFiles, ESPMode::ThreadSafe> Files = MakeShared<FFiles, ESPMode::ThreadSafe>();
	FDelegateHandle CaptureHandle;
	int32 Rate = 30;
	int32 Next = 0;
	int32 Warmup = 90;
	bool bPositioned = false;
	bool bRequested = false;
};
