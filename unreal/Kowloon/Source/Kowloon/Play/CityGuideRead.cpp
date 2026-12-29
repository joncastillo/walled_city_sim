#include "Play/CityGuide.h"
#include "Play/CityText.h"
#include "Play/KowloonWalker.h"
#include "World/ChunkStreamer.h"
#include "World/Download.h"
#include "Engine/World.h"
#include "GameFramework/PlayerController.h"
#include "PlatformHttp.h"
#include "Widgets/Text/STextBlock.h"

namespace
{
	constexpr float ReadTimeout = 8.f;
	const FString Site(TEXT("https://kowloon.joncastillo.dev"));
}

void SCityGuide::ReadNews()
{
	Article(TEXT("City news"), TEXT("Loading project news..."));
	Reports->SetText(FText::FromString(TEXT("Checking recent work...")));
	// The two sources are independent. A late reply must not replace a newer page or an inspection.
	const TWeakPtr<SCityGuide> Weak = SharedThis(this);
	FetchFile(Site + TEXT("/progress/news.json"), [Weak, Version = Request](bool bOk, const TArray<uint8>& Bytes)
	{
		const auto Guide = Weak.Pin();
		if (!Guide || Guide->Request != Version) return;
		FString Notes = bOk ? CityText::News(Bytes) : FString();
		if (Notes.IsEmpty()) Notes = TEXT("Project news is unavailable. Try Refresh or visit the project website.");
		Guide->Article(TEXT("City news"), Notes);
	}, ReadTimeout);
	FetchFile(Site + TEXT("/api/contribute/working?2"), [Weak, Version = Request](bool bOk, const TArray<uint8>& Bytes)
	{
		const auto Guide = Weak.Pin();
		if (!Guide || Guide->Request != Version) return;
		FString Work = bOk ? CityText::Activity(Bytes) : FString();
		if (Work.IsEmpty()) Work = TEXT("Recent work is unavailable.");
		Guide->Reports->SetText(FText::FromString(Work));
	}, ReadTimeout);
}

const FChunkObject* SCityGuide::PointedObject(FHitResult& Hit, bool bUsePointer) const
{
	if (!Controller.IsValid() || !Streamer.IsValid()) return nullptr;
	FVector Eye;
	FRotator Aim;
	Controller->GetPlayerViewPoint(Eye, Aim);
	FVector Direction = Aim.Vector();
	if (bUsePointer && !Controller->DeprojectMousePositionToWorld(Eye, Direction)) return nullptr;
	FCollisionQueryParams Query(SCENE_QUERY_STAT(KowloonInspect), true, Walker.Get());
	Query.bReturnFaceIndex = true;
	const FVector End = Eye + Direction * 800;
	return Controller->GetWorld()->LineTraceSingleByChannel(Hit, Eye, End, ECC_Visibility, Query)
		? Streamer->ObjectAt(Hit) : nullptr;
}

void SCityGuide::Inspect(bool bUsePointer)
{
	++Request;
	InspectedId.Reset();
	FHitResult Hit;
	const FChunkObject* Found = PointedObject(Hit, bUsePointer);
	if (!Hit.bBlockingHit)
	{
		Article(TEXT("Look closer"), TEXT("Click an object within eight metres to see its details. Press F to return to the city."));
		return;
	}
	const FString Distance = FString::Printf(TEXT("%.1f m from the camera"), Hit.Distance / 100.f);
	if (!Found)
	{
		Article(TEXT("Close-up"), Distance + TEXT("\n\nThis part of the scene has no recorded details yet."));
		return;
	}
	InspectedId = Found->Id;
	InspectedPoint = Hit.ImpactPoint;
	const auto Local = CityText::Details(*Found, {});
	Article(Local.Heading, Distance + TEXT("\n\n") + (Found->Caption.IsEmpty() ? TEXT("Looking up details...") : Local.Text));
	const TWeakPtr<SCityGuide> Weak = SharedThis(this);
	const FString Url = Site + TEXT("/api/contribute/object/") + FPlatformHttp::UrlEncode(Found->Id) + TEXT("?language=en");
	FetchFile(Url, [Weak, Version = Request, Object = *Found, Distance](bool, const TArray<uint8>& Bytes)
	{
		const auto Guide = Weak.Pin();
		if (!Guide || Guide->Request != Version) return;
		const auto Details = CityText::Details(Object, Bytes);
		Guide->Article(Details.Heading, Distance + TEXT("\n\n") + Details.Text);
	}, ReadTimeout);
}
