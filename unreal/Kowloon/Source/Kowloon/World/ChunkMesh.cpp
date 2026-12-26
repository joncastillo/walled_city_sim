#include "World/ChunkMesh.h"
#include "World/GlbFile.h"
#include "World/WorldUnits.h"
#include "Engine/StaticMesh.h"
#include "PhysicsEngine/BodySetup.h"
#include "StaticMeshAttributes.h"
#include "StaticMeshOperations.h"

FName ChunkMesh::SlotName(int32 Look)
{
	return FName(TEXT("Look"), Look + 1);
}

TSharedPtr<FMeshDescription> ChunkMesh::Describe(const FGlbFile& File)
{
	TSharedPtr<FMeshDescription> Shape = MakeShared<FMeshDescription>();
	FStaticMeshAttributes Lists(*Shape);
	Lists.Register();
	int32 Points = 0, Corners = 0;
	for (const FGlbPart& Part : File.Parts)
	{
		Points += Part.Points.Num();
		Corners += Part.Corners.Num();
	}
	Shape->ReserveNewVertices(Points);
	Shape->ReserveNewVertexInstances(Points);
	Shape->ReserveNewTriangles(Corners / 3);
	Shape->ReserveNewPolygonGroups(File.Parts.Num());
	TVertexAttributesRef<FVector3f> Places = Lists.GetVertexPositions();
	TVertexInstanceAttributesRef<FVector3f> Normals = Lists.GetVertexInstanceNormals();
	TVertexInstanceAttributesRef<FVector2f> Uvs = Lists.GetVertexInstanceUVs();
	TVertexInstanceAttributesRef<FVector4f> Colours = Lists.GetVertexInstanceColors();
	TPolygonGroupAttributesRef<FName> Slots = Lists.GetPolygonGroupMaterialSlotNames();

	TArray<FVertexInstanceID> Made;
	for (const FGlbPart& Part : File.Parts)
	{
		const FPolygonGroupID Group = Shape->CreatePolygonGroup();
		Slots[Group] = SlotName(Part.Look);
		Made.SetNumUninitialized(Part.Points.Num(), EAllowShrinking::No);
		for (int32 i = 0; i < Part.Points.Num(); i++)
		{
			const FVertexID Point = Shape->CreateVertex();
			Places[Point] = KowloonUnits::PointToUnreal(Part.Points[i]);
			const FVertexInstanceID Corner = Made[i] = Shape->CreateVertexInstance(Point);
			Normals[Corner] = KowloonUnits::DirectionToUnreal(Part.Normals[i]);
			Uvs.Set(Corner, 0, Part.Uvs.IsValidIndex(i) ? Part.Uvs[i] : FVector2f::ZeroVector);
			Colours[Corner] = Part.Colours.IsValidIndex(i) ? Part.Colours[i] : FVector4f(1, 1, 1, 1);
		}
		for (int32 i = 0; i + 2 < Part.Corners.Num(); i += 3)
		{
			const uint32 A = Part.Corners[i], B = Part.Corners[i + 1], C = Part.Corners[i + 2];
			const uint32 Most = (uint32)Part.Points.Num();
			// A triangle that names a corner twice has no face, and the mesh tools refuse it.
			if (A >= Most || B >= Most || C >= Most || A == B || B == C || A == C) continue;
			// Mirroring the axes turned every triangle to face the other way; listing it backwards turns it back.
			Shape->CreateTriangle(Group, { Made[A], Made[C], Made[B] });
		}
	}
	FStaticMeshOperations::ComputeTriangleTangentsAndNormals(*Shape);
	FStaticMeshOperations::ComputeTangentsAndNormals(*Shape, EComputeNTBsFlags::Tangents);
	return Shape;
}

UStaticMesh* ChunkMesh::Build(UObject* Owner, const FMeshDescription& Shape, const TArray<UMaterialInterface*>& Surfaces)
{
	UStaticMesh* Mesh = NewObject<UStaticMesh>(Owner, NAME_None, RF_Transient);
	// The walker stands on the same triangles that are drawn, so the processor needs to keep them.
	Mesh->bAllowCPUAccess = true;
	for (int32 Look = 0; Look < Surfaces.Num(); Look++) Mesh->GetStaticMaterials().Add(FStaticMaterial(Surfaces[Look], SlotName(Look)));

	UStaticMesh::FBuildMeshDescriptionsParams How;
	How.bMarkPackageDirty = false;
	How.bCommitMeshDescription = false;
	// The quick way is the only one a shipped game has. It also makes the shape that rays are traced against.
	How.bFastBuild = true;
	How.bAllowCpuAccess = true;
	Mesh->BuildFromMeshDescriptions({ &Shape }, How);

	if (UBodySetup* Body = Mesh->GetBodySetup())
	{
		Body->CollisionTraceFlag = CTF_UseComplexAsSimple;
		Body->InvalidatePhysicsData();
		Body->CreatePhysicsMeshes();
	}
	return Mesh;
}
