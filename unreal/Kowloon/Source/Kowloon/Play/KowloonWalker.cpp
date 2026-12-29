#include "Play/KowloonWalker.h"
#include "Kowloon.h"
#include "World/ChunkStreamer.h"
#include "HAL/PlatformTime.h"
#include "Camera/CameraComponent.h"
#include "Components/CapsuleComponent.h"
#include "Animation/AnimSequence.h"
#include "Components/SkeletalMeshComponent.h"
#include "Engine/LocalPlayer.h"
#include "Engine/SkeletalMesh.h"
#include "EnhancedInputComponent.h"
#include "EnhancedInputSubsystems.h"
#include "GameFramework/CharacterMovementComponent.h"
#include "GameFramework/PlayerController.h"
#include "GameFramework/SpringArmComponent.h"
#include "InputAction.h"
#include "InputMappingContext.h"
#include "InputModifiers.h"
#include "Misc/CommandLine.h"
#include "Misc/ConfigCacheIni.h"

namespace
{
	// A girl of about thirteen: 1.5 m tall with her eyes at 1.4 m.
	const float HalfHeight = 75.f, Radius = 22.f, EyeAboveMiddle = 65.f;

	// Sends a key to one direction of a two-way action. Keys push along x unless turned, and forwards unless reversed.
	// Her clips were recorded at these speeds, in centimetres a second (tools/chunks/mei-entry.ts).
	const float WalkRecorded = 130.f, RunRecorded = 340.f;
	const TCHAR* MeiFolder = TEXT("/Game/People/Mei/mei/SkeletalMeshes/");
	const TCHAR* MeiParts[] = { TEXT("meiBottom"), TEXT("meiTop"), TEXT("meiLimbs"), TEXT("meiHead"), TEXT("meiEyes"), TEXT("meiMouth"),
		TEXT("upperLashes"), TEXT("sweptHair"), TEXT("ponytail") };

	template <class T> T* MeiFile(const TCHAR* Name)
	{
		return LoadObject<T>(nullptr, *FString::Printf(TEXT("%s%s.%s"), MeiFolder, Name, Name));
	}

	UAnimSequence* MeiClip(const TCHAR* Name, const USkeletalMeshComponent& Mesh)
	{
		const USkeletalMesh* Model = Mesh.GetSkeletalMeshAsset();
		if (!Model) return nullptr;
		for (const TCHAR* Suffix : { TEXT(""), TEXT("1") })
			if (UAnimSequence* Clip = MeiFile<UAnimSequence>(*(FString(Name) + Suffix)))
				if (Clip->GetSkeleton() == Model->GetSkeleton()) return Clip;
		return nullptr;
	}

	void Bind(UInputMappingContext* Keys, UInputAction* Action, FKey Key, bool bAlongY = false, bool bReversed = false)
	{
		FEnhancedActionKeyMapping& Mapping = Keys->MapKey(Action, Key);
		if (bAlongY) Mapping.Modifiers.Add(NewObject<UInputModifierSwizzleAxis>(Keys));
		if (bReversed) Mapping.Modifiers.Add(NewObject<UInputModifierNegate>(Keys));
	}
}

AKowloonWalker::AKowloonWalker()
{
	GetCapsuleComponent()->InitCapsuleSize(Radius, HalfHeight);
	bUseControllerRotationYaw = true;
	UCharacterMovementComponent* Legs = GetCharacterMovement();
	Legs->MaxWalkSpeed = WalkSpeed;
	// The city's stair steps are about 20 cm high.
	Legs->MaxStepHeight = 30.f;
	Legs->SetWalkableFloorAngle(50.f);
	Legs->BrakingDecelerationWalking = 900.f;

	Boom = CreateDefaultSubobject<USpringArmComponent>(TEXT("Boom"));
	Boom->SetupAttachment(RootComponent);
	Boom->SetRelativeLocation(FVector(0, 0, EyeAboveMiddle));
	Boom->TargetArmLength = 0.f;
	Boom->bUsePawnControlRotation = true;
	// Pulls the camera in when a wall comes between it and her, which the narrow lanes need all the time.
	Boom->bDoCollisionTest = true;
	Boom->ProbeSize = 8.f;
	Eye = CreateDefaultSubobject<UCameraComponent>(TEXT("Eye"));
	Eye->SetupAttachment(Boom);
	Eye->SetFieldOfView(Lens);

	// Her model stands with its feet at its origin and faces glTF's -Z. -MeiYaw=DEGREES turns it, to find the right way.
	float Facing = 90.f;
	FParse::Value(FCommandLine::Get(), TEXT("MeiYaw="), Facing);
	GetMesh()->SetRelativeLocationAndRotation(FVector(0, 0, -HalfHeight), FRotator(0, Facing, 0));
	for (const TCHAR* Name : MeiParts)
	{
		USkeletalMeshComponent* Part = Parts.IsEmpty() ? GetMesh() : CreateDefaultSubobject<USkeletalMeshComponent>(FName(Name));
		if (Part != GetMesh()) Part->SetupAttachment(GetMesh());
		Part->SetSkeletalMesh(MeiFile<USkeletalMesh>(Name));
		Part->SetCollisionEnabled(ECollisionEnabled::NoCollision);
		Parts.Add(Part);
		if (FCString::Strcmp(Name, TEXT("ponytail")) == 0) Ponytail = Part;
	}
	IdleClip = MeiClip(TEXT("meiIdle"), *GetMesh());
	WalkClip = MeiClip(TEXT("meiWalk"), *GetMesh());
	RunClip = MeiClip(TEXT("meiRun"), *GetMesh());
	if (Ponytail)
	{
		TailIdle = MeiClip(TEXT("meiIdle"), *Ponytail);
		TailWalk = MeiClip(TEXT("meiWalk"), *Ponytail);
		TailRun = MeiClip(TEXT("meiRun"), *Ponytail);
	}
}

void AKowloonWalker::LoadPreferences()
{
	const TCHAR* Section = TEXT("Kowloon.Camera");
	if (!FParse::Param(FCommandLine::Get(), TEXT("FirstPerson")))
		GConfig->GetBool(Section, TEXT("ThirdPerson"), bThirdPerson, GGameUserSettingsIni);
	int32 Degrees = Lens, Percent = LookPercent;
	GConfig->GetInt(Section, TEXT("FieldOfView"), Degrees, GGameUserSettingsIni);
	GConfig->GetInt(Section, TEXT("Sensitivity"), Percent, GGameUserSettingsIni);
	SetLens(Degrees);
	SetSensitivity(Percent);
	ShowBody();
}

void AKowloonWalker::SavePreferences() const
{
	const TCHAR* Section = TEXT("Kowloon.Camera");
	GConfig->SetBool(Section, TEXT("ThirdPerson"), bThirdPerson, GGameUserSettingsIni);
	GConfig->SetInt(Section, TEXT("FieldOfView"), Lens, GGameUserSettingsIni);
	GConfig->SetInt(Section, TEXT("Sensitivity"), LookPercent, GGameUserSettingsIni);
	GConfig->Flush(false, GGameUserSettingsIni);
}

void AKowloonWalker::SetLens(int32 Degrees)
{
	Lens = FMath::Clamp(Degrees, 60, 105);
	Eye->SetFieldOfView(Lens);
}

void AKowloonWalker::SetSensitivity(int32 Percent)
{
	LookPercent = FMath::Clamp(Percent, 25, 250);
}

void AKowloonWalker::OpenControls()
{
	StopJumping();
	GetCharacterMovement()->MaxWalkSpeed = WalkSpeed;
	if (GetCharacterMovement()->IsMovingOnGround()) GetCharacterMovement()->StopMovementImmediately();
}

void AKowloonWalker::Inspect(bool bEnable)
{
	// Keep the original line of sight, including the third-person camera's distance from the object.
	for (USkeletalMeshComponent* Part : Parts) Part->SetHiddenInGame(!bThirdPerson || bEnable);
	Eye->SetFieldOfView(bEnable ? Lens * .6f : float(Lens));
}

void AKowloonWalker::ShowBody()
{
	Boom->TargetArmLength = bThirdPerson ? BehindHer : 0.f;
	// In first person her own head would fill the view.
	for (USkeletalMeshComponent* Part : Parts) Part->SetHiddenInGame(!bThirdPerson);
}

void AKowloonWalker::Tick(float Seconds)
{
	Super::Tick(Seconds);
	const float Speed = GetVelocity().Size2D();
	UAnimSequence* Wanted = Speed < 10.f ? IdleClip : Speed < (WalkSpeed + RunSpeed) / 2 ? WalkClip : RunClip;
	if (!Wanted) return;
	if (Wanted != Playing)
	{
		GetMesh()->PlayAnimation(Playing = Wanted, true);
		UAnimSequence* TailClip = Wanted == WalkClip ? TailWalk : Wanted == RunClip ? TailRun : TailIdle;
		if (Ponytail && TailClip) Ponytail->PlayAnimation(TailClip, true);
	}
	// The clip keeps step with the ground, so her feet slide as little as a recorded walk allows.
	const float Recorded = Wanted == WalkClip ? WalkRecorded : Wanted == RunClip ? RunRecorded : 0.f;
	const float Rate = Recorded > 0.f ? FMath::Clamp(Speed / Recorded, .6f, 1.5f) : 1.f;
	GetMesh()->SetPlayRate(Rate);
	if (Ponytail) Ponytail->SetPlayRate(Rate);
}

void AKowloonWalker::BeginPlay()
{
	Super::BeginPlay();
	GetCharacterMovement()->SetMovementMode(MOVE_None);
	if (FParse::Param(FCommandLine::Get(), TEXT("FirstPerson"))) bThirdPerson = false;
	// Hide Mei from the camera during close-ups but keep the shadow at her feet.
	// A scripted walkthrough has a separate camera and no walker in the scene.
	FString Route;
	const bool bInScene = !FParse::Value(FCommandLine::Get(), TEXT("Walkthrough="), Route);
	for (USkeletalMeshComponent* Part : Parts)
	{
		if (Part != GetMesh() && Part != Ponytail) Part->SetLeaderPoseComponent(GetMesh());
		Part->SetCastShadow(true);
		Part->SetCastHiddenShadow(bInScene);
	}
	ShowBody();

	MoveAction = NewObject<UInputAction>(this);
	MoveAction->ValueType = EInputActionValueType::Axis2D;
	LookAction = NewObject<UInputAction>(this);
	LookAction->ValueType = EInputActionValueType::Axis2D;
	RunAction = NewObject<UInputAction>(this);
	JumpAction = NewObject<UInputAction>(this);
	ViewAction = NewObject<UInputAction>(this);
	Keys = NewObject<UInputMappingContext>(this);
	Bind(Keys, MoveAction, EKeys::W, true);
	Bind(Keys, MoveAction, EKeys::S, true, true);
	Bind(Keys, MoveAction, EKeys::D);
	Bind(Keys, MoveAction, EKeys::A, false, true);
	Bind(Keys, MoveAction, EKeys::Gamepad_Left2D);
	Bind(Keys, LookAction, EKeys::Mouse2D);
	Bind(Keys, LookAction, EKeys::Gamepad_Right2D);
	Bind(Keys, RunAction, EKeys::LeftShift);
	Bind(Keys, RunAction, EKeys::Gamepad_LeftThumbstick);
	Bind(Keys, JumpAction, EKeys::SpaceBar);
	Bind(Keys, JumpAction, EKeys::Gamepad_FaceButton_Bottom);
	Bind(Keys, ViewAction, EKeys::V);
	Bind(Keys, ViewAction, EKeys::Gamepad_RightThumbstick);

	// The actions did not exist yet when the engine first asked for the bindings.
	if (InputComponent) SetupPlayerInputComponent(InputComponent);
}

void AKowloonWalker::SetupPlayerInputComponent(UInputComponent* Input)
{
	Super::SetupPlayerInputComponent(Input);
	UEnhancedInputComponent* Bound = Cast<UEnhancedInputComponent>(Input);
	if (!Bound) UE_LOG(LogKowloon, Error, TEXT("The keys cannot be set up: Config/DefaultInput.ini must name the Enhanced Input classes."));
	if (!Bound || !MoveAction) return;
	UE_LOG(LogKowloon, Log, TEXT("The keys are set up."));
	// The keys are handed over here and not at the start of play: she has no controller yet then, so they went nowhere
	// and she could not move (2026-12-27).
	const APlayerController* Player = Cast<APlayerController>(GetController());
	const ULocalPlayer* Local = Player ? Player->GetLocalPlayer() : nullptr;
	UEnhancedInputLocalPlayerSubsystem* Hands = Local ? Local->GetSubsystem<UEnhancedInputLocalPlayerSubsystem>() : nullptr;
	if (Hands && !Hands->HasMappingContext(Keys)) Hands->AddMappingContext(Keys, 0);
	Bound->ClearActionBindings();
	Bound->BindAction(MoveAction, ETriggerEvent::Triggered, this, &AKowloonWalker::Move);
	Bound->BindAction(LookAction, ETriggerEvent::Triggered, this, &AKowloonWalker::Look);
	Bound->BindAction(RunAction, ETriggerEvent::Started, this, &AKowloonWalker::Run);
	Bound->BindAction(RunAction, ETriggerEvent::Completed, this, &AKowloonWalker::Run);
	Bound->BindAction(JumpAction, ETriggerEvent::Started, this, &ACharacter::Jump);
	Bound->BindAction(JumpAction, ETriggerEvent::Completed, this, &ACharacter::StopJumping);
	Bound->BindAction(ViewAction, ETriggerEvent::Started, this, &AKowloonWalker::ChangeView);
}

void AKowloonWalker::Arrive(const FVector& Feet, float Yaw, float Pitch)
{
	// A hand's width above the ground, so that she settles onto it and does not start inside it.
	SetActorLocation(Feet + FVector(0, 0, HalfHeight + 10.f));
	if (AController* Mind = GetController()) Mind->SetControlRotation(FRotator(Pitch, Yaw, 0));
	GetCharacterMovement()->SetMovementMode(MOVE_Walking);
}

bool AKowloonWalker::StepToward(const FVector2D& Point, float Seconds)
{
	const FVector2D Way = Point - FVector2D(GetActorLocation());
	// Turning early rounds off the bends.
	if (Way.Size() < 60.f) return true;
	const FRotator Now = GetControlRotation();
	const float Yaw = FMath::RadiansToDegrees(FMath::Atan2(Way.Y, Way.X));
	if (AController* Mind = GetController()) Mind->SetControlRotation(FMath::RInterpTo(Now, FRotator(Now.Pitch, Yaw, 0), Seconds, 1.5f));
	MoveAlong(FVector(Way.GetSafeNormal(), 0.f));
	return false;
}

void AKowloonWalker::UseCollisionFrom(AChunkStreamer* Source)
{
	Streamer = Source;
}

bool AKowloonWalker::WaitingForScenery() const
{
	return FPlatformTime::Seconds() < SceneryWaitUntil;
}

void AKowloonWalker::MoveAlong(const FVector& Direction)
{
	const float Strength = FMath::Min(1.f, Direction.Size());
	if (Strength <= KINDA_SMALL_NUMBER) return;
	const FVector Forward = Direction.GetSafeNormal();
	if (const AChunkStreamer* Scene = Streamer.Get())
	{
		UCharacterMovementComponent* Legs = GetCharacterMovement();
		const FVector From = GetActorLocation();
		const UCapsuleComponent* Capsule = GetCapsuleComponent();
		const float CapsuleRadius = Capsule->GetScaledCapsuleRadius();
		const FVector Extent(CapsuleRadius, CapsuleRadius, Capsule->GetScaledCapsuleHalfHeight() + 35.f);
		// Reserve a little stopping distance at running speed and cover the floor below the capsule.
		const FVector Ahead = From + Forward * FMath::Clamp(Legs->MaxWalkSpeed * .16f, 25.f, 65.f);
		if (!Scene->CanWalkToward(From, Ahead, Extent))
		{
			Legs->Velocity.X = Legs->Velocity.Y = 0.;
			ConsumeMovementInputVector();
			SceneryWaitUntil = FPlatformTime::Seconds() + .25;
			return;
		}
	}
	AddMovementInput(Forward, Strength);
}

void AKowloonWalker::Move(const FInputActionValue& Value)
{
	const FVector2D Push = Value.Get<FVector2D>();
	MoveAlong(GetActorForwardVector() * Push.Y + GetActorRightVector() * Push.X);
}

void AKowloonWalker::Look(const FInputActionValue& Value)
{
	const FVector2D Turn = Value.Get<FVector2D>() * (LookPercent / 100.0);
	AddControllerYawInput(Turn.X);
	// Pushing the mouse away looks up.
	AddControllerPitchInput(-Turn.Y);
}

void AKowloonWalker::Run(const FInputActionValue& Value)
{
	GetCharacterMovement()->MaxWalkSpeed = Value.Get<bool>() ? RunSpeed : WalkSpeed;
}

void AKowloonWalker::ChangeView()
{
	bThirdPerson = !bThirdPerson;
	ShowBody();
}
