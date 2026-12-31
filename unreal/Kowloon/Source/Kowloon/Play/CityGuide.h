#pragma once

#include "CoreMinimal.h"
#include "Widgets/SCompoundWidget.h"

class AKowloonWalker;
class AChunkStreamer;
class AKowloonSky;
class UAudioComponent;
struct FChunkObject;
class SButton;
class SScrollBox;
class STextBlock;

class SCityGuide : public SCompoundWidget
{
public:
	SLATE_BEGIN_ARGS(SCityGuide) {}
	SLATE_END_ARGS()

	void Construct(const FArguments&, APlayerController* Player, AKowloonWalker* Pawn, AChunkStreamer* World, AKowloonSky* Lighting);
	void CheckShortcuts();
	void Dismiss();
	virtual FReply OnMouseButtonDown(const FGeometry&, const FPointerEvent& Mouse) override;
	virtual FReply OnPreviewKeyDown(const FGeometry&, const FKeyEvent& Key) override;

private:
	enum class EPage : uint8 { Closed, Inspect, Settings, News };
	enum class EControl : uint8 { View, Narrow, Wide, Slow, Fast, Time, Rain, Darker, Brighter, Reset, Refresh, Website, BugReport };
	TSharedRef<SButton> Tab(EPage Target, const TCHAR* Label, const TCHAR* Hint);
	TSharedRef<SButton> Button(EControl Action, const TCHAR* Label);
	TSharedRef<SWidget> Preferences();
	FReply Show(EPage Target);
	FReply Handle(EControl Action);
	void ReadNews();
	void Inspect(bool bUsePointer = false);
	void Interact();
	const FChunkObject* PointedObject(FHitResult& Hit, bool bUsePointer = false) const;
	void ReadVoice(const FString& Id, bool bReading);
	void Article(const FString& Title, const FString& Text);
	void UpdateSettings();

	TWeakObjectPtr<APlayerController> Controller;
	TWeakObjectPtr<AKowloonWalker> Walker;
	TWeakObjectPtr<AChunkStreamer> Streamer;
	TWeakObjectPtr<AKowloonSky> Sky;
	TWeakObjectPtr<UAudioComponent> Voice;
	TSharedPtr<SWidget> Panel;
	TSharedPtr<SWidget> Settings;
	TSharedPtr<SWidget> Foot;
	TSharedPtr<SWidget> Marker;
	TSharedPtr<SWidget> InspectTools;
	TSharedPtr<SScrollBox> Scroll;
	TSharedPtr<STextBlock> Heading, Body, Reports, View, Lens, Sensitivity;
	TSharedPtr<STextBlock> TimeOfDay, Rain, Exposure;
	TSharedPtr<SButton> Resume;
	EPage Page = EPage::Closed;
	uint32 Request = 0;
	FString InspectedId;
	FVector InspectedPoint = FVector::ZeroVector;
	bool bChanged = false;
};
