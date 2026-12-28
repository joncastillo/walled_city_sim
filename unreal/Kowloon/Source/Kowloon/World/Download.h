#pragma once

#include "CoreMinimal.h"

// Fetches one file from the chunk server. 'Then' runs on the game thread, with bOk false when the fetch failed.
void FetchFile(const FString& Address, TFunction<void(bool bOk, const TArray<uint8>& Bytes)> Then);

// Reads an exported asset off disk, otherwise fetches and stores it. Content-named URLs can be reused across revisions.
void FetchAsset(const FString& Address, const FString& Revision, bool bImmutableAssetNames, TFunction<void(bool bOk, const TArray<uint8>& Bytes)> Then);
