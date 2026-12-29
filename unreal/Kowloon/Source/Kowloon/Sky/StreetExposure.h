#pragma once

#include "CoreMinimal.h"

struct FChunkRain;

// The manifest already marks the open lane, approach roads and roof for the weather.
// Keep the same outdoor exposure as project/engine/lighting/outdoor.ts, in centimetres.
struct FStreetExposure
{
	void SetAreas(const TArray<FChunkRain>& Areas);
	bool IsEmpty() const { return Strips.IsEmpty(); }
	float StopsAt(const FVector& Position) const;

private:
	struct FStrip
	{
		FVector At;
		double Top, Width, Depth, Reach;
		FVector2D Across, Along;
	};
	TArray<FStrip> Strips;
};
