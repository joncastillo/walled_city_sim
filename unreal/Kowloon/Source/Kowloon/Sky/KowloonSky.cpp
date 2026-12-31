#include "Sky/KowloonSky.h"
#include "Kowloon.h"
#include "Sky/FallingWater.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "World/ChunkList.h"
#include "Components/AudioComponent.h"
#include "Components/DirectionalLightComponent.h"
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
	Water = CreateDefaultSubobject<UFallingWater>(TEXT("Water"));
	Water->SetupAttachment(RootComponent);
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
	Water->DrawStreaks({}, FVector::ZeroVector);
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
	// Thick drops gather light from all round, so they are brighter than the rain and take less of one lamp's colour.
	Water->Place(List, [&RainLightAt](const FVector& At)
	{
		const FLinearColor Light = RainLightAt(At);
		const float Level = .05f + 3.6f * Light.GetLuminance();
		return FMath::Lerp(Light * 3.6f, FLinearColor(1.f, .98f, .91f) * Level, .75f);
	});
	// A storm pours far more water, and its wind swings round every second or two.
	const float Gale = FMath::SmoothStep(.38f, .62f, Amount);
	for (const FChunkRain& Strip : List.Rain)
	{
		if (Strip.Height <= 0.f || UFallingWater::Owns(Strip)) continue;
		const int32 Count = Amount > 0.f ? FMath::CeilToInt(Strip.Count * FMath::Min(3.4f, Amount * (1.f + 3.6f * Gale))) : 0;
		const float Pace = Strip.bSheltered ? .045f : 1.f;
		for (int32 Index = 0; Index < Count; ++Index)
		{
			FRainDrop& Drop = RainDrops.AddDefaulted_GetRef();
			Drop.East = Strip.bSheltered ? .24f : Random.GetFraction();
			Drop.South = Strip.bSheltered ? .995f : Random.GetFraction();
			Drop.EastRun = Strip.East;
			Drop.SouthRun = Strip.South;
			Drop.Ground = Strip.At + Drop.East * Strip.East + Drop.South * Strip.South;
			Drop.Height = Strip.Height;
			Drop.Fall = Strip.bSheltered ? FMath::Sqrt(2.f * Strip.Height / 981.f) : Strip.Height / (Random.FRandRange(670.f, 980.f) * (1.f + .35f * Gale));
			Drop.Offset = Random.GetFraction();
			Drop.Angle = Random.GetFraction() * UE_TWO_PI;
			Drop.Streak = (.004f + Random.GetFraction() * .008f) * (Strip.bSheltered ? .85f : 1.f + 1.2f * Gale);
			Drop.Glint = .4f + Random.GetFraction() * .6f;
			Drop.Pace = Pace;
			Drop.bSheltered = Strip.bSheltered;
			// Sample the light along the path once. Each draw only blends between these samples.
			const FVector Up(0, 0, Strip.Height);
			const FLinearColor RoofLight = !Strip.bSheltered && Strip.At.Z >= 1200.f
				? FLinearColor(.026f, .034f, .048f, 0.f) : FLinearColor::Black;
			Drop.TopLight = RainLightAt(Drop.Ground + Up) + RoofLight;
			Drop.MiddleLight = RainLightAt(Drop.Ground + .5 * Up) + RoofLight;
			Drop.GroundLight = RainLightAt(Drop.Ground) + RoofLight;
		}
	}
	if (!RainDrops.IsEmpty() && RainAudio->Sound && !RainAudio->IsPlaying())
	{
		RainVolume = .01f;
		RainAudio->SetVolumeMultiplier(RainVolume);
		RainAudio->Play();
	}
	SetActorTickEnabled(!StreetExposure.IsEmpty() || !Water->IsEmpty() || !RainDrops.IsEmpty() || RainAudio->IsPlaying());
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
			SetActorTickEnabled(!StreetExposure.IsEmpty() || !Water->IsEmpty() || !RainDrops.IsEmpty());
		}
	}
	Water->Advance(Seconds, RainAmount, Eye);
	if (RainDrops.IsEmpty()) return;
	RainClock += Seconds;
	// The fall and splash of components/weather/rain/index.ts.
	constexpr double SplashTime = .075;
	const double Gale = FMath::SmoothStep(.38, .62, (double)RainAmount);
	TArray<FWaterStreak> Streaks;
	const float Solid = .22f + .18f * RainAmount + .2f * Gale;
	const auto Streak = [&Streaks, Solid](const FVector& From, const FVector& To, const FLinearColor& Light, float Fade)
	{
		Streaks.Add({ From, To, FLinearColor(Light.R, Light.G, Light.B, Solid * Fade) });
	};
	for (const FRainDrop& Drop : RainDrops)
	{
		if (FVector::DistSquaredXY(Eye, Drop.Ground) > FMath::Square(1600.0)) continue;
		const double Period = Drop.Fall + SplashTime + (Drop.bSheltered ? .5 : 0.0);
		const double Age = FMath::Fmod(RainClock + Period * Drop.Offset, Period);
		if (Age >= Drop.Fall + SplashTime) continue;
		// Take the gust at the moment of release, so the hit stays where it is during the splash.
		const double T = RainClock - Age;
		const double Gust = .5 + .5 * FMath::Sin(T * 2.7 + 1.9 * FMath::Sin(T * 1.13));
		const double Wind = (.65 + RainAmount * 2.3) * (.83 + .31 * FMath::Sin(T * 1.91)) * (1 + 1.1 * Gale * Gust + 1.3 * Gale);
		const double Bearing = .74 * FMath::Sin(T * .57) + Gale * (2.1 * FMath::Sin(T * 1.7) + 1.2 * FMath::Sin(T * 3.9 + .8));
		const double EastWind = Wind * FMath::Cos(Bearing) * Drop.Pace;
		const double SouthWind = Wind * (FMath::Sin(T * .81) * (1 - Gale) + (.8 + .5 * FMath::Sin(Bearing)) * Gale) * (Drop.bSheltered ? .055 : .53 + .3 * Gale);
		// The wind carries a drop no further than the edge of its strip.
		const auto Carried = [&Drop](const FVector& Run, double Place, double Speed, double Spare)
		{
			const double Length = Run.Length(), Far = 100 * FMath::Abs(Speed) * Drop.Fall, Room = Length * (Speed > 0 ? 1 - Place : Place);
			return Run.GetSafeNormal() * 100 * Speed * Drop.Fall * FMath::Min(1.0, Room / (Far + 100 * Spare));
		};
		const FVector Drift = Carried(Drop.EastRun, Drop.East, EastWind, .14) + Carried(Drop.SouthRun, Drop.South, SouthWind, .06);
		if (Age < Drop.Fall)
		{
			const double Veer = Drop.bSheltered ? 0.0 : 34 * Gale * FMath::Sin(T * 4.3 + Drop.Offset * 2);
			const FVector Side = Drop.EastRun.GetSafeNormal();
			const auto At = [&](double When)
			{
				// Squalls bend a drop on its way down.
				const double U = When / Drop.Fall, Bend = Veer * FMath::Sin(UE_PI * U) * FMath::Sin(U * 5);
				return Drop.Ground + U * Drift + Bend * Side + FVector(0, 0, Drop.Height * (1.0 - (Drop.bSheltered ? U * U : U)));
			};
			const double Progress = Age / Drop.Fall, Fell = Drop.bSheltered ? Progress * Progress : Progress;
			const FLinearColor Colour = 10.f * Drop.Glint * (Fell < .5
				? FMath::Lerp(Drop.TopLight, Drop.MiddleLight, static_cast<float>(2 * Fell))
				: FMath::Lerp(Drop.MiddleLight, Drop.GroundLight, static_cast<float>(2 * Fell - 1)));
			Streak(At(Age), At(FMath::Max(0.0, Age - Drop.Streak)), Colour, 1.f);
			continue;
		}
		// Two sparks fly up where it lands.
		const double Since = Age - Drop.Fall;
		const FLinearColor Colour = Drop.GroundLight * (10.f * Drop.Glint);
		const float Fade = .45f * static_cast<float>(1 - Since / SplashTime);
		for (const double Way : { -1.0, 1.0 })
		{
			const auto At = [&](double When)
			{
				const double Out = 42 * When * Way;
				return Drop.Ground + Drift + FVector(Out * FMath::Cos(Drop.Angle), Out * FMath::Sin(Drop.Angle), .3 + 100 * FMath::Max(0.0, When * (.35 - 4.905 * When)));
			};
			Streak(At(Since), At(FMath::Max(0.0, Since - .009)), Colour, Fade);
		}
	}
	Water->DrawStreaks(Streaks, Eye);
}
