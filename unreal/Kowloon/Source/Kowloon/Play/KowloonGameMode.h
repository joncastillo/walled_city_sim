#pragma once

#include "CoreMinimal.h"
#include "GameFramework/GameModeBase.h"
#include "Play/Walkthrough.h"
#include "KowloonGameMode.generated.h"

class AChunkStreamer;
class AKowloonSky;
class SWidget;
class ULevelStreamingDynamic;

// Starts the game on an empty map: makes the sky and the chunk streamer, and lets the player walk once the ground
// near the start has arrived. -Night on the command line starts at night with the lamps lit.
// For checks, -Shot=FILE saves a picture once the chunks in reach stand, or -ShotAfter=SECONDS after
// she arrives (60 if left out), and then quits. -Walk=X,Z;X,Z sends her along those points instead, once the chunks
// stand, writes how long the frames took to the log, and quits.
UCLASS()
class AKowloonGameMode : public AGameModeBase
{
	GENERATED_BODY()

public:
	AKowloonGameMode();
	virtual void StartPlay() override;
	virtual void EndPlay(const EEndPlayReason::Type EndPlayReason) override;
	virtual void Tick(float Seconds) override;

private:
	void Arrive();
	void ShowLoadingScreen();
	void HideLoadingScreen();
	void StepWalk(float Seconds);
	UFUNCTION()
	void UpdateCastVisibility();
	void TellFrames();

	UPROPERTY()
	TObjectPtr<AChunkStreamer> Streamer;

	UPROPERTY()
	TObjectPtr<AKowloonSky> Sky;

	UPROPERTY()
	TObjectPtr<ULevelStreamingDynamic> CastLevel;
	TSharedPtr<SWidget> LoadingScreen;
	TSharedPtr<class SCityGuide> Guide;
	TUniquePtr<FWalkthrough> Walkthrough;

	FVector Start = FVector::ZeroVector;
	float StartYaw = 0.f;
	float StartPitch = 0.f;
	FString ShotFile;
	// Seconds until the picture is taken, then until the game quits. Negative while not counting.
	float ShotIn = -1.f;
	float QuitIn = -1.f;

	// The points still ahead on a -Walk, and what each frame of it took in milliseconds.
	TArray<FVector2D> Ahead;
	TArray<float> Frames;
	bool bWalking = false;
	// Seconds until the walk sets off, which gives the traced light time to settle.
	float SetOffIn = 4.f;
};
