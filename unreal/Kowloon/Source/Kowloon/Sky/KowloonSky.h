#pragma once

#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "KowloonSky.generated.h"

struct FChunkList;
class UDirectionalLightComponent;
class USkyAtmosphereComponent;
class USkyLightComponent;
class UExponentialHeightFogComponent;
class ULineBatchComponent;
class UPointLightComponent;
class UPostProcessComponent;

// The sun, the sky and the lamps. Lamps stay on in the covered lanes during the day.
UCLASS()
class AKowloonSky : public AActor
{
	GENERATED_BODY()

public:
	AKowloonSky();

	// Sets the sun and places the lamps from the server's list.
	void Light(const FChunkList& List, bool bNight);
	void SetStreamingEdge(float Range);
	virtual void Tick(float Seconds) override;

	// Lux, on the scale of Unreal's templates.
	UPROPERTY(EditAnywhere, Category = "Sky")
	float SunStrength = 10.f;

	UPROPERTY(EditAnywhere, Category = "Sky")
	// Bright for a moon: it stands for the glow of the city around the walls, which keeps the night from going black.
	float MoonStrength = .60f;

	UPROPERTY(EditAnywhere, Category = "Sky")
	float DaySkyStrength = .55f;

	UPROPERTY(EditAnywhere, Category = "Sky")
	float NightSkyStrength = .56f;

	// Candela in Unreal for one candela in the web game.
	UPROPERTY(EditAnywhere, Category = "Sky")
	float LampGain = 1.f;

	// The same for the lamps of rooms and stairs, whose light in the web game is mostly painted on the walls.
	UPROPERTY(EditAnywhere, Category = "Sky")
	float RoomGain = 12.f;

	// Stops of brightness added to what the camera chooses by itself. -Exposure=STOPS on the command line overrides both.
	UPROPERTY(EditAnywhere, Category = "Sky")
	float DayExposure = -.5f;

	// Limit how far the daytime camera can brighten a covered alley, in EV100.
	UPROPERTY(EditAnywhere, Category = "Sky")
	float DayMinEV100 = .25f;

	UPROPERTY(EditAnywhere, Category = "Sky")
	float NightExposure = -2.3f;

private:
	void SetRain(const FChunkList& List, bool bNight);
	struct FRainDrop
	{
		FVector Ground, Drift;
		FLinearColor TopLight, MiddleLight, GroundLight;
		float Height, Fall, Offset;
		bool bSheltered;
	};
	TArray<FRainDrop> RainDrops;
	double RainClock = 0.0;

	UPROPERTY()
	TObjectPtr<ULineBatchComponent> RainLines;

	UPROPERTY()
	TObjectPtr<UDirectionalLightComponent> Sun;

	UPROPERTY()
	TObjectPtr<USkyAtmosphereComponent> Air;

	UPROPERTY()
	TObjectPtr<USkyLightComponent> SkyLight;

	UPROPERTY()
	TObjectPtr<UExponentialHeightFogComponent> Haze;

	UPROPERTY()
	TArray<TObjectPtr<UPointLightComponent>> Lamps;

	// Applies to the whole world, not to a box.
	UPROPERTY()
	TObjectPtr<UPostProcessComponent> Grade;
};
