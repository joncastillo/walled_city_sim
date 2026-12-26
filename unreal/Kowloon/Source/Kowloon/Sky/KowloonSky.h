#pragma once

#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "KowloonSky.generated.h"

struct FChunkList;
class UDirectionalLightComponent;
class USkyAtmosphereComponent;
class USkyLightComponent;
class UExponentialHeightFogComponent;
class UPointLightComponent;

// The sun, the sky and the lamps. By day the sun and sky light the city and the lamps are off, as in the web game.
// By night a faint moon stands in for the sun and every lamp from the chunk list is lit.
UCLASS()
class AKowloonSky : public AActor
{
	GENERATED_BODY()

public:
	AKowloonSky();

	// Sets the sun and places the lamps from the server's list.
	void Light(const FChunkList& List, bool bNight);

	// Lux, on the scale of Unreal's templates.
	UPROPERTY(EditAnywhere, Category = "Sky")
	float SunStrength = 10.f;

	UPROPERTY(EditAnywhere, Category = "Sky")
	float MoonStrength = .05f;

	// Candela in Unreal for one candela in the web game.
	UPROPERTY(EditAnywhere, Category = "Sky")
	float LampGain = 1.f;

private:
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
};
