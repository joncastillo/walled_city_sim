#pragma once

#include "CoreMinimal.h"

// The chunk files count in metres with y up, as glTF does. Unreal counts in centimetres with z up, and its axes
// are mirrored against glTF's. Swapping y and z does both the turn and the mirror.
namespace KowloonUnits
{
	inline FVector ToUnreal(double X, double Y, double Z) { return FVector(X * 100.0, Z * 100.0, Y * 100.0); }
	inline FVector3f PointToUnreal(const FVector3f& Metres) { return FVector3f(Metres.X, Metres.Z, Metres.Y) * 100.f; }
	inline FVector3f DirectionToUnreal(const FVector3f& Way) { return FVector3f(Way.X, Way.Z, Way.Y); }
}
