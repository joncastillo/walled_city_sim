#include "World/ChunkList.h"

#if WITH_DEV_AUTOMATION_TESTS
#include "Misc/AutomationTest.h"
#include "World/ChunkMesh.h"
#include "World/GlbFile.h"

IMPLEMENT_SIMPLE_AUTOMATION_TEST(FKowloonObjectTest, "Kowloon.Streaming.ObjectInspection",
	EAutomationTestFlags::ClientContext | EAutomationTestFlags::EngineFilter)

bool FKowloonObjectTest::RunTest(const FString&)
{
	const FString Chunk = TEXT(R"({"id":"test","file":"test.glb","box":[[0,0,0],[1,1,1]],"triangles":8)");
	const FString Subjects = TEXT(R"({"objects":[{"id":"grate","title":"Grate","caption":"An iron grate."},{"id":"sign"}],"chunks":[)");
	FChunkList World;
	if (!TestTrue(TEXT("Read object index"), ReadChunkList(Subjects + Chunk + TEXT(R"(,"inspect":[0,1,0,1,4,1,6,8,0]}]})"), World)))
		return false;
	if (!TestEqual(TEXT("Objects"), World.Objects.Num(), 2) || !TestEqual(TEXT("Chunks"), World.Chunks.Num(), 1)) return false;
	TestEqual(TEXT("Bundled caption"), World.Objects[0].Caption, FString(TEXT("An iron grate.")));
	const FChunkEntry& Part = World.Chunks[0];
	TestEqual(TEXT("Missing face"), Part.SubjectAt(INDEX_NONE), INDEX_NONE);
	TestEqual(TEXT("First face"), Part.SubjectAt(0), 0);
	TestEqual(TEXT("Next subject"), Part.SubjectAt(1), 1);
	TestEqual(TEXT("Unlabelled gap"), Part.SubjectAt(4), INDEX_NONE);
	TestEqual(TEXT("Last face"), Part.SubjectAt(7), 0);
	TestEqual(TEXT("Past the end"), Part.SubjectAt(8), INDEX_NONE);

	for (const TCHAR* Invalid : { TEXT("0,1"), TEXT("0,1,2"), TEXT("0,9,0"), TEXT("0,3,1,2,5,0"), TEXT("-1,1,0") })
	{
		FChunkList Bad;
		const FString Data = Subjects + Chunk + TEXT(R"(,"inspect":[)") + Invalid + TEXT("]}]}");
		TestTrue(TEXT("Bad labels leave geometry usable"), ReadChunkList(Data, Bad) && Bad.Chunks.Num() == 1
			&& Bad.Chunks[0].Inspect.IsEmpty());
	}
	FChunkList Old;
	TestTrue(TEXT("Legacy chunk"), ReadChunkList(TEXT(R"({"chunks":[)") + Chunk + TEXT("}]}"), Old)
		&& Old.Chunks.Num() == 1 && Old.Chunks[0].SubjectAt(0) == INDEX_NONE);
	return true;
}
IMPLEMENT_SIMPLE_AUTOMATION_TEST(FKowloonBoundaryTest, "Kowloon.Streaming.WalkBoundary",
	EAutomationTestFlags::ClientContext | EAutomationTestFlags::EditorContext | EAutomationTestFlags::EngineFilter)

bool FKowloonBoundaryTest::RunTest(const FString&)
{
	FChunkEntry Chunk;
	Chunk.Box = FBox(FVector(100, -50, -20), FVector(200, 50, 200));
	const FVector Capsule(22, 22, 110);
	TestTrue(TEXT("Forward movement stops before the capsule enters missing collision"),
		Chunk.BlocksEntry(FVector(60, 0, 75), FVector(88, 0, 75), Capsule));
	TestTrue(TEXT("A side approach is also blocked"),
		Chunk.BlocksEntry(FVector(150, 95, 75), FVector(150, 68, 75), Capsule));
	TestTrue(TEXT("A large step cannot skip over a missing chunk"),
		Chunk.BlocksEntry(FVector(40, 0, 75), FVector(240, 0, 75), Capsule));
	TestFalse(TEXT("A parallel route outside the chunk remains open"),
		Chunk.BlocksEntry(FVector(60, 95, 75), FVector(240, 95, 75), Capsule));
	TestFalse(TEXT("The player can retreat out of missing collision bounds"),
		Chunk.BlocksEntry(FVector(90, 0, 75), FVector(60, 0, 75), Capsule));
	return true;
}
IMPLEMENT_SIMPLE_AUTOMATION_TEST(FKowloonSpotTest, "Kowloon.Streaming.DirectionalLamps",
	EAutomationTestFlags::ClientContext | EAutomationTestFlags::EditorContext | EAutomationTestFlags::EngineFilter)
bool FKowloonSpotTest::RunTest(const FString&)
{
	const FString Json = TEXT(R"({"chunks":[{"id":"a","file":"a.glb","box":[[0,0,0],[1,1,1]],"triangles":2}],"lamps":[)")
		+ FString(TEXT(R"({"at":[0,0,0],"color":[1,1,1],"strength":10,"reach":15,"fill":false,"toward":[0,0,1],"angle":0.5},)") )
		+ FString(TEXT(R"({"at":[0,0,0],"color":[1,1,1],"strength":10,"reach":2,"fill":false}]})"));
	FChunkList World;
	if (!TestTrue(TEXT("Read both lights"), ReadChunkList(Json, World) && World.Lamps.Num() == 2)) return false;
	TestEqual(TEXT("Aim follows the exported direction"), World.Lamps[0].Direction, FVector(0, 1, 0));
	TestTrue(TEXT("Read the spotlight cone"), FMath::IsNearlyEqual(World.Lamps[0].ConeDegrees, 28.64789f));
	TestEqual(TEXT("Point lamps keep the old behavior"), World.Lamps[1].ConeDegrees, 0.f);
	return true;
}

IMPLEMENT_SIMPLE_AUTOMATION_TEST(FKowloonTubeTest, "Kowloon.Streaming.FluorescentTubes",
	EAutomationTestFlags::ClientContext | EAutomationTestFlags::EditorContext | EAutomationTestFlags::EngineFilter)
bool FKowloonTubeTest::RunTest(const FString&)
{
	const FString Json = TEXT(R"({"chunks":[],"lamps":[)")
		+ FString(TEXT(R"({"at":[1,2,3],"color":[1,1,1],"strength":3.2,"reach":3.6,"fill":false,"tube":[0,0,2.2],"tubeRadius":0.0185},)"))
		+ FString(TEXT(R"({"at":[1,2,3],"color":[1,1,1],"strength":1,"reach":3.6,"fill":false}]})"));
	FChunkList World;
	if (!TestTrue(TEXT("Read a tube and a legacy bulb"), ReadChunkList(Json, World) && World.Lamps.Num() == 2)) return false;
	FChunkLamp& Tube = World.Lamps[0];
	TestTrue(TEXT("Tube axis and length in centimetres"), Tube.Tube.Equals(FVector(0, 220, 0)));
	TestTrue(TEXT("Glass radius in centimetres"), FMath::IsNearlyEqual(Tube.TubeRadius, 1.85f));
	TestTrue(TEXT("Glass at both ends belongs to the one fixture"),
		Tube.LightsGlass(FVector(100, 190, 200)) && Tube.LightsGlass(FVector(100, 410, 200)));
	TestFalse(TEXT("Keep an adjacent fitting"), Tube.LightsGlass(FVector(165, 300, 200)));
	TestFalse(TEXT("Stop at the end of the tube"), Tube.LightsGlass(FVector(100, 470, 200)));
	TestFalse(TEXT("A legacy bulb covers only its centre"), World.Lamps[1].LightsGlass(FVector(100, 410, 200)));
	FGlbFile File;
	File.Looks.AddDefaulted_GetRef().bLamp = true;
	File.Looks.AddDefaulted();
	FGlbPart Glass;
	Glass.Points = { FVector3f(1, 2.0185f, 1.9f), FVector3f(1, 1.9815f, 4.1f) };
	File.Parts.Add(Glass);
	Glass.Look = 1;
	File.Parts.Add(Glass);
	const TBitArray<> Mask = ChunkMesh::TubeGlass(File, World.Lamps);
	TestTrue(TEXT("Only the emitting glass passes light"), Mask[0] && !Mask[1]);
	TestFalse(TEXT("Unlit glass still casts a shadow"), !!ChunkMesh::TubeGlass(File, {})[0]);
	Glass.Look = 0;
	Glass.Points[0].X = 1.1f;
	File.Parts.Add(Glass);
	TestFalse(TEXT("A mixed slot retains its shadow"), !!ChunkMesh::TubeGlass(File, World.Lamps)[0]);
	Tube.bFill = true;
	TestFalse(TEXT("A parked lamp cannot mask a real fixture"), Tube.LightsGlass(Tube.At));
	return true;
}
#endif
