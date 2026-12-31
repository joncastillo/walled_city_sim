#include "World/ChunkStreamer.h"
#include "World/ChunkMesh.h"
#include "World/Download.h"
#include "World/GlbFile.h"
#include "World/PictureStore.h"
#include "World/Surfaces.h"
#include "World/WorldUnits.h"
#include "Kowloon.h"
#include "Async/Async.h"
#include "Components/PointLightComponent.h"
#include "Components/StaticMeshComponent.h"
#include "Engine/Engine.h"
#include "Engine/StaticMesh.h"
#include "Engine/World.h"
#include "GameFramework/PlayerController.h"
#include "Misc/CommandLine.h"
#include "Misc/ConfigCacheIni.h"
#include "PipelineStateCache.h"
#include "ShaderCompiler.h"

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
	// The covered lanes had their lamps on all day, so lamps are lit by day too. -LampsOff shows the place without.
	bNight = !FParse::Param(FCommandLine::Get(), TEXT("LampsOff"));
	FParse::Value(FCommandLine::Get(), TEXT("LampLight="), LampLight);
	// -Within=METRES loads less of the world, for a quick look at one room.
	float Metres = 0.f;
	if (FParse::Value(FCommandLine::Get(), TEXT("Within="), Metres) && Metres > 0.f)
	{
		LoadWithin = Metres * 100.f;
		DropBeyond = LoadWithin * 1.25f;
		StartWithin = FMath::Min(StartWithin, LoadWithin);
	}
	if (FParse::Param(FCommandLine::Get(), TEXT("Preload"))) StartWithin = LoadWithin;
	Pictures = NewObject<UPictureStore>(this);
	Pictures->Server = Server;
	StartupDownload = MakeShared<FStartupDownload>();
	Pictures->StartupDownload = StartupDownload;

	const TWeakObjectPtr<AChunkStreamer> Self(this);
	FetchFile(Server + TEXT("manifest.json"), [Self](bool bOk, const TArray<uint8>& Bytes)
	{
		if (!Self.IsValid()) return;
		const FUTF8ToTCHAR Text((const ANSICHAR*)Bytes.GetData(), Bytes.Num());
		if (!bOk || !ReadChunkList(FString(Text.Length(), Text.Get()), Self->Chunks))
		{
			UE_LOG(LogKowloon, Error, TEXT("No chunk list at %smanifest.json. Is the chunk server running?"), *Self->Server);
			// Without the list there is only an empty sky, so the player is told why.
			Self->StartupError = TEXT("Could not load the map from ") + Self->Server;
			if (GEngine) GEngine->AddOnScreenDebugMessage(-1, 3600.f, FColor::Yellow, Self->StartupError);
			return;
		}
		Self->Pictures->AssetRevision = Self->Chunks.AssetRevision;
		Self->Pictures->bImmutableAssetNames = Self->Chunks.bImmutableAssetNames;
		// -At=X,Y,Z,YAW,PITCH starts her elsewhere, in the web game's metres and radians, so that both can show one view.
		FString Place;
		TArray<FString> Numbers;
		if (FParse::Value(FCommandLine::Get(), TEXT("At="), Place, false) && Place.ParseIntoArray(Numbers, TEXT(",")) >= 4)
		{
			Self->Chunks.Start = KowloonUnits::ToUnreal(FCString::Atod(*Numbers[0]), FCString::Atod(*Numbers[1]), FCString::Atod(*Numbers[2]));
			Self->Chunks.StartYaw = -90.f - FMath::RadiansToDegrees(FCString::Atof(*Numbers[3]));
			// The web game counts looking up as negative.
			if (Numbers.Num() > 4) Self->Chunks.StartPitch = -FMath::RadiansToDegrees(FCString::Atof(*Numbers[4]));
		}
		Self->States.Init(EState::Away, Self->Chunks.Chunks.Num());
		Self->Standing.SetNum(Self->Chunks.Chunks.Num());
		Self->bListRead = true;
		Self->PlanStartupDownload();
		UE_LOG(LogKowloon, Log, TEXT("%d chunks and %d lamps listed by %s"), Self->Chunks.Chunks.Num(), Self->Chunks.Lamps.Num(), *Self->Server);
		Self->OnListRead.Broadcast(Self->Chunks);
	});
}

void AChunkStreamer::PlanStartupDownload()
{
	TMap<FString, int64> Files;
	const bool bWebBakes = Surfaces::UsesWebBakes();
	bool bComplete = true;
	for (const FChunkEntry& Chunk : Chunks.Chunks)
	{
		if (Chunk.Box.ComputeSquaredDistanceToPoint(Chunks.Start) >= FMath::Square(StartWithin)) continue;
		++StartupTotal;
		bComplete &= Chunk.bHasPictureList && Chunk.Bytes > 0;
		Files.Add(Chunk.File, Chunk.Bytes);
		for (const FString& Picture : Chunk.Pictures) Files.Add(Picture, Chunks.PictureBytes.FindRef(Picture));
		if (bWebBakes)
		{
			for (const FString& Picture : Chunk.Lightmaps) Files.Add(Picture, Chunks.PictureBytes.FindRef(Picture));
		}
	}
	if (!bComplete || Files.IsEmpty())
	{
		bStartupPlanned = true;
		return;
	}

	const TWeakObjectPtr<AChunkStreamer> Self(this);
	AsyncTask(ENamedThreads::AnyBackgroundThreadNormalTask,
		[Self, Server = Server, Revision = Chunks.AssetRevision, bImmutable = Chunks.bImmutableAssetNames, Files = MoveTemp(Files)]()
	{
		uint64 Network = 0;
		bool bKnown = true;
		for (const auto& File : Files)
		{
			if (File.Value <= 0)
			{
				bKnown = false;
				break;
			}
			if (CachedAssetSize(Server + File.Key, Revision, bImmutable) != File.Value) Network += File.Value;
		}
		AsyncTask(ENamedThreads::GameThread, [Self, bKnown, Network]()
		{
			if (!Self.IsValid()) return;
			if (bKnown) Self->StartupNetworkBytes = Network;
			Self->bStartupPlanned = true;
		});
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

const FChunkObject* AChunkStreamer::ObjectAt(const FHitResult& Hit) const
{
	if (!Hit.GetComponent() || Hit.FaceIndex < 0) return nullptr;
	const int32 Index = Standing.IndexOfByPredicate([&Hit](const auto& Part) { return Part.Get() == Hit.GetComponent(); });
	if (!Chunks.Chunks.IsValidIndex(Index)) return nullptr;
	const int32 Subject = Chunks.Chunks[Index].SubjectAt(Hit.FaceIndex);
	return Chunks.Objects.IsValidIndex(Subject) && !Chunks.Objects[Subject].Id.IsEmpty() ? &Chunks.Objects[Subject] : nullptr;
}

bool AChunkStreamer::CanWalkToward(const FVector& From, const FVector& To, const FVector& Extent) const
{
	if (!bStartReady) return false;
	bool bInScene = false;
	for (int32 Index = 0; Index < States.Num(); ++Index)
	{
		const FChunkEntry& Chunk = Chunks.Chunks[Index];
		if (States[Index] == EState::Here || States[Index] == EState::Dressing)
		{
			bInScene |= Chunk.Box.ExpandBy(Extent).IsInsideOrOn(To);
			continue;
		}
		if (Chunk.BlocksEntry(From, To, Extent)) return false;
	}
	return bInScene;
}

bool AChunkStreamer::CanShowCastAt(const FVector& Eye, const FVector& Feet) const
{
	const FVector Middle = Feet + FVector(0, 0, 85);
	if (!bStartReady || FVector::DistSquared(Eye, Middle) >= FMath::Square(LoadWithin)) return false;

	// Wait for any possible occluder between the eye and the cast point, even inside the draw distance.
	const FVector Direction = Middle - Eye;
	const FBox Support = FBox::BuildAABB(Feet, FVector(75, 75, 65));
	for (int32 Index = 0; Index < States.Num(); ++Index)
	{
		if (States[Index] == EState::Here) continue;
		const FBox& Bounds = Chunks.Chunks[Index].Box;
		if (Bounds.Intersect(Support)) return false;
		if (FMath::LineBoxIntersection(Bounds.ExpandBy(FVector(35, 35, 85)), Eye, Middle, Direction)) return false;
	}
	return true;
}

FText AChunkStreamer::StartupStatus() const
{
	if (!StartupError.IsEmpty()) return FText::FromString(StartupError);
	if (!bListRead) return NSLOCTEXT("Kowloon", "ReadingMap", "Reading the map...");
	if (!bStartupPlanned) return NSLOCTEXT("Kowloon", "CheckingStartupCache", "Checking which files are already on this device...");
	const auto Meter = StartupDownload->Summary();
	const int32 Pipelines = PipelineStateCache::GetNumActivePipelinePrecompileTasks();
	if (GShaderCompilingManager && GShaderCompilingManager->IsCompiling())
		return NSLOCTEXT("Kowloon", "CompilingShaders", "Compiling shaders");
	if (Meter.Active) return NSLOCTEXT("Kowloon", "DownloadingStreets", "Downloading nearby geometry and textures");
	if (Pipelines > 0) return NSLOCTEXT("Kowloon", "PreparingPipelines", "Preparing graphics pipelines on this GPU");
	return NSLOCTEXT("Kowloon", "BuildingStreets", "Preparing geometry, collision and textures");
}

FText AChunkStreamer::StartupDetails() const
{
	if (!StartupDownload) return FText::GetEmpty();
	const auto Meter = StartupDownload->Summary();
	constexpr double MB = 1000000.0;
	if (!bStartupPlanned) return FText::GetEmpty();
	FString Line = StartupNetworkBytes.IsSet() && Meter.Received <= StartupNetworkBytes.GetValue()
		? FString::Printf(TEXT("%.1f / %.1f MB downloaded for the starting area"), Meter.Received / MB, StartupNetworkBytes.GetValue() / MB)
		: FString::Printf(TEXT("%.1f MB downloaded | total unavailable"), Meter.Received / MB);
	Line += FString::Printf(TEXT("\n%.1f MB from disk cache | %d / %d nearby chunks settled"),
		Meter.Cached / MB, StartupSettled, StartupTotal);
	const int32 Pipelines = PipelineStateCache::GetNumActivePipelinePrecompileTasks();
	if (Pipelines > 0) Line += FString::Printf(TEXT("\nPreparing GPU pipelines (%d active)"), Pipelines);
	if (Meter.Failed) Line += FString::Printf(TEXT("\n%d downloads did not complete"), Meter.Failed);
	return FText::FromString(Line);
}

TOptional<float> AChunkStreamer::StartupFraction() const
{
	if (!StartupDownload || !StartupError.IsEmpty()) return {};
	if (!bStartupPlanned || !StartupTotal) return {};
	const auto Meter = StartupDownload->Summary();
	if (StartupNetworkBytes.IsSet() && StartupNetworkBytes.GetValue() > Meter.Received)
		return float(double(Meter.Received) / double(StartupNetworkBytes.GetValue()));
	return float(StartupSettled) / StartupTotal;
}

void AChunkStreamer::Tick(float Seconds)
{
	Super::Tick(Seconds);
	if (!bStartupPlanned) return;
	Pictures->Work.Tick(!bStartReady);
	const FVector From = Viewer();
	int32 Nearest = INDEX_NONE;
	// Finish the spawn area before spending HTTP slots on chunks that can arrive during play.
	double NearestAway = bStartReady ? LoadWithin : StartWithin;
	if (!bStartReady) StartupSettled = StartupTotal = 0;
	for (int32 i = 0; i < States.Num(); i++)
	{
		const double Away = FMath::Sqrt(Chunks.Chunks[i].Box.ComputeSquaredDistanceToPoint(From));
		if (States[i] == EState::Here && Away > DropBeyond) Drop(i);
		if (States[i] == EState::Away && Away < NearestAway)
		{
			Nearest = i;
			NearestAway = Away;
		}
		if (!bStartReady && Away < StartWithin)
		{
			++StartupTotal;
			if (States[i] == EState::Here || States[i] == EState::Failed) ++StartupSettled;
		}
	}
	bBusy = Nearest != INDEX_NONE || Coming > 0;
	// One new chunk a frame, the nearest first.
	if (Nearest != INDEX_NONE && Coming < AtOnce) Bring(Nearest);
	if (!bStartReady && StartupSettled == StartupTotal)
	{
		bStartReady = true;
		Pictures->StartupDownload.Reset();
		OnStartReady.Broadcast();
	}
}

void AChunkStreamer::Bring(int32 Index)
{
	States[Index] = EState::Coming;
	Coming++;
	const TWeakObjectPtr<AChunkStreamer> Self(this);
	FetchAsset(Server + Chunks.Chunks[Index].File, Chunks.AssetRevision, Chunks.bImmutableAssetNames, [Self, Index](bool bOk, const TArray<uint8>& Bytes)
	{
		if (!Self.IsValid()) return;
		if (!bOk) return Self->Failed(Index, TEXT("it did not arrive"));
		// Reading a chunk and working out its tangents takes too long for a frame, so it happens off the game thread.
		const bool bLamps = Self->bNight;
		AsyncTask(ENamedThreads::AnyBackgroundThreadNormalTask, [Self, Index, Bytes, bLamps]()
		{
			const TSharedRef<FGlbFile> File = MakeShared<FGlbFile>();
			FString Why;
			const TSharedPtr<FMeshDescription> Shape = ReadGlb(Bytes, *File, Why) ? ChunkMesh::Describe(*File) : nullptr;
			FSpots Lamps;
			if (Shape.IsValid() && bLamps) Lamps = ChunkMesh::LampSpots(*File);
			AsyncTask(ENamedThreads::GameThread, [Self, Index, File, Shape, Lamps, Why]()
			{
				if (!Self.IsValid()) return;
				Self->Pictures->Work.Enqueue([Self, Index, File, Shape, Lamps, Why]()
				{
					if (Self.IsValid()) Self->Described(Index, File, Shape, Lamps, Why);
				});
			});
		});
	}, bStartReady ? nullptr : StartupDownload);
}

void AChunkStreamer::Described(int32 Index, const TSharedPtr<const FGlbFile>& File, const FShape& Shape, const FSpots& Lamps, const FString& Why)
{
	if (!Shape.IsValid()) return Failed(Index, Why);
	const TWeakObjectPtr<AChunkStreamer> Self(this);
	Surfaces::Make(this, File.ToSharedRef(), *Pictures,
		[this, Index, &Shape, &Lamps, &File](const TArray<UMaterialInterface*>& Made)
		{
			Stand(Index, *Shape, Lamps, *File, Made);
		},
		[Self, Index]()
		{
			if (!Self.IsValid()) return;
			Self->States[Index] = EState::Here;
			Self->Coming--;
		});
}

void AChunkStreamer::Stand(int32 Index, const FMeshDescription& Shape, const FSpots& Lamps, const FGlbFile& File, const TArray<UMaterialInterface*>& Surfaces)
{
	UStaticMeshComponent* Piece = NewObject<UStaticMeshComponent>(this);
	Piece->SetMobility(EComponentMobility::Static);
	const TConstArrayView<FChunkLamp> Sources = bNight ? MakeConstArrayView(Chunks.Lamps) : TConstArrayView<FChunkLamp>();
	Piece->SetStaticMesh(ChunkMesh::Build(this, Shape, File, Sources, Surfaces));
	Piece->SetCollisionProfileName(TEXT("BlockAll"));
	Piece->AttachToComponent(RootComponent, FAttachmentTransformRules::KeepRelativeTransform);
	Piece->RegisterComponent();
	// The lights hang on the chunk, so they go when it goes.
	for (const FLampSpot& Spot : Lamps)
	{
		// An authored light already supplies the spill from this fitting.
		if (Chunks.Lamps.ContainsByPredicate([&Spot](const FChunkLamp& Lamp)
		{
			return Lamp.LightsGlass(Spot.At);
		})) continue;
		UPointLightComponent* Lamp = NewObject<UPointLightComponent>(this);
		Lamp->SetMobility(EComponentMobility::Movable);
		Lamp->SetIntensityUnits(ELightUnits::Candelas);
		Lamp->SetIntensity(LampLight);
		Lamp->SetLightColor(Spot.Colour);
		Lamp->SetAttenuationRadius(LampReach);
		Lamp->SetSourceRadius(4.f);
		Lamp->SetCastShadows(true);
		Lamp->AttachToComponent(Piece, FAttachmentTransformRules::KeepRelativeTransform);
		Lamp->RegisterComponent();
		Lamp->SetWorldLocation(Spot.At);
	}
	Standing[Index] = Piece;
	// Her feet can use the geometry while the material instances acquire their textures.
	States[Index] = EState::Dressing;
}

void AChunkStreamer::Drop(int32 Index)
{
	if (Standing[Index])
	{
		TArray<USceneComponent*> Hung;
		Standing[Index]->GetChildrenComponents(false, Hung);
		for (USceneComponent* One : Hung) One->DestroyComponent();
		Standing[Index]->DestroyComponent();
	}
	Standing[Index] = nullptr;
	States[Index] = EState::Away;
}

void AChunkStreamer::Failed(int32 Index, const FString& Why)
{
	UE_LOG(LogKowloon, Warning, TEXT("Chunk %s was left out: %s."), *Chunks.Chunks[Index].Id, *Why);
	States[Index] = EState::Failed;
	Coming--;
}
