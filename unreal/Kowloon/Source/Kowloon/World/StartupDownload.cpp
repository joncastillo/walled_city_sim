#include "World/StartupDownload.h"

int32 FStartupDownload::Begin()
{
	const int32 Id = Next++;
	Transfers.Add(Id);
	return Id;
}

void FStartupDownload::Received(int32 Id, uint64 Bytes)
{
	if (FTransfer* Transfer = Transfers.Find(Id)) Transfer->Received = FMath::Max(Transfer->Received, Bytes);
}

void FStartupDownload::Expect(int32 Id, uint64 Bytes)
{
	if (FTransfer* Transfer = Transfers.Find(Id)) Transfer->Expected = Bytes;
}

void FStartupDownload::Finish(int32 Id, bool bOk, uint64 Bytes)
{
	FTransfer Transfer;
	if (!Transfers.RemoveAndCopyValue(Id, Transfer)) return;
	const uint64 Actual = FMath::Max(Transfer.Received, Bytes);
	Done.Received += Actual;
	Done.Expected += bOk ? Actual : FMath::Max(Transfer.Expected, Actual);
	if (!bOk) ++Done.Failed;
}

FStartupDownload::FSummary FStartupDownload::Summary() const
{
	FSummary Result = Done;
	Result.Active = Transfers.Num();
	for (const auto& Entry : Transfers)
	{
		const FTransfer& Transfer = Entry.Value;
		Result.Received += Transfer.Received;
		Result.Expected += FMath::Max(Transfer.Expected, Transfer.Received);
		if (!Transfer.Expected) ++Result.Unknown;
	}
	return Result;
}

#if WITH_DEV_AUTOMATION_TESTS
#include "Misc/AutomationTest.h"
IMPLEMENT_SIMPLE_AUTOMATION_TEST(FStartupDownloadTest, "Kowloon.Streaming.DownloadMeter",
	EAutomationTestFlags::ClientContext | EAutomationTestFlags::EditorContext | EAutomationTestFlags::EngineFilter)
bool FStartupDownloadTest::RunTest(const FString&)
{
	FStartupDownload Meter;
	const int32 First = Meter.Begin(), Second = Meter.Begin();
	Meter.Expect(First, 900);
	Meter.Received(First, 300);
	Meter.CacheHit(500);
	const auto Partial = Meter.Summary();
	TestEqual(TEXT("One remote size is unknown"), Partial.Unknown, 1);
	TestEqual(TEXT("Cached bytes do not count as network bytes"), Partial.Received, uint64(300));
	Meter.Finish(First, true, 900);
	Meter.Expect(Second, 200);
	Meter.Received(Second, 100);
	Meter.Finish(Second, false, 0);
	const auto Final = Meter.Summary();
	TestEqual(TEXT("Received includes partial transfers"), Final.Received, uint64(1000));
	TestEqual(TEXT("Failed downloads keep their known size"), Final.Expected, uint64(1100));
	TestEqual(TEXT("Failures are displayed separately"), Final.Failed, 1);
	TestEqual(TEXT("Cache is displayed separately"), Final.Cached, uint64(500));
	return true;
}
#endif
