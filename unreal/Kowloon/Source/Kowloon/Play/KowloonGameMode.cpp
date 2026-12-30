#include "Play/KowloonGameMode.h"
#include "Play/KowloonWalker.h"
#include "Play/LoadingStreet.h"
#include "Play/CityGuide.h"
#include "Sky/KowloonSky.h"
#include "World/ChunkList.h"
#include "World/ChunkStreamer.h"
#include "Kowloon.h"
#include "Camera/PlayerCameraManager.h"
#include "Components/CapsuleComponent.h"
#include "Engine/GameViewportClient.h"
#include "Engine/Level.h"
#include "Engine/LevelStreamingDynamic.h"
#include "Animation/SkeletalMeshActor.h"
#include "Engine/StaticMeshActor.h"
#include "Engine/World.h"
#include "GameFramework/PlayerController.h"
#include "Misc/App.h"
#include "Misc/CommandLine.h"
#include "Misc/PackageName.h"
#include "UnrealClient.h"
#include "DynamicRHI.h"
#include "HAL/IConsoleManager.h"
#include "RHIStats.h"

namespace
{
	void SizeRayTracingPool()
	{
		if (GIsEditor || !GDynamicRHI || !GRHISupportsRayTracing) return;
		IConsoleManager& Cvars = IConsoleManager::Get();
		FTextureMemoryStats Memory;
		RHIGetTextureMemoryStats(Memory);
		const int64 DeviceMB = Memory.GetTotalDeviceWorkingMemory() / (1024 * 1024);
		IConsoleVariable* Pool = Cvars.FindConsoleVariable(TEXT("r.RayTracing.ResidentGeometryMemoryPoolSizeInMB"));
		if (Pool && DeviceMB > 0)
		{
			const int32 Budget = int32(FMath::Clamp<int64>(DeviceMB / 4, 512, 8192));
			Pool->Set(Budget, ECVF_SetByGameOverride);
			UE_LOG(LogKowloon, Log, TEXT("Ray tracing geometry pool: %d MiB on a %lld MiB device."), Pool->GetInt(), DeviceMB);
		}
		if (IConsoleVariable* Warnings = Cvars.FindConsoleVariable(TEXT("r.RayTracing.ShowOnScreenWarnings")))
			Warnings->Set(0, ECVF_SetByGameOverride);
	}
}

AKowloonGameMode::AKowloonGameMode()
{
	PrimaryActorTick.bCanEverTick = true;
	DefaultPawnClass = AKowloonWalker::StaticClass();
}

void AKowloonGameMode::StartPlay()
{
	Super::StartPlay();
	SizeRayTracingPool();
	const bool bNight = FParse::Param(FCommandLine::Get(), TEXT("Night"));
	Sky = GetWorld()->SpawnActor<AKowloonSky>();
	Streamer = GetWorld()->SpawnActor<AChunkStreamer>();
	AddTickPrerequisiteActor(Streamer);
	ShowLoadingScreen();
	Streamer->OnListRead.AddWeakLambda(this, [this, bNight](const FChunkList& List)
	{
		Start = List.Start;
		StartYaw = List.StartYaw;
		StartPitch = List.StartPitch;
		Sky->Light(List, bNight);
		Sky->SetStreamingEdge(Streamer->LoadWithin);
	});
	Streamer->OnStartReady.AddUObject(this, &AKowloonGameMode::Arrive);
	FParse::Value(FCommandLine::Get(), TEXT("Shot="), ShotFile);
	FString Timeline, TakeFolder;
	if (FParse::Value(FCommandLine::Get(), TEXT("Walkthrough="), Timeline))
	{
		FParse::Value(FCommandLine::Get(), TEXT("TakeFolder="), TakeFolder);
		Walkthrough = MakeUnique<FWalkthrough>();
		if (!Walkthrough->Read(Timeline, TakeFolder))
		{
			UE_LOG(LogKowloon, Error, TEXT("Could not read walkthrough %s or make its output folder."), *Timeline);
			Walkthrough.Reset();
			FPlatformMisc::RequestExitWithStatus(false, 1);
		}
	}
	FString Way;
	TArray<FString> Points;
	if (FParse::Value(FCommandLine::Get(), TEXT("Walk="), Way, false)) Way.ParseIntoArray(Points, TEXT(";"));
	for (const FString& Point : Points)
	{
		FString X, Z;
		if (Point.Split(TEXT(","), &X, &Z)) Ahead.Add(FVector2D(FCString::Atof(*X), FCString::Atof(*Z)) * 100.f);
	}
}

void AKowloonGameMode::ShowLoadingScreen()
{
	UGameViewportClient* Viewport = GetWorld()->GetGameViewport();
	if (!Viewport) return;
	LoadingScreen = SNew(SLoadingStreet, Streamer.Get());
	Viewport->AddViewportWidgetContent(LoadingScreen.ToSharedRef(), 100);
	if (APlayerController* Player = GetWorld()->GetFirstPlayerController())
	{
		Player->bShowMouseCursor = true;
		FInputModeGameAndUI Mode;
		Mode.SetHideCursorDuringCapture(false);
		Mode.SetLockMouseToViewportBehavior(EMouseLockMode::DoNotLock);
		Player->SetInputMode(Mode);
	}
}

void AKowloonGameMode::HideLoadingScreen()
{
	if (!LoadingScreen.IsValid()) return;
	if (UGameViewportClient* Viewport = GetWorld()->GetGameViewport())
	{
		Viewport->RemoveViewportWidgetContent(LoadingScreen.ToSharedRef());
	}
	LoadingScreen.Reset();
}

void AKowloonGameMode::EndPlay(const EEndPlayReason::Type EndPlayReason)
{
	if (Guide)
	{
		Guide->Dismiss();
		if (UGameViewportClient* Viewport = GetWorld()->GetGameViewport()) Viewport->RemoveViewportWidgetContent(Guide.ToSharedRef());
		Guide.Reset();
	}
	Walkthrough.Reset();
	HideLoadingScreen();
	Super::EndPlay(EndPlayReason);
}

void AKowloonGameMode::Arrive()
{
	APlayerController* Player = GetWorld()->GetFirstPlayerController();
	// -Turn=DEGREES faces her another way at the start, for pictures of more than one view.
	float Turn = 0.f;
	FParse::Value(FCommandLine::Get(), TEXT("Turn="), Turn);
	AKowloonWalker* Walker = Player ? Cast<AKowloonWalker>(Player->GetPawn()) : nullptr;
	if (Walker)
	{
		Walker->UseCollisionFrom(Streamer);
		Walker->Arrive(Start, StartYaw + Turn, StartPitch);
	}
	if (Player)
	{
		Player->bShowMouseCursor = false;
		Player->SetInputMode(FInputModeGameOnly());
	}
	const FString CastStage = TEXT("/Game/People/CastStage");
	if (!FParse::Param(FCommandLine::Get(), TEXT("NoCast")) && FPackageName::DoesPackageExist(CastStage))
	{
		bool bFound = false;
		CastLevel = ULevelStreamingDynamic::LoadLevelInstance(GetWorld(), CastStage, FVector::ZeroVector, FRotator::ZeroRotator, bFound);
		if (CastLevel) CastLevel->OnLevelShown.AddDynamic(this, &AKowloonGameMode::UpdateCastVisibility);
	}
	HideLoadingScreen();
	if (Walkthrough && Player) Walkthrough->Start(*Player, CastLevel);
	UE_LOG(LogKowloon, Log, TEXT("The start stands: %d chunks. The player may walk."), Streamer->StandingCount());
	bWalking = !Ahead.IsEmpty();
	if (Player && Walker && !Walkthrough && !bWalking && ShotFile.IsEmpty() && !FParse::Param(FCommandLine::Get(), TEXT("NoHUD")))
	{
		if (UGameViewportClient* Viewport = GetWorld()->GetGameViewport())
		{
			Walker->LoadPreferences();
			Guide = SNew(SCityGuide, Player, Walker, Streamer.Get(), Sky.Get());
			Viewport->AddViewportWidgetContent(Guide.ToSharedRef(), 50);
		}
	}
	if (ShotFile.IsEmpty()) return;
	ShotIn = 60.f;
	FParse::Value(FCommandLine::Get(), TEXT("ShotAfter="), ShotIn);
}

void AKowloonGameMode::Tick(float Seconds)
{
	Super::Tick(Seconds);
	if (Guide) Guide->CheckShortcuts();
	if (Walkthrough && Streamer) Walkthrough->Tick(*Streamer);
	UpdateCastVisibility();
	if (bWalking) StepWalk(Seconds);
	// Everything stands: a few seconds more let the traced light settle.
	if (ShotIn > 4.f && !Streamer->IsBusy()) ShotIn = 4.f;
	if (ShotIn >= 0.f && (ShotIn -= Seconds) < 0.f)
	{
		FScreenshotRequest::RequestScreenshot(ShotFile, false, false);
		UE_LOG(LogKowloon, Log, TEXT("Picture asked for with %d chunks standing: %s"), Streamer->StandingCount(), *ShotFile);
		QuitIn = 3.f;
	}
	if (QuitIn >= 0.f && (QuitIn -= Seconds) < 0.f) FPlatformMisc::RequestExit(false);
}

void AKowloonGameMode::UpdateCastVisibility()
{
	const ULevel* Level = CastLevel ? CastLevel->GetLoadedLevel() : nullptr;
	const APlayerController* Player = GetWorld()->GetFirstPlayerController();
	if (!Level || !Streamer || !Player || !Player->PlayerCameraManager) return;
	const FVector Eye = Player->PlayerCameraManager->GetCameraLocation();

	// All mesh parts of an imported character share the same placement.
	TMap<FVector, bool> VisibleAt;
	for (AActor* Part : Level->Actors)
	{
		if (!Part || (!Part->IsA<ASkeletalMeshActor>() && !Part->IsA<AStaticMeshActor>())) continue;
		const FVector At = Part->GetActorLocation();
		const bool* Known = VisibleAt.Find(At);
		const bool bVisible = Known ? *Known : VisibleAt.Add(At, Streamer->CanShowCastAt(Eye, At));
		if (Part->IsHidden() == bVisible) Part->SetActorHiddenInGame(!bVisible);
	}
}

void AKowloonGameMode::StepWalk(float Seconds)
{
	const APlayerController* Player = GetWorld()->GetFirstPlayerController();
	AKowloonWalker* Walker = Player ? Cast<AKowloonWalker>(Player->GetPawn()) : nullptr;
	if (!Walker) return;
	if (SetOffIn > 0.f)
	{
		if (Streamer->IsBusy()) return;
		SetOffIn -= Seconds;
		if (SetOffIn <= 0.f) UE_LOG(LogKowloon, Log, TEXT("The walk sets off."));
		return;
	}
	Frames.Add(FApp::GetDeltaTime() * 1000.f);
	if (!Walker->StepToward(Ahead[0], Seconds)) return;
	Ahead.RemoveAt(0);
	if (!Ahead.IsEmpty()) return;
	bWalking = false;
	const FVector At = Walker->GetActorLocation();
	const float Feet = At.Z - Walker->GetCapsuleComponent()->GetScaledCapsuleHalfHeight();
	UE_LOG(LogKowloon, Log, TEXT("Walk ended at X %.2f, Y %.2f, Z %.2f metres."), At.X / 100, Feet / 100, At.Y / 100);
	TellFrames();
	QuitIn = 2.f;
}

void AKowloonGameMode::TellFrames()
{
	double Sum = 0;
	int32 Late = 0;
	for (const float Frame : Frames)
	{
		Sum += Frame;
		// Later than two turns of a 60 Hz screen, which the eye sees as a stutter.
		if (Frame > 33.4f) Late++;
	}
	Frames.Sort();
	const int32 Count = Frames.Num();
	UE_LOG(LogKowloon, Log, TEXT("The walk ended: %d frames in %.1f s, %.1f a second, middle %.1f ms, "
		"slowest hundredth %.1f ms, slowest %.1f ms, %d over 33 ms"),
		Count, Sum / 1000, Count * 1000 / Sum, Frames[Count / 2], Frames[Count * 99 / 100], Frames.Last(), Late);
}
