#include "Play/CityGuide.h"
#include "Components/AudioComponent.h"
#include "GameFramework/PlayerController.h"
#include "Kismet/GameplayStatics.h"
#include "PlatformHttp.h"
#include "Sound/SoundWaveProcedural.h"
#include "World/ChunkList.h"
#include "World/Download.h"

#if WITH_DR_LIBS_MP3
#include "dr_libs_mp3decoder.h"

namespace
{
	USoundWaveProcedural* DecodeVoice(const TArray<uint8>& Bytes)
	{
		if (Bytes.IsEmpty() || Bytes.Num() > 2 * 1024 * 1024) return nullptr;
		FMP3Decoder Decoder;
		TArray<int16> Pcm;
		int32 Rate = 0;
		int32 Channels = 0;
		for (int32 Offset = 0; Offset < Bytes.Num();)
		{
			FMP3Decoder::FFrameInfo Info{};
			float Frame[1152 * 2];
			const int32 Count = Decoder.Decode(&Info, Frame, sizeof(Frame), Bytes.GetData() + Offset, Bytes.Num() - Offset);
			if (Count < 0 || Info.NumFrameBytes <= 0 || Info.NumFrameBytes > Bytes.Num() - Offset) break;
			Offset += Info.NumFrameBytes;
			if (!Count) continue;
			if (Count > 1152 || Info.NumChannels < 1 || Info.NumChannels > 2 || Info.SampleRate <= 0) return nullptr;
			if (Rate && (Rate != Info.SampleRate || Channels != Info.NumChannels)) return nullptr;
			Rate = Info.SampleRate;
			Channels = Info.NumChannels;
			for (int32 Index = 0; Index < Count * Channels; ++Index)
				Pcm.Add(FMath::RoundToInt(FMath::Clamp(Frame[Index], -1.f, 1.f) * 32767.f));
			if (Pcm.Num() > Rate * Channels * 60) return nullptr;
		}
		if (Pcm.IsEmpty()) return nullptr;
		auto* Wave = NewObject<USoundWaveProcedural>();
		Wave->SetSampleRate(Rate);
		Wave->NumChannels = Channels;
		Wave->Duration = float(Pcm.Num()) / float(Rate * Channels);
		Wave->QueueAudio(reinterpret_cast<const uint8*>(Pcm.GetData()), Pcm.Num() * sizeof(int16));
		return Wave;
	}
}
#endif

void SCityGuide::Interact()
{
	FHitResult Hit;
	const FChunkObject* Found = PointedObject(Hit);
	if (!Found) return;
	if (Voice.IsValid()) Voice->Stop();
	ReadVoice(Found->Id, false);
}

void SCityGuide::ReadVoice(const FString& Id, bool bReading)
{
#if WITH_DR_LIBS_MP3
	const FString Url = TEXT("https://kowloon.joncastillo.dev/narration/")
		+ FPlatformHttp::UrlEncode(Id) + (bReading ? TEXT("-read-en.mp3") : TEXT("-0-en.mp3"));
	const TWeakPtr<SCityGuide> Weak = SharedThis(this);
	FetchFile(Url, [Weak, Version = Request, Id, bReading](bool bOk, const TArray<uint8>& Bytes)
	{
		const auto Guide = Weak.Pin();
		if (!Guide || Version != Guide->Request || Guide->Page != EPage::Closed || !Guide->Controller.IsValid()) return;
		if (USoundWaveProcedural* Wave = bOk ? DecodeVoice(Bytes) : nullptr)
		{
			Guide->Voice = UGameplayStatics::SpawnSound2D(Guide->Controller.Get(), Wave);
			if (Guide->Voice.IsValid()) Guide->Voice->StopDelayed(Wave->Duration + .15f);
		}
		else if (!bReading)
		{
			Guide->ReadVoice(Id, true);
		}
	}, 8.f);
#endif
}
