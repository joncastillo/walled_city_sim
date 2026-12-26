#include "World/ChunkStreamer.h"
#include "World/ChunkMesh.h"
#include "World/Download.h"
#include "World/GlbFile.h"
#include "World/PictureStore.h"
#include "World/Surfaces.h"
#include "Kowloon.h"
#include "Async/Async.h"
#include "Components/StaticMeshComponent.h"
#include "Engine/Engine.h"
#include "Engine/StaticMesh.h"
#include "Engine/World.h"
#include "GameFramework/PlayerController.h"
#include "Misc/CommandLine.h"
#include "Misc/ConfigCacheIni.h"

AChunkStreamer::AChunkStreamer()
{
	PrimaryActorTick.bCanEverTick = true;
	RootComponent = CreateDefaultSubobject<USceneComponent>(TEXT("World"));
	RootComponent->SetMobility(EComponentMobility::Static);
}

void AChunkStreamer::BeginPlay()
{
	Super::BeginPlay();
	// The server comes from Config/DefaultGame.ini. -ChunkServer=ADDRESS on the command line names another.
	GConfig->GetString(TEXT("Kowloon"), TEXT("ChunkServer"), Server, GGameIni);
	FParse::Value(FCommandLine::Get(), TEXT("ChunkServer="), Server);
	if (!Server.EndsWith(TEXT("/"))) Server += TEXT("/");
	Pictures = NewObject<UPictureStore>(this);
	Pictures->Server = Server;

	const TWeakObjectPtr<AChunkStreamer> Self(this);
	FetchFile(Server + TEXT("manifest.json"), [Self](bool bOk, const TArray<uint8>& Bytes)
	{
		if (!Self.IsValid()) return;
		const FUTF8ToTCHAR Text((const ANSICHAR*)Bytes.GetData(), Bytes.Num());
		if (!bOk || !ReadChunkList(FString(Text.Length(), Text.Get()), Self->Chunks))
		{
			UE_LOG(LogKowloon, Error, TEXT("No chunk list at %smanifest.json. Is the chunk server running?"), *Self->Server);
			// Without the list there is only an empty sky, so the player is told why.
			const FString Help = TEXT("No world: nothing answers at ") + Self->Server + TEXT(". Start it with: node tools-project/chunks/serve.mjs");
			if (GEngine) GEngine->AddOnScreenDebugMessage(-1, 3600.f, FColor::Yellow, Help);
			return;
		}
		Self->States.Init(EState::Away, Self->Chunks.Chunks.Num());
		Self->Standing.SetNum(Self->Chunks.Chunks.Num());
		Self->bListRead = true;
		UE_LOG(LogKowloon, Log, TEXT("%d chunks and %d lamps listed by %s"), Self->Chunks.Chunks.Num(), Self->Chunks.Lamps.Num(), *Self->Server);
		Self->OnListRead.Broadcast(Self->Chunks);
	});
}

FVector AChunkStreamer::Viewer() const
{
	const APlayerController* Player = bStartReady ? GetWorld()->GetFirstPlayerController() : nullptr;
	return Player && Player->PlayerCameraManager ? Player->PlayerCameraManager->GetCameraLocation() : Chunks.Start;
}

int32 AChunkStreamer::StandingCount() const
{
	return States.FilterByPredicate([](EState State) { return State == EState::Here; }).Num();
}

void AChunkStreamer::Tick(float Seconds)
{
	Super::Tick(Seconds);
	if (!bListRead) return;
	const FVector From = Viewer();
	int32 Nearest = INDEX_NONE;
	double NearestAway = LoadWithin;
	bool bStartStands = true;
	for (int32 i = 0; i < States.Num(); i++)
	{
		const double Away = FMath::Sqrt(Chunks.Chunks[i].Box.ComputeSquaredDistanceToPoint(From));
		if (States[i] == EState::Here && Away > DropBeyond) Drop(i);
		if (States[i] == EState::Away && Away < NearestAway)
		{
			Nearest = i;
			NearestAway = Away;
		}
		const bool bSettled = States[i] == EState::Here || States[i] == EState::Failed;
		if (!bSettled && FMath::Sqrt(Chunks.Chunks[i].Box.ComputeSquaredDistanceToPoint(Chunks.Start)) < StartWithin) bStartStands = false;
	}
	// One new chunk a frame, the nearest first.
	if (Nearest != INDEX_NONE && Coming < AtOnce) Bring(Nearest);
	if (bStartStands && !bStartReady)
	{
		bStartReady = true;
		OnStartReady.Broadcast();
	}
}

void AChunkStreamer::Bring(int32 Index)
{
	States[Index] = EState::Coming;
	Coming++;
	const TWeakObjectPtr<AChunkStreamer> Self(this);
	FetchFile(Server + Chunks.Chunks[Index].File, [Self, Index](bool bOk, const TArray<uint8>& Bytes)
	{
		if (!Self.IsValid()) return;
		if (!bOk) return Self->Failed(Index, TEXT("it did not arrive"));
		// Reading a chunk and working out its tangents takes too long for a frame, so it happens off the game thread.
		AsyncTask(ENamedThreads::AnyBackgroundThreadNormalTask, [Self, Index, Bytes]()
		{
			const TSharedRef<FGlbFile> File = MakeShared<FGlbFile>();
			FString Why;
			const TSharedPtr<FMeshDescription> Shape = ReadGlb(Bytes, *File, Why) ? ChunkMesh::Describe(*File) : nullptr;
			AsyncTask(ENamedThreads::GameThread, [Self, Index, File, Shape, Why]()
			{
				if (Self.IsValid()) Self->Described(Index, File, Shape, Why);
			});
		});
	});
}

void AChunkStreamer::Described(int32 Index, const TSharedPtr<const FGlbFile>& File, const FShape& Shape, const FString& Why)
{
	if (!Shape.IsValid()) return Failed(Index, Why);
	const TWeakObjectPtr<AChunkStreamer> Self(this);
	Surfaces::Make(this, File.ToSharedRef(), *Pictures, [Self, Index, Shape](const TArray<UMaterialInterface*>& Made)
	{
		if (Self.IsValid()) Self->Stand(Index, *Shape, Made);
	});
}

void AChunkStreamer::Stand(int32 Index, const FMeshDescription& Shape, const TArray<UMaterialInterface*>& Surfaces)
{
	UStaticMeshComponent* Piece = NewObject<UStaticMeshComponent>(this);
	Piece->SetMobility(EComponentMobility::Static);
	Piece->SetStaticMesh(ChunkMesh::Build(this, Shape, Surfaces));
	Piece->SetCollisionProfileName(TEXT("BlockAll"));
	Piece->AttachToComponent(RootComponent, FAttachmentTransformRules::KeepRelativeTransform);
	Piece->RegisterComponent();
	Standing[Index] = Piece;
	States[Index] = EState::Here;
	Coming--;
}

void AChunkStreamer::Drop(int32 Index)
{
	if (Standing[Index]) Standing[Index]->DestroyComponent();
	Standing[Index] = nullptr;
	States[Index] = EState::Away;
}

void AChunkStreamer::Failed(int32 Index, const FString& Why)
{
	UE_LOG(LogKowloon, Warning, TEXT("Chunk %s was left out: %s."), *Chunks.Chunks[Index].Id, *Why);
	States[Index] = EState::Failed;
	Coming--;
}
