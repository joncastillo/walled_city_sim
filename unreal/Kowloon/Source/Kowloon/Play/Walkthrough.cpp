#include "Play/Walkthrough.h"
#include "Kowloon.h"
#include "World/ChunkStreamer.h"
#include "World/WorldUnits.h"
#include "Async/Async.h"
#include "Camera/CameraActor.h"
#include "Camera/CameraComponent.h"
#include "Components/CapsuleComponent.h"
#include "Dom/JsonObject.h"
#include "Engine/GameViewportClient.h"
#include "Engine/LevelStreamingDynamic.h"
#include "Engine/World.h"
#include "GameFramework/Character.h"
#include "GameFramework/CharacterMovementComponent.h"
#include "GameFramework/PlayerController.h"
#include "HAL/FileManager.h"
#include "ImageCore.h"
#include "ImageUtils.h"
#include "Misc/App.h"
#include "Misc/FileHelper.h"
#include "Misc/Paths.h"
#include "Serialization/JsonSerializer.h"
#include "UnrealClient.h"

FWalkthrough::~FWalkthrough()
{
	if (CaptureHandle.IsValid()) UGameViewportClient::OnScreenshotCaptured().Remove(CaptureHandle);
}

bool FWalkthrough::Read(const FString& Timeline, const FString& Into)
{
	FString Json;
	TSharedPtr<FJsonObject> Root;
	const TArray<TSharedPtr<FJsonValue>>* Rows = nullptr;
	if (!FFileHelper::LoadFileToString(Json, *Timeline) || !FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(Json), Root)
		|| !Root.IsValid() || !Root->TryGetArrayField(TEXT("frames"), Rows) || !Root->TryGetNumberField(TEXT("fps"), Rate)
		|| Rate < 1 || Rate > 120 || Rows->IsEmpty() || Into.IsEmpty()) return false;

	for (const TSharedPtr<FJsonValue>& Row : *Rows)
	{
		const TArray<TSharedPtr<FJsonValue>>* Values = nullptr;
		if (!Row->TryGetArray(Values) || Values->Num() != 8) return false;
		double V[8];
		for (int32 I = 0; I < 8; I++) if (!(*Values)[I]->TryGetNumber(V[I]) || !FMath::IsFinite(V[I])) return false;
		Views.Add({ KowloonUnits::ToUnreal(V[0], V[1], V[2]), float(V[3] * 100.0),
			float(-90.0 - FMath::RadiansToDegrees(V[4])), float(-FMath::RadiansToDegrees(V[5])),
			float(-90.0 - FMath::RadiansToDegrees(V[6])) });
	}
	Output = FPaths::ConvertRelativePathToFull(Into);
	return IFileManager::Get().DirectoryExists(*Output) || IFileManager::Get().MakeDirectory(*Output, true);
}

void FWalkthrough::Start(APlayerController& Controller, ULevelStreamingDynamic* InCastLevel)
{
	Player = &Controller;
	CastLevel = InCastLevel;
	Camera = Controller.GetWorld()->SpawnActor<ACameraActor>();
	if (!Camera.IsValid())
	{
		UE_LOG(LogKowloon, Error, TEXT("Could not start the walkthrough camera."));
		FPlatformMisc::RequestExitWithStatus(false, 1);
		return;
	}
	const float Fov = FMath::RadiansToDegrees(2.0 * FMath::Atan(FMath::Tan(FMath::DegreesToRadians(34.0)) * 16.0 / 9.0));
	Camera->GetCameraComponent()->SetFieldOfView(Fov);
	Controller.SetViewTarget(Camera.Get());
	if (ACharacter* Walker = Cast<ACharacter>(Controller.GetPawn()))
	{
		Walker->GetCharacterMovement()->DisableMovement();
		Walker->SetActorEnableCollision(false);
		Walker->SetActorHiddenInGame(true);
	}
	FApp::SetUseFixedTimeStep(true);
	// Each saved view includes one frame to place the camera and one to read it back.
	FApp::SetFixedDeltaTime(1.0 / (2 * Rate));
	MoveTo(Views[0]);
	CaptureHandle = UGameViewportClient::OnScreenshotCaptured().AddRaw(this, &FWalkthrough::Captured);
	UE_LOG(LogKowloon, Log, TEXT("Walkthrough camera ready for %d frames at %d fps."), Views.Num(), Rate);
}

void FWalkthrough::MoveTo(const FView& View)
{
	Camera->SetActorLocationAndRotation(FVector(View.Feet.X, View.Feet.Y, View.Eye), FRotator(View.Pitch, View.Yaw, 0));
	if (ACharacter* Walker = Cast<ACharacter>(Player->GetPawn()))
	{
		const float Half = Walker->GetCapsuleComponent()->GetScaledCapsuleHalfHeight();
		const FVector Centre = View.Feet + FVector(0, 0, Half);
		Walker->SetActorLocationAndRotation(Centre, FRotator(0, View.Body, 0), false, nullptr, ETeleportType::TeleportPhysics);
	}
	if (Player->PlayerCameraManager) Player->PlayerCameraManager->UpdateCamera(0.f);
}

void FWalkthrough::Tick(const AChunkStreamer& Streamer)
{
	if (!Player.IsValid() || !Camera.IsValid() || bRequested) return;
	if (const ULevelStreamingDynamic* Cast = CastLevel.Get(); Cast && !Cast->IsLevelVisible())
	{
		if (Cast->GetLevelStreamingState() == ELevelStreamingState::FailedToLoad)
		{
			UE_LOG(LogKowloon, Error, TEXT("Could not load the walkthrough cast."));
			FPlatformMisc::RequestExitWithStatus(false, 1);
		}
		return;
	}
	if (Files->Failed || Next == Views.Num())
	{
		if (Files->Writing > 0) return;
		UE_LOG(LogKowloon, Log, TEXT("Walkthrough %s after %d frames."), Files->Failed ? TEXT("failed") : TEXT("finished"), Next);
		FPlatformMisc::RequestExitWithStatus(false, Files->Failed ? 1 : 0);
		return;
	}
	if (Files->Writing >= 5) return;
	if (!bPositioned)
	{
		MoveTo(Views[Next]);
		bPositioned = true;
		return;
	}
	if (Streamer.IsBusy() || Warmup-- > 0) return;
	bRequested = true;
	FScreenshotRequest::RequestScreenshot(false);
}

void FWalkthrough::Captured(int32 Width, int32 Height, const TArray<FColor>& Pixels)
{
	if (!bRequested) return;
	bRequested = false;
	bPositioned = false;
	if (Width != 2560 || Height != 1440)
	{
		UE_LOG(LogKowloon, Error, TEXT("Expected 2560 x 1440 walkthrough frames, got %d x %d."), Width, Height);
		Files->Failed = true;
		return;
	}
	const FString Path = Output / FString::Printf(TEXT("%06d.jpg"), Next++);
	if (Next % 300 == 0) UE_LOG(LogKowloon, Log, TEXT("Walkthrough %d/%d frames."), Next, Views.Num());
	++Files->Writing;
	Async(EAsyncExecution::ThreadPool, [Files = Files, Path, Width, Height, Pixels]()
	{
		TArray64<uint8> Encoded;
		const FImageView Image(Pixels.GetData(), Width, Height);
		if (!FImageUtils::CompressImage(Encoded, TEXT("jpg"), Image, 96) || !FFileHelper::SaveArrayToFile(Encoded, *Path))
			Files->Failed = true;
		--Files->Writing;
	});
}
