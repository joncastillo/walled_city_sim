#include "Play/LoadingStreet.h"
#include "HAL/PlatformTime.h"
#include "Styling/CoreStyle.h"
#include "Widgets/Input/SButton.h"
#include "Widgets/Layout/SBorder.h"
#include "Widgets/Layout/SBox.h"
#include "Widgets/Layout/SUniformGridPanel.h"
#include "Widgets/Notifications/SProgressBar.h"
#include "Widgets/SBoxPanel.h"
#include "Widgets/Text/STextBlock.h"
#include "World/ChunkStreamer.h"

#define LOCTEXT_NAMESPACE "LoadingStreet"
namespace
{
	const FLinearColor Gold(.87f, .67f, .35f);
	const FLinearColor Paper(.87f, .84f, .77f);
	const FLinearColor Panel(.035f, .03f, .025f);
	const FText Shops[] = { LOCTEXT("Noodles", "Noodles"), LOCTEXT("Tea", "Tea"), LOCTEXT("Dentist", "Dentist"),
		LOCTEXT("Chemist", "Chemist"), LOCTEXT("Rice", "Rice"), LOCTEXT("Fish", "Fish") };
}

void SLoadingStreet::Construct(const FArguments&, AChunkStreamer* Scene)
{
	Streamer = Scene;
	Reset();
	const TSharedRef<SUniformGridPanel> Grid = SNew(SUniformGridPanel).SlotPadding(FMargin(3));
	for (int32 Card = 0; Card < Deck.Num(); ++Card)
	{
		Grid->AddSlot(Card % 4, Card / 4).HAlign(HAlign_Fill)
		[
			SNew(SButton).HAlign(HAlign_Center)
			.ButtonColorAndOpacity_Lambda([this, Card]() { return Colour(Card); })
			.Text_Lambda([this, Card]() { return Face(Card); })
			.OnClicked_Lambda([this, Card]() { return Pick(Card); })
		];
	}
	ChildSlot
	[
		SNew(SBorder).BorderBackgroundColor(FLinearColor(.012f, .011f, .01f)).HAlign(HAlign_Center).VAlign(VAlign_Center)
		[
			SNew(SBox).WidthOverride(530)
			[
				SNew(SVerticalBox)
				+SVerticalBox::Slot().AutoHeight().Padding(0, 0, 0, 8)
				[
					SNew(STextBlock).Text(LOCTEXT("Title", "KWONG MING STREET"))
					.Font(FCoreStyle::GetDefaultFontStyle(TEXT("Bold"), 24)).ColorAndOpacity(Gold)
				]
				+SVerticalBox::Slot().AutoHeight().Padding(0, 0, 0, 6)
				[
					SNew(STextBlock).ColorAndOpacity(Paper).AutoWrapText(true)
					.Text_Lambda([this]() { return Streamer.IsValid() ? Streamer->StartupStatus() : FText::GetEmpty(); })
				]
				+SVerticalBox::Slot().AutoHeight().Padding(0, 0, 0, 6)
				[
					SNew(SProgressBar).FillColorAndOpacity(Gold)
					.Percent_Lambda([this]() { return Streamer.IsValid() ? Streamer->StartupFraction() : TOptional<float>(); })
				]
				+SVerticalBox::Slot().AutoHeight().Padding(0, 0, 0, 14)
				[
					SNew(STextBlock).ColorAndOpacity(Paper).AutoWrapText(true)
					.Text_Lambda([this]() { return Streamer.IsValid() ? Streamer->StartupDetails() : FText::GetEmpty(); })
				]
				+SVerticalBox::Slot().AutoHeight()
				[
					SNew(SBorder).BorderBackgroundColor(Panel).Padding(12)
					[
						SNew(SVerticalBox)
						+SVerticalBox::Slot().AutoHeight()
						[
							SNew(STextBlock).Text(LOCTEXT("ShopLights", "Shop Lights")).ColorAndOpacity(Gold)
							.Font(FCoreStyle::GetDefaultFontStyle(TEXT("Bold"), 17))
						]
						+SVerticalBox::Slot().AutoHeight().Padding(0, 4)
						[
							SNew(STextBlock).ColorAndOpacity(Paper).AutoWrapText(true)
							.Text(LOCTEXT("Wait", "Getting the city ready can take a few minutes. Play Shop Lights while you wait."))
						]
						+SVerticalBox::Slot().AutoHeight().Padding(0, 4)[Grid]
						+SVerticalBox::Slot().AutoHeight()
						[
							SNew(STextBlock).ColorAndOpacity(Paper).AutoWrapText(true).Text_Lambda([this]() { return Message; })
						]
						+SVerticalBox::Slot().AutoHeight().Padding(0, 6, 0, 0)
						[
							SNew(SHorizontalBox)
							+SHorizontalBox::Slot().FillWidth(1.f).VAlign(VAlign_Center)
							[
								SNew(STextBlock).ColorAndOpacity(Paper).Text_Lambda([this]()
								{
									return FText::Format(LOCTEXT("Score", "Power {0}  /  Lit {1} of 12  /  {2} turns"), Fuses, LitCount, Turns);
								})
							]
							+SHorizontalBox::Slot().AutoWidth()
							[
								SNew(SButton).Text(LOCTEXT("Restart", "Restart"))
								.OnClicked_Lambda([this]() { Reset(); return FReply::Handled(); })
							]
						]
					]
				]
			]
		]
	];
}

void SLoadingStreet::Reset()
{
	Deck.Reset();
	for (int32 Card = 0; Card < 12; ++Card) Deck.Add(Card % UE_ARRAY_COUNT(Shops));
	for (int32 Card = Deck.Num() - 1; Card > 0; --Card) Deck.Swap(Card, FMath::RandRange(0, Card));
	Lit.Init(false, Deck.Num());
	Open.Reset();
	Fuses = 9;
	Turns = Lines = LitCount = 0;
	CloseAt = 0;
	Message = LOCTEXT("Match", "Match shop signs. Full rows and columns restore power.");
}

void SLoadingStreet::Tick(const FGeometry& Geometry, double Current, float Delta)
{
	SCompoundWidget::Tick(Geometry, Current, Delta);
	if (CloseAt && FPlatformTime::Seconds() >= CloseAt)
	{
		Open.Reset();
		CloseAt = 0;
	}
}

FReply SLoadingStreet::Pick(int32 Card)
{
	if (!Fuses || LitCount == Deck.Num() || Lit[Card]) return FReply::Handled();
	if (Open.Num() == 2) { Open.Reset(); CloseAt = 0; }
	if (Open.Contains(Card)) return FReply::Handled();
	Open.Add(Card);
	if (Open.Num() == 1) return FReply::Handled();
	++Turns;
	if (Deck[Open[0]] != Deck[Card])
	{
		Message = --Fuses ? LOCTEXT("Fuse", "One fuse blown. Find another pair.") : LOCTEXT("Blackout", "Blackout! Restart to try again.");
		if (Fuses) CloseAt = FPlatformTime::Seconds() + .85;
		return FReply::Handled();
	}
	for (int32 Matched : Open) Lit[Matched] = true;
	Open.Reset();
	LitCount += 2;
	int32 Complete = 0;
	for (int32 Row = 0; Row < 3; ++Row)
		Complete += Lit[4 * Row] && Lit[4 * Row + 1] && Lit[4 * Row + 2] && Lit[4 * Row + 3];
	for (int32 Column = 0; Column < 4; ++Column) Complete += Lit[Column] && Lit[Column + 4] && Lit[Column + 8];
	Fuses += Complete - Lines;
	Lines = Complete;
	Message = LitCount == Deck.Num() ? LOCTEXT("Lit", "Kwong Ming Street lights up!") : LOCTEXT("Pair", "Two shops lit. Find another pair.");
	return FReply::Handled();
}

FText SLoadingStreet::Face(int32 Card) const
{
	return Revealed(Card) ? Shops[Deck[Card]] : FText::AsNumber(301 - 100 * (Card / 4) + Card % 4);
}

FSlateColor SLoadingStreet::Colour(int32 Card) const
{
	return Lit[Card] ? FLinearColor(.39f, .28f, .10f) : Revealed(Card) ? FLinearColor(.36f, .18f, .10f) :
		FLinearColor(.11f, .095f, .08f);
}
#undef LOCTEXT_NAMESPACE
