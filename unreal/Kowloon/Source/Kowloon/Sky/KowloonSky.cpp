#include "Sky/KowloonSky.h"
#include "Kowloon.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "World/ChunkList.h"
#include "Components/DirectionalLightComponent.h"
#include "Components/ExponentialHeightFogComponent.h"
#include "Components/LineBatchComponent.h"
#include "Components/PointLightComponent.h"
#include "Components/PostProcessComponent.h"
#include "Misc/CommandLine.h"
#include "Components/SkyAtmosphereComponent.h"
#include "Components/SkyLightComponent.h"
#include "Engine/World.h"
#include "GameFramework/PlayerController.h"

AKowloonSky::AKowloonSky()
{
	PrimaryActorTick.bCanEverTick = true;
	PrimaryActorTick.bStartWithTickEnabled = false;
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
	Grade->Settings.bOverride_LumenFrontLayerTranslucencyReflections = true;
	Grade->Settings.LumenFrontLayerTranslucencyReflections = true;
	RainLines = CreateDefaultSubobject<ULineBatchComponent>(TEXT("Rain"));
	RainLines->SetupAttachment(RootComponent);
}

void AKowloonSky::Light(const FChunkList& List, bool bNight)
{
	SetRain(List, bNight);
	// An afternoon sun from the south-west until the list names one.
	const FVector Travel = List.bHasSun ? List.SunTravel : FVector(-.4, -.5, -.76).GetSafeNormal();
	Sun->SetWorldRotation(Travel.Rotation());
	Sun->SetIntensity(bNight ? MoonStrength : SunStrength);
	Sun->SetLightColor(bNight ? FLinearColor(.62f, .72f, 1.f) : FLinearColor(1.f, .96f, .88f));
	Air->SetSkyLuminanceFactor(bNight ? FLinearColor(.10f, .16f, .27f) : FLinearColor::White);
	SkyLight->SetIntensity(bNight ? NightSkyStrength : DaySkyStrength);

	float Exposure = bNight ? NightExposure : DayExposure;
	FParse::Value(FCommandLine::Get(), TEXT("Exposure="), Exposure);
	Grade->Settings.bOverride_AutoExposureBias = true;
	Grade->Settings.AutoExposureBias = Exposure;
	Grade->Settings.bOverride_AutoExposureMinBrightness = !bNight;
	Grade->Settings.AutoExposureMinBrightness = DayMinEV100;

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

void AKowloonSky::SetStreamingEdge(float Range)
{
	if (!FParse::Param(FCommandLine::Get(), TEXT("BlackStreamingEdge"))) return;

	UMaterialInterface* Parent = LoadObject<UMaterialInterface>(nullptr,
		TEXT("/Game/Surfaces/M_StreamingEdge.M_StreamingEdge"));
	if (!Parent)
	{
		UE_LOG(LogKowloon, Warning, TEXT("The black streaming edge material is missing. Run Tools/make_streaming_edge.py."));
		return;
	}
	UMaterialInstanceDynamic* Mask = UMaterialInstanceDynamic::Create(Parent, this);
	// Keep most of the playable area clear and hide the last strip before its scenery drops away.
	Mask->SetScalarParameterValue(TEXT("FadeStart"), Range * .80f);
	Mask->SetScalarParameterValue(TEXT("FadeEnd"), Range);
	Grade->Settings.WeightedBlendables.Array.Emplace(1.f, Mask);
	UE_LOG(LogKowloon, Log, TEXT("Black streaming edge enabled at %.1f metres."), Range / 100.f);
}

void AKowloonSky::SetRain(const FChunkList& List, bool bNight)
{
	RainDrops.Reset();
	RainLines->Flush();
	float Amount = FParse::Param(FCommandLine::Get(), TEXT("Rain")) ? .6f : 0.f;
	FParse::Value(FCommandLine::Get(), TEXT("Rain="), Amount);
	Amount = FMath::Clamp(Amount, 0.f, 1.f);
	FRandomStream Random(5489);
	const bool bStreetLamps = !FParse::Param(FCommandLine::Get(), TEXT("LampsOff"));
	const auto RainLightAt = [&List, bNight, bStreetLamps](const FVector& At)
	{
		if (!bNight) return FLinearColor(.24f, .31f, .37f);
		FLinearColor Light(.004f, .005f, .006f);
		if (bStreetLamps)
		{
			for (const FChunkLamp& Lamp : List.Lamps)
			{
				if (Lamp.bFill || Lamp.bRoom || Lamp.Strength <= 0.f) continue;
				const float Reach = Lamp.Reach > 0.f ? FMath::Min(Lamp.Reach, 350.f) : 350.f;
				const float DistanceSq = FVector::DistSquared(At, Lamp.At);
				if (DistanceSq >= FMath::Square(Reach)) continue;
				const float Edge = 1.f - DistanceSq / FMath::Square(Reach);
				Light += Lamp.Colour * (.035f * Lamp.Strength * FMath::Square(Edge) / (.45f + DistanceSq / 10000.f));
			}
		}
		return FLinearColor(FMath::Min(Light.R, .09f), FMath::Min(Light.G, .09f), FMath::Min(Light.B, .09f));
	};
	for (const FChunkRain& Strip : List.Rain)
	{
		const int32 Count = FMath::CeilToInt(Amount * Strip.Count);
		if (Strip.Height <= 0.f) continue;
		for (int32 Index = 0; Index < Count; ++Index)
		{
			const double East = Strip.bSheltered ? .24 : Random.GetFraction();
			const double South = Strip.bSheltered ? .995 : Random.GetFraction();
			const float Fall = Strip.bSheltered ? FMath::Sqrt(2.f * Strip.Height / 981.f) : Strip.Height / Random.FRandRange(670.f, 980.f);
			const FVector Drift = Strip.East.GetSafeNormal() * FMath::Min(Strip.East.Length() * (1.0 - East), (65 + 230 * Amount) * Fall)
				* (Strip.bSheltered ? .045 : 1.0);
			const FVector Ground = Strip.At + East * Strip.East + South * Strip.South;
			// Sample the light along the path once. Each draw only blends between these samples.
			const FVector Up(0, 0, Strip.Height);
			RainDrops.Add({ Ground, Drift, RainLightAt(Ground + Up),
				RainLightAt(Ground + .5 * (Up + Drift)), RainLightAt(Ground + Drift),
				Strip.Height, Fall, Random.GetFraction(), Strip.bSheltered });
		}
	}
	SetActorTickEnabled(!RainDrops.IsEmpty());
}

void AKowloonSky::Tick(float Seconds)
{
	Super::Tick(Seconds);
	const APlayerController* Player = GetWorld()->GetFirstPlayerController();
	if (!Player || !Player->PlayerCameraManager) return;
	const FVector Eye = Player->PlayerCameraManager->GetCameraLocation();
	RainClock += Seconds;
	TArray<FBatchedLine> Streaks;
	for (const FRainDrop& Drop : RainDrops)
	{
		if (FVector::DistSquaredXY(Eye, Drop.Ground) > FMath::Square(1600.0)) continue;
		const double Period = Drop.Fall + .13 + (Drop.bSheltered ? .5 : 0.0);
		const double Age = FMath::Fmod(RainClock + Period * Drop.Offset, Period);
		if (Age >= Drop.Fall) continue;
		const auto At = [&Drop](double Progress)
		{
			const double Height = Drop.Height * (1.0 - (Drop.bSheltered ? FMath::Square(Progress) : Progress));
			return Drop.Ground + Progress * Drop.Drift + FVector(0, 0, Height);
		};
		const double Tail = FMath::Max(0.0, Age - (.011 + Drop.Offset * .009));
		const double Progress = Age / Drop.Fall;
		const double Fell = Drop.bSheltered ? FMath::Square(Progress) : Progress;
		const FLinearColor Colour = Fell < .5
			? FMath::Lerp(Drop.TopLight, Drop.MiddleLight, static_cast<float>(2 * Fell))
			: FMath::Lerp(Drop.MiddleLight, Drop.GroundLight, static_cast<float>(2 * Fell - 1));
		Streaks.Emplace(At(Progress), At(Tail / Drop.Fall), Colour, -1.f, 0.f, SDPG_World);
	}
	RainLines->Flush();
	RainLines->DrawLines(Streaks);
}
