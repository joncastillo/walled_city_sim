#pragma once

#include "CoreMinimal.h"
#include "World/StartupDownload.h"

// Fetches a public file. 'Then' runs on the game thread. A zero timeout keeps the HTTP module default.
void FetchFile(const FString& Address, TFunction<void(bool bOk, const TArray<uint8>& Bytes)> Then, float TimeoutSeconds = 0.f,
	TSharedPtr<FStartupDownload> Meter = nullptr);

// Size of the file the downloader would reuse, or -1 when it has no cached copy.
int64 CachedAssetSize(const FString& Address, const FString& Revision, bool bImmutableAssetNames);

// Reads an exported asset off disk, otherwise fetches and stores it. Content-named URLs can be reused across revisions.
void FetchAsset(const FString& Address, const FString& Revision, bool bImmutableAssetNames, TFunction<void(bool bOk, const TArray<uint8>& Bytes)> Then,
	TSharedPtr<FStartupDownload> Meter = nullptr);
