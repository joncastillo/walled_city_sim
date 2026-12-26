#pragma once

#include "CoreMinimal.h"
#include "MeshDescription.h"

struct FGlbFile;
class UStaticMesh;
class UMaterialInterface;

// Turns a chunk file into a mesh Unreal can draw, trace rays against and walk on.
namespace ChunkMesh
{
	// The slow half: lays the triangles out in Unreal's units and works out which way pictures run. Safe on any thread.
	TSharedPtr<FMeshDescription> Describe(const FGlbFile& File);

	// The half that needs the game thread. 'Surfaces' holds one material for each look of the file.
	UStaticMesh* Build(UObject* Owner, const FMeshDescription& Shape, const TArray<UMaterialInterface*>& Surfaces);

	// The name of the material slot for a look.
	FName SlotName(int32 Look);
}
