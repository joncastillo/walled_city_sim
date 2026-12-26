#include "Sky/KowloonSky.h"
#include "World/ChunkList.h"
#include "Components/DirectionalLightComponent.h"
#include "Components/ExponentialHeightFogComponent.h"
#include "Components/PointLightComponent.h"
#include "Components/PostProcessComponent.h"
#include "Misc/CommandLine.h"
#include "Components/SkyAtmosphereComponent.h"
#include "Components/SkyLightComponent.h"

AKowloonSky::AKowloonSky()
{
	RootComponent = CreateDefaultSubobject<USceneComponent>(TEXT("Sky"));
	Sun = CreateDefaultSubobject<UDirectionalLightComponent>(TEXT("Sun"));
	Sun->SetupAttachment(RootComponent);
	Sun->SetMobility(EComponentMobility::Movable);
	// The sky's colour follows this light.
	Sun->bAtmosphereSunLight = true;
	Air = CreateDefaultSubobject<USkyAtmosphereComponent>(TEXT("Air"));
	Air->SetupAttachment(RootComponent);
	SkyLight = CreateDefaultSubobject<USkyLightComponent>(TEXT("SkyLight"));
	SkyLight->SetupAttachment(RootComponent);
	SkyLight->SetMobility(EComponentMobility::Movable);
	// Lights the city with the sky as it looks now, not with a picture taken ahead of time.
	SkyLight->bRealTimeCapture = true;
	Haze = CreateDefaultSubobject<UExponentialHeightFogComponent>(TEXT("Haze"));
	Haze->SetupAttachment(RootComponent);
	// Thin: thicker haze filled the covered lanes with blue (2026-12-26).
	Haze->SetFogDensity(.0006f);
	Grade = CreateDefaultSubobject<UPostProcessComponent>(TEXT("Grade"));
	Grade->SetupAttachment(RootComponent);
	Grade->bUnbound = true;
}

void AKowloonSky::Light(const FChunkList& List, bool bNight)
{
	// An afternoon sun from the south-west until the list names one.
	const FVector Travel = List.bHasSun ? List.SunTravel : FVector(-.4, -.5, -.76).GetSafeNormal();
	Sun->SetWorldRotation(Travel.Rotation());
	Sun->SetIntensity(bNight ? MoonStrength : SunStrength);
	Sun->SetLightColor(bNight ? FLinearColor(.62f, .72f, 1.f) : FLinearColor(1.f, .96f, .88f));
	SkyLight->SetIntensity(bNight ? NightSkyStrength : 1.f);

	float Exposure = bNight ? NightExposure : DayExposure;
	FParse::Value(FCommandLine::Get(), TEXT("Exposure="), Exposure);
	Grade->Settings.bOverride_AutoExposureBias = true;
	Grade->Settings.AutoExposureBias = Exposure;

	for (UPointLightComponent* Old : Lamps) if (Old) Old->DestroyComponent();
	Lamps.Reset();
	// Lamps are lit by day too, as in the covered lanes (see ChunkStreamer.cpp).
	if (FParse::Param(FCommandLine::Get(), TEXT("LampsOff"))) return;
	for (const FChunkLamp& From : List.Lamps)
	{
		if (From.bFill || From.Strength <= 0.f) continue;
		UPointLightComponent* Lamp = NewObject<UPointLightComponent>(this);
		Lamp->SetMobility(EComponentMobility::Movable);
		Lamp->SetIntensityUnits(ELightUnits::Candelas);
		Lamp->SetIntensity(From.Strength * (From.bRoom ? RoomGain : LampGain));
		Lamp->SetLightColor(From.Colour);
		Lamp->SetAttenuationRadius(From.bRoom || From.Reach <= 0.f ? 1500.f : From.Reach);
		// A bulb has a size, which softens the shadow it casts.
		Lamp->SetSourceRadius(3.f);
		Lamp->SetCastShadows(true);
		Lamp->AttachToComponent(RootComponent, FAttachmentTransformRules::KeepRelativeTransform);
		Lamp->RegisterComponent();
		Lamp->SetWorldLocation(From.At);
		Lamps.Add(Lamp);
	}
}
