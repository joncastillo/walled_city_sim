#pragma once

#include "CoreMinimal.h"

struct FChunkObject;

namespace CityText
{
	struct FArticle
	{
		FString Heading;
		FString Text;
	};

	FString News(const TArray<uint8>& Bytes);
	FString Activity(const TArray<uint8>& Bytes);
	FArticle Details(const FChunkObject& Object, const TArray<uint8>& Bytes);
}
