#include "Play/KowloonGameMode.h"
#include "Play/KowloonWalker.h"
#include "Sky/KowloonSky.h"
#include "World/ChunkList.h"
#include "World/ChunkStreamer.h"
#include "Kowloon.h"
#include "Engine/World.h"
#include "GameFramework/PlayerController.h"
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
}

void AKowloonGameMode::Arrive()
{
	APlayerController* Player = GetWorld()->GetFirstPlayerController();
	// -Turn=DEGREES faces her another way at the start, for pictures of more than one view.
	float Turn = 0.f;
	FParse::Value(FCommandLine::Get(), TEXT("Turn="), Turn);
	if (AKowloonWalker* Walker = Player ? Cast<AKowloonWalker>(Player->GetPawn()) : nullptr) Walker->Arrive(Start, StartYaw + Turn, StartPitch);
	if (Player) Player->SetInputMode(FInputModeGameOnly());
	UE_LOG(LogKowloon, Log, TEXT("The start stands: %d chunks. The player may walk."), Streamer->StandingCount());
	if (ShotFile.IsEmpty()) return;
	ShotIn = 60.f;
	FParse::Value(FCommandLine::Get(), TEXT("ShotAfter="), ShotIn);
}

void AKowloonGameMode::Tick(float Seconds)
{
	Super::Tick(Seconds);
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
