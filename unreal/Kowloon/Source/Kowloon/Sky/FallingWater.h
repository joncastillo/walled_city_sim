#pragma once

#include "CoreMinimal.h"
#include "Components/SceneComponent.h"
#include "FallingWater.generated.h"

struct FChunkList;
struct FChunkRain;
class UInstancedStaticMeshComponent;
class UMaterialInstanceDynamic;
class UStaticMeshComponent;

// One streak of rain in the air, with how solid it is in the alpha of its light.
struct FWaterStreak
{
	FVector Head, Tail;
	FLinearColor Light;
};

// The water that drops from the pipes and sheets over the lane, and the small waterfall off a sheet in heavy rain.
// It moves as in the web game: world/kowloon/ground/kwong-ming/leaks.ts and components/weather/drip/curtain.ts.
UCLASS()
class UFallingWater : public USceneComponent
{
	GENERATED_BODY()

public:
	// True for a rain area that is a single leak or a pouring edge, and not a stretch of open sky.
	static bool Owns(const FChunkRain& Area);
	// How strongly the waterfall runs: X for its threads and Y for the sheet between them.
	static FVector2f CurtainFlow(float Rain);

	void Place(const FChunkList& List, TFunctionRef<FLinearColor(const FVector&)> LightAt);
	void Advance(float Seconds, float Rain, const FVector& Eye);
	// Shows these streaks of rain in place of the last ones, each about a pixel wide and fading to its tail.
	void DrawStreaks(TConstArrayView<FWaterStreak> Now, const FVector& Eye);
	bool IsEmpty() const { return Leaks.IsEmpty() && Threads.IsEmpty() && Curtains.IsEmpty(); }

private:
	struct FThrown
	{
		float Angle, Out, Up, Size;
	};
	struct FLeak
	{
		FVector Ground;
		FLinearColor Light;
		// Metres and seconds.
		float Height, Every, Age, Fall;
		bool bWall, bRunoff;
		TStaticArray<FThrown, 9> Crown;
	};
	struct FThread
	{
		FVector Ground;
		FLinearColor Light;
		float Height, Fall, Phase, Size;
	};
	struct FSpray
	{
		FVector Ground;
		FVector2f Away;
		FLinearColor Light;
		float Up, Size, Phase;
	};
	struct FLipBead
	{
		FTransform At;
		FLinearColor Light;
	};

	void Clear();
	void PlaceCurtain(const TArray<FVector>& Edge, TFunctionRef<FLinearColor(const FVector&)> LightAt, FRandomStream& Random);
	UInstancedStaticMeshComponent* MakeInstances(class UStaticMesh* Mesh, int32 Count);

	TArray<FLeak> Leaks;
	TArray<FThread> Threads;
	TArray<FSpray> Spray;
	TArray<FLipBead> Lip;
	FRandomStream Chance;
	double Clock = 0.0;
	bool bShown = true;

	UPROPERTY()
	TObjectPtr<UInstancedStaticMeshComponent> Beads;

	UPROPERTY()
	TObjectPtr<UInstancedStaticMeshComponent> Rings;

	// Kept for the whole visit. It grows to the heaviest rain so far.
	UPROPERTY()
	TObjectPtr<UInstancedStaticMeshComponent> Streaks;

	// Two for each pouring edge: the threads, then the sheet.
	UPROPERTY()
	TArray<TObjectPtr<UStaticMeshComponent>> Curtains;

	UPROPERTY()
	TArray<TObjectPtr<UMaterialInstanceDynamic>> CurtainLooks;
};
