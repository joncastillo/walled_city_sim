#pragma once

#include "CoreMinimal.h"
#include "Widgets/SCompoundWidget.h"

class AChunkStreamer;

// The lightweight Shop Lights game uses Slate only, with no downloads or extra render targets.
class SLoadingStreet : public SCompoundWidget
{
public:
	SLATE_BEGIN_ARGS(SLoadingStreet) {}
	SLATE_END_ARGS()

	void Construct(const FArguments& Args, AChunkStreamer* Scene);
	void Tick(const FGeometry& Geometry, double Current, float Delta) override;

private:
	void Reset();
	FReply Pick(int32 Card);
	FText Face(int32 Card) const;
	FSlateColor Colour(int32 Card) const;
	bool Revealed(int32 Card) const { return Lit[Card] || Open.Contains(Card); }

	TWeakObjectPtr<AChunkStreamer> Streamer;
	TArray<int32> Deck, Open;
	TBitArray<> Lit;
	int32 Fuses = 9, Turns = 0, Lines = 0, LitCount = 0;
	double CloseAt = 0;
	FText Message;
};
