#include "Play/KowloonGameMode.h"
#include "Play/KowloonWalker.h"
#include "Sky/KowloonSky.h"
#include "World/ChunkList.h"
#include "World/ChunkStreamer.h"
#include "Kowloon.h"
#include "Engine/World.h"
#include "GameFramework/PlayerController.h"
#include "Misc/App.h"
#include "Misc/CommandLine.h"
#include "UnrealClient.h"

AKowloonGameMode::AKowloonGameMode()
{
	PrimaryActorTick.bCanEverTick = true;
	DefaultPawnClass = AKowloonWalker::StaticClass();
}

void AKowloonGameMode::StartPlay()
{
	Super::StartPlay();
	const bool bNight = FParse::Param(FCommandLine::Get(), TEXT("Night"));
	Sky = GetWorld()->SpawnActor<AKowloonSky>();
	Streamer = GetWorld()->SpawnActor<AChunkStreamer>();
	Streamer->OnListRead.AddWeakLambda(this, [this, bNight](const FChunkList& List)
	{
		Start = List.Start;
		StartYaw = List.StartYaw;
		StartPitch = List.StartPitch;
		Sky->Light(List, bNight);
	});
	Streamer->OnStartReady.AddUObject(this, &AKowloonGameMode::Arrive);
	FParse::Value(FCommandLine::Get(), TEXT("Shot="), ShotFile);
	FString Way;
	TArray<FString> Points;
	if (FParse::Value(FCommandLine::Get(), TEXT("Walk="), Way, false)) Way.ParseIntoArray(Points, TEXT(";"));
	for (const FString& Point : Points)
	{
		FString X, Z;
		if (Point.Split(TEXT(","), &X, &Z)) Ahead.Add(FVector2D(FCString::Atof(*X), FCString::Atof(*Z)) * 100.f);
	}
}

void AKowloonGameMode::Arrive()
{
	APlayerController* Player = GetWorld()->GetFirstPlayerController();
	// -Turn=DEGREES faces her another way at the start, for pictures of more than one view.
	float Turn = 0.f;
	FParse::Value(FCommandLine::Get(), TEXT("Turn="), Turn);
	AKowloonWalker* Walker = Player ? Cast<AKowloonWalker>(Player->GetPawn()) : nullptr;
	if (Walker) Walker->Arrive(Start, StartYaw + Turn, StartPitch);
	if (Player) Player->SetInputMode(FInputModeGameOnly());
	UE_LOG(LogKowloon, Log, TEXT("The start stands: %d chunks. The player may walk."), Streamer->StandingCount());
	bWalking = !Ahead.IsEmpty();
	if (ShotFile.IsEmpty()) return;
	ShotIn = 60.f;
	FParse::Value(FCommandLine::Get(), TEXT("ShotAfter="), ShotIn);
}

void AKowloonGameMode::Tick(float Seconds)
{
	Super::Tick(Seconds);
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
