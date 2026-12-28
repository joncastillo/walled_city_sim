#include "Play/CityText.h"

#if WITH_DEV_AUTOMATION_TESTS
#include "Misc/AutomationTest.h"
#include "World/ChunkList.h"

IMPLEMENT_SIMPLE_AUTOMATION_TEST(FKowloonCityTextTest, "Kowloon.Guide.PublicText",
	EAutomationTestFlags::ClientContext | EAutomationTestFlags::EngineFilter)

bool FKowloonCityTextTest::RunTest(const FString&)
{
	const auto Data = [](const char* Text)
	{
		return TArray<uint8>(reinterpret_cast<const uint8*>(Text), FCStringAnsi::Strlen(Text));
	};
	const FChunkObject Entry{ TEXT("test-sign"), TEXT("Shop sign"), TEXT("Lettering") };
	const auto Offline = CityText::Details(Entry, {});
	TestEqual(TEXT("Offline title"), Offline.Heading, Entry.Title);
	TestEqual(TEXT("Offline caption"), Offline.Text, Entry.Caption);

	const auto Empty = CityText::Details(Entry, Data(R"({"title":null,"narrations":[],"triggered":[],"contributors":[{"shown":"J"}]})"));
	TestEqual(TEXT("No catalogue entry"), Empty.Text, FString(TEXT("Lettering\n\nContributors\nJ")));
	const auto Live = CityText::Details(Entry, Data(
		R"({"title":"Sign","description":"Painted","triggered":[{"text":"Reading"}],)"
		R"("narrations":[{"text":"Reading"},{"text":"Story"}],"contributors":[{"shown":"Lee","pic":"private"}]})"));
	TestEqual(TEXT("Live title"), Live.Heading, FString(TEXT("Sign")));
	TestEqual(TEXT("Reading, story and public credit"), Live.Text, FString(TEXT("Painted\n\nReading\n\nStory\n\nContributors\nLee")));

	const auto Notes = Data(R"({"notes":[{},null,{"title":"News","text":"Update"}]})");
	TestEqual(TEXT("Skip incomplete notes"), CityText::News(Notes), FString(TEXT("News\nUpdate")));
	TestTrue(TEXT("Old site fallback"), CityText::News(Data("<html>")).IsEmpty());
	const auto Feed = CityText::Activity(Data(R"({"agents":1,"reports":[{"source":"A","doing":"Painting","done":true}]})"));
	TestTrue(TEXT("Published activity"), Feed.Contains(TEXT("One helper")) && Feed.Contains(TEXT("Finished\nPainting")));
	TestTrue(TEXT("No network"), CityText::Activity({}).IsEmpty());
	return true;
}
#endif
