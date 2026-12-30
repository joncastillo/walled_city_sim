#pragma once

#include "CoreMinimal.h"
#include "MeshDescription.h"

struct FGlbFile;
struct FChunkLamp;
class UStaticMesh;
class UMaterialInterface;

// Turns a chunk file into a mesh Unreal can draw, trace rays against and walk on.
// Where a bulb, tube or sign glows, for a light to stand there.
struct FLampSpot
{
	FVector At = FVector::ZeroVector;
	FLinearColor Colour = FLinearColor::White;
};

namespace ChunkMesh
{
	// One spot for each metre of lamp glass in the file, in Unreal's units. Safe on any thread.
	TArray<FLampSpot> LampSpots(const FGlbFile& File);

	// Only a complete luminous sleeve may let its own light out. Keep the shadows of the fitting.
	TBitArray<> TubeGlass(const FGlbFile& File, TConstArrayView<FChunkLamp> Lamps);

	// The slow half: lays the triangles out in Unreal's units and works out which way pictures run. Safe on any thread.
	TSharedPtr<FMeshDescription> Describe(const FGlbFile& File);

	// The half that needs the game thread. 'Surfaces' holds one material for each look of the file.
	UStaticMesh* Build(UObject* Owner, const FMeshDescription& Shape, const FGlbFile& File, TConstArrayView<FChunkLamp> Lamps, const TArray<UMaterialInterface*>& Surfaces);

	// The name of the material slot for a look.
	FName SlotName(int32 Look);
}
