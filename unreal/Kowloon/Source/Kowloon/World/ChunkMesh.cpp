#include "World/ChunkMesh.h"
#include "World/ChunkList.h"
#include "StaticMeshResources.h"
#include "World/GlbFile.h"
#include "World/WorldUnits.h"
#include "Engine/StaticMesh.h"
#include "PhysicsEngine/BodySetup.h"
#include "StaticMeshAttributes.h"

TArray<FLampSpot> ChunkMesh::LampSpots(const FGlbFile& File)
{
	// The glass of all lamps of one look comes as one part, so its points are sorted into cubes of a metre, and each
	// cube that holds glass gets one light in the middle of that glass. A long tube gets one for each metre.
	struct FSum { FVector Total = FVector::ZeroVector; int32 Count = 0; FLinearColor Colour; };
	TMap<FIntVector, FSum> Cubes;
	for (const FGlbPart& Part : File.Parts)
	{
		if (!File.Looks.IsValidIndex(Part.Look) || !File.Looks[Part.Look].bLamp) continue;
		const FLinearColor Glow = File.Looks[Part.Look].Glow;
		const float Brightest = Glow.GetMax();
		for (const FVector3f& Point : Part.Points)
		{
			FSum& Sum = Cubes.FindOrAdd(FIntVector(FMath::FloorToInt(Point.X), FMath::FloorToInt(Point.Y), FMath::FloorToInt(Point.Z)));
			Sum.Total += FVector(KowloonUnits::PointToUnreal(Point));
			Sum.Count++;
			// Glass that glows through a picture has no colour of its own here, so it counts as warm white.
			Sum.Colour = Brightest > 0.f ? Glow * (1.f / Brightest) : FLinearColor(1.f, .86f, .68f);
		}
	}
	TArray<FLampSpot> Spots;
	for (const TPair<FIntVector, FSum>& Cube : Cubes) Spots.Add({ Cube.Value.Total / Cube.Value.Count, Cube.Value.Colour });
	return Spots;
}

TBitArray<> ChunkMesh::TubeGlass(const FGlbFile& File, TConstArrayView<FChunkLamp> Lamps)
{
	TBitArray<> Glass(false, File.Looks.Num());
	TBitArray<> Mixed(false, File.Looks.Num());
	for (const FGlbPart& Part : File.Parts)
	{
		const int32 Slot = Part.Look;
		if (!File.Looks.IsValidIndex(Slot) || !File.Looks[Slot].bLamp || Mixed[Slot] || Part.Points.IsEmpty()) continue;
		// A slot may also include a sign, casing or another light. Never unshadow the whole
		// section unless every part fits a measured tube, allowing 1 mm for rounding.
		Glass[Slot] = Lamps.ContainsByPredicate([&Part](const FChunkLamp& Lamp)
		{
			if (Lamp.TubeRadius <= 0.f) return false;
			for (const FVector3f& Point : Part.Points)
				if (!Lamp.LightsGlass(FVector(KowloonUnits::PointToUnreal(Point)), Lamp.TubeRadius + .1)) return false;
			return true;
		});
		Mixed[Slot] = !Glass[Slot];
	}
	return Glass;
}

FName ChunkMesh::SlotName(int32 Look)
{
	return FName(TEXT("Look"), Look + 1);
}

namespace
{
	// The way each picture runs across the surface at every point, which a normal picture needs to lean the right way.
	// Each triangle adds the direction its texture coordinates grow in; a point takes the sum of its triangles.
	// The engine's own tool for this stopped on some chunks (2026-12-26), so it is done here.
	void Tangents(const FGlbPart& Part, TVertexInstanceAttributesRef<FVector3f> Along, TVertexInstanceAttributesRef<float> Side,
		const TArray<FVertexInstanceID>& Made)
	{
		const int32 Count = Part.Points.Num();
		TArray<FVector3f> Across, Down;
		Across.SetNumZeroed(Count);
		Down.SetNumZeroed(Count);
		for (int32 i = 0; Part.Uvs.Num() == Count && i + 2 < Part.Corners.Num(); i += 3)
		{
			const uint32 A = Part.Corners[i], B = Part.Corners[i + 1], C = Part.Corners[i + 2];
			if (A >= (uint32)Count || B >= (uint32)Count || C >= (uint32)Count) continue;
			const FVector3f Edge1 = KowloonUnits::DirectionToUnreal(Part.Points[B] - Part.Points[A]);
			const FVector3f Edge2 = KowloonUnits::DirectionToUnreal(Part.Points[C] - Part.Points[A]);
			const FVector2f Uv1 = Part.Uvs[B] - Part.Uvs[A], Uv2 = Part.Uvs[C] - Part.Uvs[A];
			const float Area = Uv1.X * Uv2.Y - Uv2.X * Uv1.Y;
			if (FMath::IsNearlyZero(Area, 1e-12f)) continue;
			const FVector3f U = (Edge1 * Uv2.Y - Edge2 * Uv1.Y) / Area, V = (Edge2 * Uv1.X - Edge1 * Uv2.X) / Area;
			for (const uint32 Corner : { A, B, C })
			{
				Across[Corner] += U;
				Down[Corner] += V;
			}
		}
		for (int32 i = 0; i < Count; i++)
		{
			const FVector3f Normal = KowloonUnits::DirectionToUnreal(Part.Normals[i]);
			FVector3f Tangent = (Across[i] - Normal * FVector3f::DotProduct(Normal, Across[i])).GetSafeNormal();
			// A point with no texture coordinates still needs some direction that lies in its surface.
			const FVector3f Other = FMath::Abs(Normal.Z) < .9f ? FVector3f::UpVector : FVector3f::ForwardVector;
			if (Tangent.IsNearlyZero()) Tangent = FVector3f::CrossProduct(Normal, Other).GetSafeNormal();
			Along[Made[i]] = Tangent;
			Side[Made[i]] = FVector3f::DotProduct(FVector3f::CrossProduct(Normal, Tangent), Down[i]) < 0.f ? -1.f : 1.f;
		}
	}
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
	const bool bBakedUvs = File.Parts.ContainsByPredicate([](const FGlbPart& Part) { return !Part.BakedUvs.IsEmpty(); });
	if (bBakedUvs) Uvs.SetNumChannels(2);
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
			if (bBakedUvs) Uvs.Set(Corner, 1, Part.BakedUvs.IsValidIndex(i) ? Part.BakedUvs[i] : FVector2f::ZeroVector);
			Colours[Corner] = Part.Colours.IsValidIndex(i) ? Part.Colours[i] : FVector4f(1, 1, 1, 1);
		}
		Tangents(Part, Lists.GetVertexInstanceTangents(), Lists.GetVertexInstanceBinormalSigns(), Made);
		for (int32 i = 0; i + 2 < Part.Corners.Num(); i += 3)
		{
			const uint32 A = Part.Corners[i], B = Part.Corners[i + 1], C = Part.Corners[i + 2];
			const uint32 Most = (uint32)Part.Points.Num();
			// A triangle that names a corner twice has no face, and the mesh tools refuse it.
			if (A >= Most || B >= Most || C >= Most || A == B || B == C || A == C) continue;
			// glTF fronts run anticlockwise and Unreal's clockwise. Swapping two axes mirrors the shape, which turns one
			// into the other, so the corners keep their order. Listed backwards, every surface showed its back (2026-12-26).
			Shape->CreateTriangle(Group, { Made[A], Made[B], Made[C] });
		}
	}
	return Shape;
}

UStaticMesh* ChunkMesh::Build(UObject* Owner, const FMeshDescription& Shape, const FGlbFile& File, TConstArrayView<FChunkLamp> Lamps, const TArray<UMaterialInterface*>& Surfaces)
{
	UStaticMesh* Mesh = NewObject<UStaticMesh>(Owner, NAME_None, RF_Transient);
	// The walker stands on the same triangles that are drawn, so the processor needs to keep them.
	Mesh->bAllowCPUAccess = true;
	for (int32 Look = 0; Look < Surfaces.Num(); Look++)
	{
		// Keep the exported slot names. The fast runtime build has no editor
		// pass to fill this in, so use the same default as UStaticMesh::AddMaterial.
		FStaticMaterial& Slot = Mesh->GetStaticMaterials().Emplace_GetRef(Surfaces[Look], SlotName(Look));
		Slot.UVChannelData = FMeshUVChannelInfo(1.f);
	}

	UStaticMesh::FBuildMeshDescriptionsParams How;
	How.bMarkPackageDirty = false;
	How.bCommitMeshDescription = false;
	// The quick way is the only one a shipped game has. It also makes the shape that rays are traced against.
	How.bFastBuild = true;
	How.bAllowCpuAccess = true;
	Mesh->BuildFromMeshDescriptions({ &Shape }, How);
	FStaticMeshLODResources& Lod = Mesh->GetRenderData()->LODResources[0];
	const TBitArray<> Glass = TubeGlass(File, Lamps);
	for (int32 Index = 0; Index < Lod.Sections.Num(); ++Index)
	{
		FStaticMeshSection& Section = Lod.Sections[Index];
		if (!File.Looks.IsValidIndex(Section.MaterialIndex)) continue;
		const bool bNoCollision = File.Looks[Section.MaterialIndex].bNoCollision;
		const bool bGlass = Glass[Section.MaterialIndex];
		if (!bNoCollision && !bGlass) continue;
		if (bNoCollision) Section.bEnableCollision = false;
		if (bGlass) Section.bCastShadow = false;
#if WITH_EDITORONLY_DATA
		// The editor cooks collision from its section info map. Shipped builds use the render section.
		FMeshSectionInfo Info = Mesh->GetSectionInfoMap().Get(0, Index);
		if (bNoCollision) Info.bEnableCollision = false;
		if (bGlass) Info.bCastShadow = false;
		Mesh->GetSectionInfoMap().Set(0, Index, Info);
#endif
	}

	if (UBodySetup* Body = Mesh->GetBodySetup())
	{
		Body->CollisionTraceFlag = CTF_UseComplexAsSimple;
		Body->InvalidatePhysicsData();
		Body->CreatePhysicsMeshes();
	}
	return Mesh;
}
