#pragma once

#include "CoreMinimal.h"

struct FGlbFile;
class UMaterialInterface;
class UPictureStore;

// Makes one Unreal material for each look of a chunk. The parent materials are made by Tools/make_surfaces.py
// and live in Content/Surfaces: one for each way of blending, one-sided and two-sided.
namespace Surfaces
{
	using FMade = TFunction<void(const TArray<UMaterialInterface*>&)>;

	// 'Then' runs once every picture the looks point at has arrived or failed, with the materials in look order.
	void Make(UObject* Owner, const TSharedRef<const FGlbFile>& File, UPictureStore& Pictures, FMade Then);
}
