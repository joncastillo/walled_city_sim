#pragma once

#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "Sky/StreetExposure.h"
#include "KowloonSky.generated.h"

struct FChunkList;
class UAudioComponent;
class UDirectionalLightComponent;
class UFallingWater;
class USkyAtmosphereComponent;
class UPointLightComponent;
class UPostProcessComponent;
class URectLightComponent;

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
	void SetNight(bool bEnable);
	void SetExposureOffset(float Stops);
	void SetRain(const FChunkList& List, float Amount);
	bool IsNight() const { return bNightTime; }
	float GetRain() const { return RainAmount; }
	float GetExposureOffset() const { return ExposureOffset; }
	virtual void Tick(float Seconds) override;

	// Lux, on the scale of Unreal's templates.
	UPROPERTY(EditAnywhere, Category = "Sky")
	float SunStrength = 10.f;

	// Candela in Unreal for one candela in the web game.
	UPROPERTY(EditAnywhere, Category = "Sky")
	float LampGain = 2.25f;

	// The same for the lamps of rooms and stairs, whose light in the web game is mostly painted on the walls.
	UPROPERTY(EditAnywhere, Category = "Sky")
	float RoomGain = 14.5f;

	// The least distance the light of such a lamp carries, in centimetres.
	UPROPERTY(EditAnywhere, Category = "Sky")
	float RoomReach = 700.f;

	// The browser bakes fluorescent spill into the walls. In the streamed world the
	// tube itself lights the room. Keep its reflection separate from the bounced light.
	UPROPERTY(EditAnywhere, Category = "Sky")
	float TubeGain = 4.f;

	UPROPERTY(EditAnywhere, Category = "Sky")
	float TubeBounce = 14.5f;

	// Stops of brightness added to the camera exposure. -Exposure=STOPS overrides the default.
	UPROPERTY(EditAnywhere, Category = "Sky")
	float ExposureBias = .35f;

	// The camera's lift in the street and covered alley. Few lamps reach them at night. Rooms retain the base exposure.
	UPROPERTY(EditAnywhere, Category = "Sky")
	float AlleyExposureLift = .55f;

	UPROPERTY(EditAnywhere, Category = "Sky")
	float NightAlleyExposureLift = 1.55f;

	// Limit how far the camera can brighten a covered alley, in EV100.
	UPROPERTY(EditAnywhere, Category = "Sky")
	float MinEV100 = .25f;

private:
	bool bNightTime = false;
	bool bFixedExposure = false;
	float RainAmount = 0.f;
	float RainVolume = 0.f;
	float RainOpenness = 0.f;
	float BaseExposure = 0.f;
	float ExposureOffset = 0.f;
	float AlleyStops = 0.f;
	FStreetExposure StreetExposure;
	struct FRainDrop
	{
		// Where it lands without wind, and the two sides of its strip of open sky.
		FVector Ground, EastRun, SouthRun;
		FLinearColor TopLight, MiddleLight, GroundLight;
		// Its place across the strip, from 0 to 1.
		float East, South;
		float Height, Fall, Offset, Angle, Streak, Glint, Pace;
		bool bSheltered;
	};
	TArray<FRainDrop> RainDrops;
	double RainClock = 0.0;

	UPROPERTY()
	TObjectPtr<UFallingWater> Water;

	UPROPERTY()
	TObjectPtr<UAudioComponent> RainAudio;

	UPROPERTY()
	TObjectPtr<UDirectionalLightComponent> Sun;

	UPROPERTY()
	TObjectPtr<USkyAtmosphereComponent> Air;

	UPROPERTY()
	TArray<TObjectPtr<UPointLightComponent>> Lamps;

	UPROPERTY()
	TArray<TObjectPtr<UPointLightComponent>> NightLamps;

	UPROPERTY()
	TArray<TObjectPtr<URectLightComponent>> RoofSky;

	UPROPERTY()
	TArray<TObjectPtr<URectLightComponent>> RoadSky;

	// Applies to the whole world, not to a box.
	UPROPERTY()
	TObjectPtr<UPostProcessComponent> Grade;
};
