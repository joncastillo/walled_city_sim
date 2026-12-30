#pragma once

#include "Containers/Queue.h"
#include "HAL/PlatformTime.h"
#include "Templates/Function.h"

// Chunk registration and texture uploads must run on the game thread. Pace them together.
class FLoadingWork
{
public:
	void Enqueue(TFunction<void()> Job) { Jobs.Enqueue(MoveTemp(Job)); }

	void Tick(bool bLoadingScreen)
	{
		if (bLoadingScreen && bLeaveFrame)
		{
			bLeaveFrame = false;
			return;
		}
		const double Start = FPlatformTime::Seconds();
		TFunction<void()> Job;
		for (int32 i = 0; i < (bLoadingScreen ? 1 : 4) && Jobs.Dequeue(Job); ++i)
		{
			Job();
			const double Elapsed = FPlatformTime::Seconds() - Start;
			if (Elapsed >= .004)
			{
				bLeaveFrame = bLoadingScreen && Elapsed >= .012;
				return;
			}
		}
	}

private:
	TQueue<TFunction<void()>> Jobs;
	bool bLeaveFrame = false;
};
