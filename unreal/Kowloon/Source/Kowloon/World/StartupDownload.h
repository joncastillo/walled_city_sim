#pragma once

#include "CoreMinimal.h"

// Network bytes for the opening area. The HTTP callbacks and Slate both use the game thread.
struct FStartupDownload
{
	struct FSummary
	{
		uint64 Received = 0, Expected = 0, Cached = 0;
		int32 Active = 0, Unknown = 0, Failed = 0;
	};

	int32 Begin();
	void Received(int32 Id, uint64 Bytes);
	void Expect(int32 Id, uint64 Bytes);
	void Finish(int32 Id, bool bOk, uint64 Bytes);
	void CacheHit(uint64 Bytes) { Done.Cached += Bytes; }
	FSummary Summary() const;

private:
	struct FTransfer { uint64 Received = 0, Expected = 0; };
	TMap<int32, FTransfer> Transfers;
	int32 Next = 0;
	FSummary Done;
};
