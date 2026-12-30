#pragma once

#include "CoreMinimal.h"

struct FGlbFile;
class UMaterialInterface;
class UPictureStore;

// Makes one Unreal material for each look of a chunk. The parent materials are made by Tools/make_surfaces.py
// and live in Content/Surfaces: one for each way of blending, one-sided and two-sided.
namespace Surfaces
{
	bool UsesWebBakes();
	using FMade = TFunction<void(const TArray<UMaterialInterface*>&)>;

	// MaterialsCreated runs synchronously with the materials in look order.
	// PicturesReady runs once each picture has arrived or failed.
	void Make(UObject* Owner, const TSharedRef<const FGlbFile>& File, UPictureStore& Pictures,
		FMade MaterialsCreated, TFunction<void()> PicturesReady);
}
