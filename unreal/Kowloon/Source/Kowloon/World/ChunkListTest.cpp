#include "World/ChunkList.h"

#if WITH_DEV_AUTOMATION_TESTS
#include "Misc/AutomationTest.h"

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
#endif
