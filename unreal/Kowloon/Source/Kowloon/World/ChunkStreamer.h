#pragma once

#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "World/ChunkList.h"
#include "ChunkStreamer.generated.h"

struct FGlbFile;
struct FStartupDownload;
struct FMeshDescription;
class UMaterialInterface;
class UPictureStore;
class UStaticMeshComponent;

// Keeps the part of the world near the player standing. It reads the server's list of chunks, fetches the ones that
// come within reach and lets go of the ones left behind.
UCLASS()
class AChunkStreamer : public AActor
{
	GENERATED_BODY()

public:
	AChunkStreamer();
	virtual void BeginPlay() override;
	virtual void Tick(float Seconds) override;

	// Centimetres from the player to the nearest side of a chunk's box.
	UPROPERTY(EditAnywhere, Category = "Chunks")
	float LoadWithin = 6000.f;

	UPROPERTY(EditAnywhere, Category = "Chunks")
	float DropBeyond = 7500.f;

	// The player is let go once every chunk this near the start stands, so that there is ground to stand on.
	UPROPERTY(EditAnywhere, Category = "Chunks")
	float StartWithin = 1200.f;

	// How many chunks may be on the way at the same time.
	UPROPERTY(EditAnywhere, Category = "Chunks")
	int32 AtOnce = 3;

	// Fallback for visible lamp meshes without a light in the list. Reach is in centimetres.
	UPROPERTY(EditAnywhere, Category = "Chunks")
	float LampLight = 16.f;

	UPROPERTY(EditAnywhere, Category = "Chunks")
	float LampReach = 400.f;

	DECLARE_MULTICAST_DELEGATE_OneParam(FListRead, const FChunkList&);
	FListRead OnListRead;
	FSimpleMulticastDelegate OnStartReady;

	bool IsStartReady() const { return bStartReady; }
	FText StartupStatus() const;
	FText StartupDetails() const;
	TOptional<float> StartupFraction() const;
	int32 StandingCount() const;
	const FChunkList& SceneList() const { return Chunks; }
	const FChunkObject* ObjectAt(const FHitResult& Hit) const;
	bool CanWalkToward(const FVector& From, const FVector& To, const FVector& Extent) const;
	bool CanShowCastAt(const FVector& Eye, const FVector& Feet) const;
	// True while a chunk that the player is near enough to see is still on its way.
	bool IsBusy() const { return bBusy; }

private:
	enum class EState : uint8 { Away, Coming, Dressing, Here, Failed };

	void PlanStartupDownload();
	void Bring(int32 Index);
	using FShape = TSharedPtr<FMeshDescription>;
	using FSpots = TArray<struct FLampSpot>;
	void Described(int32 Index, const TSharedPtr<const FGlbFile>& File, const FShape& Shape, const FSpots& Lamps, const FString& Why);
	void Stand(int32 Index, const FMeshDescription& Shape, const FSpots& Lamps, const FGlbFile& File, const TArray<UMaterialInterface*>& Surfaces);
	void Drop(int32 Index);
	void Failed(int32 Index, const FString& Why);
	FVector Viewer() const;

	FString Server;
	FChunkList Chunks;
	TArray<EState> States;
	int32 Coming = 0;
	TOptional<uint64> StartupNetworkBytes;
	int32 StartupTotal = 0;
	int32 StartupSettled = 0;
	FString StartupError;
	TSharedPtr<FStartupDownload> StartupDownload;
	bool bListRead = false;
	bool bStartupPlanned = false;
	bool bStartReady = false;
	bool bBusy = true;
	bool bNight = false;

	UPROPERTY()
	TArray<TObjectPtr<UStaticMeshComponent>> Standing;

	UPROPERTY()
	TObjectPtr<UPictureStore> Pictures;
};
