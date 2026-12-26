#pragma once

#include "CoreMinimal.h"
#include "GameFramework/GameModeBase.h"
#include "KowloonGameMode.generated.h"

class AChunkStreamer;
class AKowloonSky;

// Starts the game on an empty map: makes the sky and the chunk streamer, and lets the player walk once the ground
// near the start has arrived. -Night on the command line starts at night with the lamps lit.
// For checks, -Shot=FILE saves a picture once the chunks in reach stand, or -ShotAfter=SECONDS after
// she arrives (60 if left out), and then quits.
UCLASS()
class AKowloonGameMode : public AGameModeBase
{
	GENERATED_BODY()

public:
	AKowloonGameMode();
	virtual void StartPlay() override;
	virtual void Tick(float Seconds) override;

private:
	void Arrive();

	UPROPERTY()
	TObjectPtr<AChunkStreamer> Streamer;

	UPROPERTY()
	TObjectPtr<AKowloonSky> Sky;

	FVector Start = FVector::ZeroVector;
	float StartYaw = 0.f;
	float StartPitch = 0.f;
	FString ShotFile;
	// Seconds until the picture is taken, then until the game quits. Negative while not counting.
	float ShotIn = -1.f;
	float QuitIn = -1.f;
};
