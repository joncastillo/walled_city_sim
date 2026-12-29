#pragma once

#include "CoreMinimal.h"
#include "GameFramework/Character.h"
#include "KowloonWalker.generated.h"

class AChunkStreamer;
class UCameraComponent;
class USpringArmComponent;
class UStaticMeshComponent;
class UInputAction;
class UInputMappingContext;
class UAnimSequence;
class USkeletalMeshComponent;
struct FInputActionValue;

// The player. Walks with WASD or the left stick, looks with the mouse or the right stick, runs with Shift and
// changes between first and third person with V. The keys are set up in code, so the project needs no input files.
UCLASS()
class AKowloonWalker : public ACharacter
{
	GENERATED_BODY()

public:
	AKowloonWalker();
	virtual void BeginPlay() override;
	virtual void Tick(float Seconds) override;
	virtual void SetupPlayerInputComponent(UInputComponent* Input) override;

	// Puts her feet at the start and lets her walk. Until then she hangs still, as there is no ground yet.
	void Arrive(const FVector& Feet, float Yaw, float Pitch = 0.f);

	// Walks and turns toward a point on the ground for one frame. Returns true once she is there.
	bool StepToward(const FVector2D& Point, float Seconds);
	void UseCollisionFrom(AChunkStreamer* Source);
	bool WaitingForScenery() const;

	// Only interactive play reads saved preferences. The scripted camera always starts with the supplied settings.
	void LoadPreferences();
	void SavePreferences() const;
	void OpenControls();
	void Inspect(bool bEnable);
	bool ThirdPerson() const { return bThirdPerson; }
	void ChangeView();
	int32 FieldOfView() const { return Lens; }
	int32 Sensitivity() const { return LookPercent; }
	void SetLens(int32 Degrees);
	void SetSensitivity(int32 Percent);

	// Centimetres a second.
	UPROPERTY(EditAnywhere, Category = "Walker")
	float WalkSpeed = 150.f;

	UPROPERTY(EditAnywhere, Category = "Walker")
	float RunSpeed = 380.f;

	// How far behind her the camera sits in third person.
	UPROPERTY(EditAnywhere, Category = "Walker")
	float BehindHer = 190.f;

private:
	void MoveAlong(const FVector& Direction);
	void Move(const FInputActionValue& Value);
	TWeakObjectPtr<AChunkStreamer> Streamer;
	double SceneryWaitUntil = 0.;
	void Look(const FInputActionValue& Value);
	void Run(const FInputActionValue& Value);
	int32 Lens = 80;
	int32 LookPercent = 100;

	UPROPERTY()
	TObjectPtr<USpringArmComponent> Boom;

	UPROPERTY()
	TObjectPtr<UCameraComponent> Eye;

	// The body leads its render parts. The separately rigged ponytail has its own clips.
	UPROPERTY()
	TArray<TObjectPtr<USkeletalMeshComponent>> Parts;

	UPROPERTY()
	TObjectPtr<USkeletalMeshComponent> Ponytail;

	UPROPERTY()
	TObjectPtr<UAnimSequence> TailIdle;

	UPROPERTY()
	TObjectPtr<UAnimSequence> TailWalk;

	UPROPERTY()
	TObjectPtr<UAnimSequence> TailRun;

	UPROPERTY()
	TObjectPtr<UAnimSequence> IdleClip;

	UPROPERTY()
	TObjectPtr<UAnimSequence> WalkClip;

	UPROPERTY()
	TObjectPtr<UAnimSequence> RunClip;

	UPROPERTY()
	TObjectPtr<UAnimSequence> Playing;

	UPROPERTY()
	TObjectPtr<UInputMappingContext> Keys;

	UPROPERTY()
	TObjectPtr<UInputAction> MoveAction;

	UPROPERTY()
	TObjectPtr<UInputAction> LookAction;

	UPROPERTY()
	TObjectPtr<UInputAction> RunAction;

	UPROPERTY()
	TObjectPtr<UInputAction> JumpAction;

	UPROPERTY()
	TObjectPtr<UInputAction> ViewAction;

	void ShowBody();

	bool bThirdPerson = true;
};
