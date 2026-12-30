#include "World/LoadingWork.h"

#if WITH_DEV_AUTOMATION_TESTS
#include "Misc/AutomationTest.h"

IMPLEMENT_SIMPLE_AUTOMATION_TEST(FKowloonLoadingWorkTest, "Kowloon.Streaming.LoadingWork",
	EAutomationTestFlags::EditorContext | EAutomationTestFlags::ClientContext | EAutomationTestFlags::EngineFilter)

bool FKowloonLoadingWorkTest::RunTest(const FString&)
{
	FLoadingWork Work;
	TArray<int32> Applied;
	for (int32 i = 0; i < 7; ++i)
	{
		Work.Enqueue([&, i]() { Applied.Add(i); });
	}
	Work.Tick(true);
	TestTrue(TEXT("One startup job gets applied per frame"), Applied == TArray<int32>{0});
	Work.Tick(true);
	TestTrue(TEXT("Remaining jobs stay in order"), Applied == TArray<int32>{0, 1});
	Work.Tick(false);
	TestTrue(TEXT("Gameplay processes more pending jobs within its budget"), Applied.Num() >= 3 && Applied.Num() <= 6);
	for (int32 i = 0; i < 7; ++i) Work.Tick(false);
	TestTrue(TEXT("All jobs eventually run once"), Applied == TArray<int32>{0, 1, 2, 3, 4, 5, 6});
	return true;
}
#endif
