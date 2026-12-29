#include "Sky/StreetExposure.h"
#include "World/ChunkList.h"
#include "Misc/AutomationTest.h"

#if WITH_DEV_AUTOMATION_TESTS
IMPLEMENT_SIMPLE_AUTOMATION_TEST(FKowloonStreetExposureTest, "Kowloon.Sky.StreetExposure",
	EAutomationTestFlags::ClientContext | EAutomationTestFlags::EditorContext | EAutomationTestFlags::EngineFilter)

bool FKowloonStreetExposureTest::RunTest(const FString&)
{
	FStreetExposure Meter;
	TestEqual(TEXT("Old scene without weather areas"), Meter.StopsAt(FVector::ZeroVector), 0.f);

	FChunkRain Lane;
	Lane.At = FVector(-80, -400, 0);
	Lane.East = FVector(160, 0, 0);
	Lane.South = FVector(0, 400, 0);
	Lane.Height = 1000.f;
	FChunkRain Runoff = Lane;
	Runoff.At.X += 300;
	Runoff.bSheltered = true;
	Meter.SetAreas({ Lane, Lane, Runoff });
	TestEqual(TEXT("Street, counted once"), Meter.StopsAt(FVector(0, -100, 130)), -1.f);
	TestEqual(TEXT("Under the bridge"), Meter.StopsAt(FVector(0, 200, 130)), -1.f);
	TestEqual(TEXT("Shop under a drip"), Meter.StopsAt(FVector(300, -100, 130)), 0.f);
	TestEqual(TEXT("Room upstairs"), Meter.StopsAt(FVector(0, -100, 300)), 0.f);
	TestEqual(TEXT("Midway through the door"), Meter.StopsAt(FVector(115, -100, 130)), -.5f);
	Lane.At = FVector(200, 100, 900);
	Lane.East = FVector(0, -500, 0);
	Lane.South = FVector(400, 100, 0);
	Meter.SetAreas({ Lane });
	TestEqual(TEXT("Rotated roof"), Meter.StopsAt(FVector(400, -100, 1000)), -1.f);
	TestEqual(TEXT("Room below the roof"), Meter.StopsAt(FVector(400, -100, 800)), 0.f);
	Lane.South = Lane.East;
	Meter.SetAreas({ Lane });
	TestTrue(TEXT("Ignore collapsed areas"), Meter.IsEmpty());
	return true;
}
#endif
