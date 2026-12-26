#pragma once

#include "CoreMinimal.h"
#include "GameFramework/Character.h"
#include "KowloonWalker.generated.h"

class UCameraComponent;
class USpringArmComponent;
class UStaticMeshComponent;
class UInputAction;
class UInputMappingContext;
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
	virtual void SetupPlayerInputComponent(UInputComponent* Input) override;

	// Puts her feet at the start and lets her walk. Until then she hangs still, as there is no ground yet.
	void Arrive(const FVector& Feet, float Yaw);

	// Centimetres a second.
	UPROPERTY(EditAnywhere, Category = "Walker")
	float WalkSpeed = 150.f;

	UPROPERTY(EditAnywhere, Category = "Walker")
	float RunSpeed = 380.f;

	// How far behind her the camera sits in third person.
	UPROPERTY(EditAnywhere, Category = "Walker")
	float BehindHer = 260.f;

private:
	void Move(const FInputActionValue& Value);
	void Look(const FInputActionValue& Value);
	void Run(const FInputActionValue& Value);
	void ChangeView();

	UPROPERTY()
	TObjectPtr<USpringArmComponent> Boom;

	UPROPERTY()
	TObjectPtr<UCameraComponent> Eye;

	// Stands in for her body in third person until the game's own people are brought over.
	UPROPERTY()
	TObjectPtr<UStaticMeshComponent> Body;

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

	bool bThirdPerson = false;
};
