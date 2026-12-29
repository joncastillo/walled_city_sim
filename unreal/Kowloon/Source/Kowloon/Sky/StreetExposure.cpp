#include "Sky/StreetExposure.h"
#include "World/ChunkList.h"

void FStreetExposure::SetAreas(const TArray<FChunkRain>& Areas)
{
	Strips.Reset();
	for (const FChunkRain& Area : Areas)
	{
		if (Area.bSheltered || !(Area.Height > 0.f)) continue;
		const FVector2D East(Area.East), South(Area.South);
		const double Det = East.X * South.Y - East.Y * South.X;
		if (!(FMath::Abs(Det) > 1.0)) continue;
		// The north approach is skewed. Measure normal to each edge, in world units.
		const double Width = FMath::Abs(Det) / South.Size(), Depth = FMath::Abs(Det) / East.Size();
		// Reach halfway under the four metre span over the lane, never sideways into a shop.
		const double Reach = Width < 200.0 ? 200.0 : 0.0;
		Strips.Add({ Area.At, FMath::Min(260.f, Area.Height), Width, Depth, Reach,
			FVector2D(South.Y, -South.X) * (Width / Det), FVector2D(-East.Y, East.X) * (Depth / Det) });
	}
}

float FStreetExposure::StopsAt(const FVector& Position) const
{
	double Edge = 70.0;
	for (const FStrip& Strip : Strips)
	{
		const FVector Delta = Position - Strip.At;
		if (Delta.Z < -50.0 || Delta.Z > Strip.Top) continue;
		const double U = FVector2D::DotProduct(FVector2D(Delta), Strip.Across);
		const double V = FVector2D::DotProduct(FVector2D(Delta), Strip.Along);
		Edge = FMath::Min(Edge, FMath::Max(FMath::Max(-U, U - Strip.Width),
			FMath::Max(-V, V - Strip.Depth) - Strip.Reach));
		if (Edge <= 0.0) return -1.f;
	}
	return FMath::SmoothStep(0.f, 70.f, static_cast<float>(Edge)) - 1.f;
}
