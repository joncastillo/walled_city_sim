#include "Sky/KowloonSky.h"
#include "Kowloon.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "World/ChunkList.h"
#include "Components/AudioComponent.h"
#include "Components/DirectionalLightComponent.h"
#include "Components/LineBatchComponent.h"
#include "Components/PointLightComponent.h"
#include "Components/RectLightComponent.h"
#include "Components/SpotLightComponent.h"
#include "Components/PostProcessComponent.h"
#include "Misc/CommandLine.h"
#include "Components/SkyAtmosphereComponent.h"
#include "Engine/World.h"
#include "GameFramework/PlayerController.h"
#include "GameFramework/Pawn.h"
#include "Sound/SoundWave.h"
#include "UObject/ConstructorHelpers.h"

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
	Grade = CreateDefaultSubobject<UPostProcessComponent>(TEXT("Grade"));
	Grade->SetupAttachment(RootComponent);
	Grade->bUnbound = true;
	Grade->Settings.bOverride_ColorGammaShadows = true;
	Grade->Settings.ColorGammaShadows = FVector4(1.f, 1.f, 1.f, 1.12f);
	Grade->Settings.bOverride_LumenFrontLayerTranslucencyReflections = true;
	Grade->Settings.LumenFrontLayerTranslucencyReflections = true;
	RainLines = CreateDefaultSubobject<ULineBatchComponent>(TEXT("Rain"));
	RainLines->SetupAttachment(RootComponent);
	RainAudio = CreateDefaultSubobject<UAudioComponent>(TEXT("RainAudio"));
	RainAudio->SetupAttachment(RootComponent);
	RainAudio->bAutoActivate = false;
	RainAudio->bAllowSpatialization = false;
	RainAudio->SetVolumeMultiplier(0.f);
	RainAudio->SetLowPassFilterEnabled(true);
	static ConstructorHelpers::FObjectFinder<USoundWave> RainSound(TEXT("/Game/Audio/KowloonRain.KowloonRain"));
	if (RainSound.Succeeded()) RainAudio->SetSound(RainSound.Object);
}

void AKowloonSky::Light(const FChunkList& List, bool bNight)
{
	BaseExposure = ExposureBias;
	// A fixed exposure is useful when comparing captures of the same view.
	bFixedExposure = FParse::Value(FCommandLine::Get(), TEXT("Exposure="), BaseExposure);
	StreetExposure.SetAreas(List.Rain);
	AlleyStops = bFixedExposure ? 0.f : -StreetExposure.StopsAt(List.Start) * (bNight ? NightAlleyExposureLift : AlleyExposureLift);
	SetExposureOffset(0.f);
	// Start in the same light rain as the web game. The drips under the pipes run only while it rains.
	float Rain = FParse::Param(FCommandLine::Get(), TEXT("Rain")) ? .6f : .29f;
	FParse::Value(FCommandLine::Get(), TEXT("Rain="), Rain);
	SetRain(List, Rain);
	// An afternoon sun from the south-west until the list names one.
	const FVector Travel = List.bHasSun ? List.SunTravel : FVector(-.4, -.5, -.76).GetSafeNormal();
	Sun->SetWorldRotation(Travel.Rotation());
	// Roofs and canopies block the direct sun.
	Sun->SetCastShadows(true);
	for (URectLightComponent* Old : RoofSky) if (Old) Old->DestroyComponent();
	for (URectLightComponent* Old : RoadSky) if (Old) Old->DestroyComponent();
	RoofSky.Reset();
	RoadSky.Reset();
	const auto SkySource = [this](const FVector& Place, const FRotator& Rotation, float Width, float Height, float Reach)
	{
		URectLightComponent* Fill = NewObject<URectLightComponent>(this);
		Fill->SetMobility(EComponentMobility::Movable);
		Fill->SetIntensityUnits(ELightUnits::Lumens);
		Fill->SetLightColor(FLinearColor(.6f, .73f, 1.f));
		Fill->SetSourceWidth(Width);
		Fill->SetSourceHeight(Height);
		Fill->SetAttenuationRadius(Reach);
		Fill->SetCastShadows(true);
		Fill->AttachToComponent(RootComponent, FAttachmentTransformRules::KeepRelativeTransform);
		Fill->RegisterComponent();
		Fill->SetWorldLocationAndRotation(Place, Rotation);
		return Fill;
	};

	// Exposed surfaces use soft, shadowed light placed over their surveyed footprints.
	for (const FChunkRain& Strip : List.Rain)
	{
		if (Strip.bSheltered) continue;
		const float Width = Strip.East.Size();
		const float Depth = Strip.South.Size();
		if (Strip.At.Z >= 1200.f)
		{
			const FVector Middle = Strip.At + .5 * (Strip.East + Strip.South);
			const float Reach = FMath::Clamp(120.f + .55f * (Strip.East + Strip.South).Size(), 350.f, 850.f);
			RoofSky.Add(SkySource(Middle + FVector(0, 0, 260), FRotator(-90, 0, 0), Width * .8f, Depth * .8f, Reach));
		}
		else if (Width >= 2000.f && Depth >= 800.f)
		{
			// The carriageway has room for a broad view of the sky. Tilt its light towards the street fronts.
			// Narrow passages and rain gaps never get a source.
			const int32 Rows = FMath::CeilToInt(Width / 1300.f);
			const FVector TowardFront = .7f * Strip.South.GetSafeNormal() - FVector::UpVector;
			for (int32 Row = 0; Row < Rows; ++Row)
			{
				const FVector Place = Strip.At + ((Row + .5f) / Rows) * Strip.East + .3f * Strip.South + FVector(0, 0, 680);
				RoadSky.Add(SkySource(Place, TowardFront.Rotation(), Width / Rows, Depth * .55f, 1550.f));
			}
		}
	}
	SetNight(bNight);
	Sun->SetLightColor(FLinearColor(1.f, .96f, .88f));

	Grade->Settings.bOverride_AutoExposureMinBrightness = true;
	Grade->Settings.AutoExposureMinBrightness = MinEV100;

	for (UPointLightComponent* Old : Lamps) if (Old) Old->DestroyComponent();
	Lamps.Reset();
	NightLamps.Reset();
	if (FParse::Param(FCommandLine::Get(), TEXT("LampsOff"))) return;
	for (const FChunkLamp& From : List.Lamps)
	{
		if (From.bFill || From.Strength <= 0.f) continue;
		USpotLightComponent* Beam = From.ConeDegrees > 0.f ? NewObject<USpotLightComponent>(this) : nullptr;
		UPointLightComponent* Lamp = Beam ? Beam : NewObject<UPointLightComponent>(this);
		if (Beam)
		{
			Beam->SetWorldRotation(From.Direction.Rotation());
			Beam->SetOuterConeAngle(From.ConeDegrees);
			Beam->SetInnerConeAngle(From.ConeDegrees * .65f);
		}
		Lamp->SetMobility(EComponentMobility::Movable);
		Lamp->SetIntensityUnits(ELightUnits::Candelas);
		const bool bTube = !From.Tube.IsNearlyZero();
		const float Gain = bTube ? TubeGain : (From.bRoom ? RoomGain : LampGain);
		Lamp->SetIntensity(From.Strength * Gain);
		Lamp->SetLightColor(From.Colour);
		// The web game cuts its room lamps short, as baked light fills the rest of the room. Here the lamp is all there is.
		const float Reach = From.Reach > 0.f ? From.Reach : 400.f;
		Lamp->SetAttenuationRadius(From.bRoom ? FMath::Max(Reach, RoomReach) : Reach);
		// Unreal stretches a point light along its local Z axis.
		Lamp->SetSourceRadius(bTube ? From.TubeRadius : 3.f);
		if (bTube)
		{
			Lamp->SetSourceLength(From.Tube.Size());
			Lamp->SetWorldRotation(FRotationMatrix::MakeFromZ(From.Tube).Rotator());
			Lamp->SetIndirectLightingIntensity(TubeBounce);
		}
		Lamp->SetCastShadows(true);
		Lamp->AttachToComponent(RootComponent, FAttachmentTransformRules::KeepRelativeTransform);
		Lamp->RegisterComponent();
		Lamp->SetWorldLocation(From.At);
		Lamps.Add(Lamp);
		if (From.bNightOnly)
		{
			NightLamps.Add(Lamp);
			Lamp->SetVisibility(bNightTime);
		}
	}
}

void AKowloonSky::SetNight(bool bEnable)
{
	bNightTime = bEnable;
	Sun->SetIntensity(bNightTime ? 0.f : SunStrength);
	for (URectLightComponent* Fill : RoofSky) if (Fill) Fill->SetIntensity(bNightTime ? 140.f : 460.f);
	for (URectLightComponent* Fill : RoadSky)
	{
		if (!Fill) continue;
		Fill->SetIntensity(1450.f);
		Fill->SetVisibility(!bNightTime);
	}
	for (UPointLightComponent* Lamp : NightLamps) if (Lamp) Lamp->SetVisibility(bNightTime);
}

void AKowloonSky::SetExposureOffset(float Stops)
{
	ExposureOffset = FMath::Clamp(Stops, -2.f, 2.f);
	Grade->Settings.bOverride_AutoExposureBias = true;
	Grade->Settings.AutoExposureBias = BaseExposure + AlleyStops + ExposureOffset;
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

void AKowloonSky::SetRain(const FChunkList& List, float Amount)
{
	RainDrops.Reset();
	RainLines->Flush();
	Amount = FMath::Clamp(Amount, 0.f, 1.f);
	RainAmount = Amount;
	FRandomStream Random(5489);
	const bool bStreetLamps = !FParse::Param(FCommandLine::Get(), TEXT("LampsOff"));
	const auto RainLightAt = [&List, bStreetLamps](const FVector& At)
	{
		FLinearColor Light = FLinearColor::Black;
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
			const FLinearColor RoofLight = !Strip.bSheltered && Strip.At.Z >= 1200.f
				? FLinearColor(.026f, .034f, .048f, 0.f) : FLinearColor::Black;
			RainDrops.Add({ Ground, Drift, RainLightAt(Ground + Up) + RoofLight,
				RainLightAt(Ground + .5 * (Up + Drift)) + RoofLight, RainLightAt(Ground + Drift) + RoofLight,
				Strip.Height, Fall, Random.GetFraction(), Strip.bSheltered });
		}
	}
	if (!RainDrops.IsEmpty() && RainAudio->Sound && !RainAudio->IsPlaying())
	{
		RainVolume = .01f;
		RainAudio->SetVolumeMultiplier(RainVolume);
		RainAudio->Play();
	}
	SetActorTickEnabled(!StreetExposure.IsEmpty() || !RainDrops.IsEmpty() || RainAudio->IsPlaying());
}

void AKowloonSky::Tick(float Seconds)
{
	Super::Tick(Seconds);
	const APlayerController* Player = GetWorld()->GetFirstPlayerController();
	if (!Player || !Player->PlayerCameraManager) return;
	const FVector Eye = Player->PlayerCameraManager->GetCameraLocation();
	// Follow the walker in third person, so turning the camera cannot change a room's light.
	const APawn* Pawn = Player->GetPawn();
	const FVector MeterPosition = Pawn && Pawn == Player->GetViewTarget() ? Pawn->GetActorLocation() : Eye;
	const float Openness = -StreetExposure.StopsAt(MeterPosition);
	const float Stops = bFixedExposure ? 0.f : Openness * (bNightTime ? NightAlleyExposureLift : AlleyExposureLift);
	if (Stops != AlleyStops)
	{
		AlleyStops = Stops;
		SetExposureOffset(ExposureOffset);
	}
	if (RainAudio->IsPlaying())
	{
		RainOpenness = FMath::FInterpTo(RainOpenness, Openness, Seconds, 2.f);
		// Walls soften the high end and lower the sound as Mei steps inside.
		const float Target = RainDrops.IsEmpty() ? 0.f : RainAmount * FMath::Lerp(.12f, .34f, RainOpenness);
		RainVolume = FMath::FInterpTo(RainVolume, Target, Seconds, 3.f);
		RainAudio->SetVolumeMultiplier(RainVolume);
		RainAudio->SetLowPassFilterFrequency(FMath::Lerp(1250.f, 5500.f, RainOpenness));
		if (Target == 0.f && RainVolume < .001f)
		{
			RainAudio->Stop();
			RainVolume = 0.f;
			SetActorTickEnabled(!StreetExposure.IsEmpty() || !RainDrops.IsEmpty());
		}
	}
	if (RainDrops.IsEmpty()) return;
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
		const double Tail = FMath::Max(0.0, Age - (.004 + Drop.Offset * .008));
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
