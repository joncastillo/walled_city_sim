#include "Play/CityGuide.h"
#include "Play/KowloonWalker.h"
#include "Sky/KowloonSky.h"
#include "World/ChunkStreamer.h"
#include "GameFramework/PlayerController.h"
#include "Styling/CoreStyle.h"
#include "Widgets/Input/SButton.h"
#include "Widgets/Layout/SBorder.h"
#include "Widgets/Layout/SBox.h"
#include "Widgets/Layout/SScrollBox.h"
#include "Widgets/SBoxPanel.h"
#include "Widgets/SOverlay.h"
#include "Widgets/Text/STextBlock.h"

namespace
{
	const FLinearColor Ink(.012f, .021f, .025f, .96f), Gold(1.f, .66f, .28f);
	const FLinearColor Tile(.11f, .18f, .19f), Selected(.5f, .18f, .065f);

	TSharedRef<STextBlock> Label(const TCHAR* Text)
	{
		return SNew(STextBlock)
			.Font(FCoreStyle::GetDefaultFontStyle(TEXT("Bold"), 12))
			.ColorAndOpacity(FLinearColor::White)
			.Text(FText::FromString(Text));
	}
}

TSharedRef<SButton> SCityGuide::Tab(EPage Target, const TCHAR* Text, const TCHAR* Hint)
{
	return SNew(SButton)
		.ButtonColorAndOpacity_Lambda([this, Target] { return Page == Target ? Selected : Tile; })
		.HAlign(HAlign_Center).VAlign(VAlign_Center)
		.ContentPadding(FMargin(9, 8))
		.ToolTipText(FText::FromString(Hint))
		.OnClicked(this, &SCityGuide::Show, Target)
		[ Label(Text) ];
}

TSharedRef<SButton> SCityGuide::Button(EControl Action, const TCHAR* Text)
{
	return SNew(SButton)
		.ButtonColorAndOpacity(Tile)
		.HAlign(HAlign_Center).VAlign(VAlign_Center)
		.ContentPadding(FMargin(12, 7))
		.OnClicked(this, &SCityGuide::Handle, Action)
		[ Label(Text) ];
}

TSharedRef<SWidget> SCityGuide::Preferences()
{
	const auto Row = [this](TSharedPtr<STextBlock>& Value, EControl Less, EControl More)
	{
		Value = Label(TEXT(""));
		return SNew(SHorizontalBox)
			+ SHorizontalBox::Slot().VAlign(VAlign_Center) [ Value.ToSharedRef() ]
			+ SHorizontalBox::Slot().AutoWidth().Padding(3, 0) [ Button(Less, TEXT(" - ")) ]
			+ SHorizontalBox::Slot().AutoWidth() [ Button(More, TEXT(" + ")) ];
	};
	const auto Choice = [this](TSharedPtr<STextBlock>& Value, EControl Action, const TCHAR* Text)
	{
		Value = Label(TEXT(""));
		return SNew(SHorizontalBox)
			+ SHorizontalBox::Slot().VAlign(VAlign_Center) [ Value.ToSharedRef() ]
			+ SHorizontalBox::Slot().AutoWidth() [ Button(Action, Text) ];
	};
	return SNew(SVerticalBox)
		+ SVerticalBox::Slot().AutoHeight().Padding(0, 4) [ Choice(TimeOfDay, EControl::Time, TEXT("Change time")) ]
		+ SVerticalBox::Slot().AutoHeight().Padding(0, 4)
		[
			SNew(SBox).IsEnabled(!Streamer->SceneList().Rain.IsEmpty())
			[ Choice(Rain, EControl::Rain, TEXT("Change rain")) ]
		]
		+ SVerticalBox::Slot().AutoHeight().Padding(0, 4) [ Row(Exposure, EControl::Darker, EControl::Brighter) ]
		+ SVerticalBox::Slot().AutoHeight().Padding(0, 4) [ Choice(View, EControl::View, TEXT("Switch view")) ]
		+ SVerticalBox::Slot().AutoHeight().Padding(0, 4) [ Row(Lens, EControl::Narrow, EControl::Wide) ]
		+ SVerticalBox::Slot().AutoHeight().Padding(0, 4) [ Row(Sensitivity, EControl::Slow, EControl::Fast) ]
		+ SVerticalBox::Slot().AutoHeight().Padding(0, 12, 0, 0) [ Button(EControl::Reset, TEXT("Reset camera")) ];
}

void SCityGuide::Construct(const FArguments&, APlayerController* Player, AKowloonWalker* Pawn, AChunkStreamer* World, AKowloonSky* Lighting)
{
	Controller = Player;
	Walker = Pawn;
	Streamer = World;
	Sky = Lighting;
	Settings = Preferences();
	Resume = Tab(EPage::Closed, TEXT("Return to the city   Esc"), TEXT("Return to the city with Escape or the gamepad back button"));
	const auto NewsPage = Tab(EPage::News, TEXT("News"), TEXT("Project updates and recent work"));
	const FSlateBrush* White = FCoreStyle::Get().GetBrush(TEXT("WhiteBrush"));
	const FSlateFontInfo Copy = FCoreStyle::GetDefaultFontStyle(TEXT("Regular"), 12);
	Foot = SNew(SHorizontalBox)
		+ SHorizontalBox::Slot().Padding(0, 0, 3, 0) [ Button(EControl::Refresh, TEXT("Refresh")) ]
		+ SHorizontalBox::Slot().Padding(3, 0, 0, 0) [ Button(EControl::Website, TEXT("Project website")) ];
	InspectTools = SNew(SVerticalBox)
		+ SVerticalBox::Slot().AutoHeight().Padding(0, 3, 0, 8)
		[
			SNew(STextBlock).Font(Copy).ColorAndOpacity(Gold).AutoWrapText(true)
			.Text_Lambda([this]() { return FText::FromString(InspectedId.IsEmpty() ? TEXT("Click an object to inspect it.") : TEXT("Object ID: ") + InspectedId); })
		]
		+ SVerticalBox::Slot().AutoHeight()
		[
			SNew(SBox).IsEnabled_Lambda([this]() { return !InspectedId.IsEmpty(); })
			[ Button(EControl::BugReport, TEXT("Report a bug")) ]
		];
	Marker = SNew(SOverlay)
		+ SOverlay::Slot().HAlign(HAlign_Center).VAlign(VAlign_Center)
		[
			SNew(SBox).WidthOverride(24).HeightOverride(4)
			[ SNew(SBorder).BorderImage(White).BorderBackgroundColor(FLinearColor::Black).Padding(1)
				[ SNew(SBorder).BorderImage(White).BorderBackgroundColor(Gold) ] ]
		]
		+ SOverlay::Slot().HAlign(HAlign_Center).VAlign(VAlign_Center)
		[
			SNew(SBox).WidthOverride(4).HeightOverride(24)
			[ SNew(SBorder).BorderImage(White).BorderBackgroundColor(FLinearColor::Black).Padding(1)
				[ SNew(SBorder).BorderImage(White).BorderBackgroundColor(Gold) ] ]
		]
		+ SOverlay::Slot().HAlign(HAlign_Center).VAlign(VAlign_Center)
		[
			SNew(SBox).WidthOverride(4).HeightOverride(2)
			[ SNew(SBorder).BorderImage(White).BorderBackgroundColor(Gold) ]
		];
	Panel = SNew(SBorder).BorderImage(White).BorderBackgroundColor(Ink).Padding(16)
	[
		SNew(SVerticalBox)
		+ SVerticalBox::Slot().AutoHeight().Padding(0, 0, 0, 8)
		[
			SAssignNew(Heading, STextBlock).Font(FCoreStyle::GetDefaultFontStyle(TEXT("Bold"), 16))
			.ColorAndOpacity(Gold).AutoWrapText(true)
		]
		+ SVerticalBox::Slot()
		[
			SNew(SBox).MaxDesiredHeight(350)
			[
				SAssignNew(Scroll, SScrollBox)
				+ SScrollBox::Slot() [ Settings.ToSharedRef() ]
				+ SScrollBox::Slot().Padding(0, 8, 8, 0)
				[
					SAssignNew(Body, STextBlock).Font(Copy).ColorAndOpacity(FLinearColor::White)
					.AutoWrapText(true).LineHeightPercentage(1.2f)
				]
				+ SScrollBox::Slot().Padding(0, 14, 8, 0)
				[
					SAssignNew(Reports, STextBlock).Font(Copy).ColorAndOpacity(Gold).AutoWrapText(true)
				]
			]
		]
		+ SVerticalBox::Slot().AutoHeight().Padding(0, 8, 0, 0) [ InspectTools.ToSharedRef() ]
		+ SVerticalBox::Slot().AutoHeight().Padding(0, 8, 0, 0) [ Foot.ToSharedRef() ]
		+ SVerticalBox::Slot().AutoHeight().Padding(0, 8, 0, 0) [ Resume.ToSharedRef() ]
	];
	Panel->SetVisibility(EVisibility::Collapsed);
	Marker->SetVisibility(EVisibility::Collapsed);
	ChildSlot
	[
		SNew(SOverlay)
		+ SOverlay::Slot().HAlign(HAlign_Center).VAlign(VAlign_Center) [ Marker.ToSharedRef() ]
		+ SOverlay::Slot().Padding(0, 0, 0, 36).HAlign(HAlign_Center).VAlign(VAlign_Bottom)
		[
			SNew(SBorder).BorderImage(White).BorderBackgroundColor(Ink).Padding(FMargin(12, 7))
			.Visibility_Lambda([this]()
			{
				return Walker.IsValid() && Walker->WaitingForScenery() ? EVisibility::HitTestInvisible : EVisibility::Collapsed;
			})
			[ Label(TEXT("Waiting for nearby scenery...")) ]
		]
		+ SOverlay::Slot().Padding(18).HAlign(HAlign_Right).VAlign(VAlign_Top)
		[
			SNew(SBox).WidthOverride(390)
			[
				SNew(SVerticalBox)
				+ SVerticalBox::Slot().AutoHeight()
				[
					SNew(SBorder).BorderImage(White).BorderBackgroundColor(Ink).Padding(5)
					[
						SNew(SHorizontalBox)
						+ SHorizontalBox::Slot()
						[ Tab(EPage::Inspect, TEXT("Inspect"), TEXT("Look closer with F or the right trigger")) ]
						+ SHorizontalBox::Slot().Padding(4, 0)
						[ Tab(EPage::Settings, TEXT("Settings"), TEXT("Adjust your camera and controls")) ]
						+ SHorizontalBox::Slot() [ NewsPage ]
					]
				]
				+ SVerticalBox::Slot().Padding(0, 5, 0, 0) [ Panel.ToSharedRef() ]
			]
		]
	];
}
