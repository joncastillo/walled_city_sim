#include "World/ChunkList.h"
#include "World/WorldUnits.h"
#include "Dom/JsonObject.h"
#include "Serialization/JsonReader.h"
#include "Serialization/JsonSerializer.h"

namespace
{
	// Three numbers of a list in metres, as a place in Unreal.
	FVector Place(const TArray<TSharedPtr<FJsonValue>>& Values)
	{
		if (Values.Num() < 3) return FVector::ZeroVector;
		return KowloonUnits::ToUnreal(Values[0]->AsNumber(), Values[1]->AsNumber(), Values[2]->AsNumber());
	}

	FVector PlaceIn(const TSharedPtr<FJsonObject>& In, const TCHAR* Name)
	{
		const TArray<TSharedPtr<FJsonValue>>* Values = nullptr;
		return In->TryGetArrayField(Name, Values) ? Place(*Values) : FVector::ZeroVector;
	}

	FLinearColor ColourIn(const TSharedPtr<FJsonObject>& In)
	{
		const TArray<TSharedPtr<FJsonValue>>* Values = nullptr;
		if (!In->TryGetArrayField(TEXT("color"), Values) || Values->Num() < 3) return FLinearColor::White;
		return FLinearColor((*Values)[0]->AsNumber(), (*Values)[1]->AsNumber(), (*Values)[2]->AsNumber());
	}
}

bool ReadChunkList(const FString& Json, FChunkList& Out)
{
	TSharedPtr<FJsonObject> Root;
	if (!FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(Json), Root) || !Root.IsValid()) return false;
	const TArray<TSharedPtr<FJsonValue>>* Chunks = nullptr, * Lamps = nullptr;
	if (!Root->TryGetArrayField(TEXT("chunks"), Chunks)) return false;
	Root->TryGetStringField(TEXT("assetRevision"), Out.AssetRevision);
	Root->TryGetBoolField(TEXT("immutableAssetNames"), Out.bImmutableAssetNames);
	for (const TSharedPtr<FJsonValue>& One : *Chunks)
	{
		const TSharedPtr<FJsonObject> From = One->AsObject();
		const TArray<TSharedPtr<FJsonValue>>& Corners = From->GetArrayField(TEXT("box"));
		if (Corners.Num() < 2) continue;
		FChunkEntry& Chunk = Out.Chunks.AddDefaulted_GetRef();
		Chunk.Id = From->GetStringField(TEXT("id"));
		Chunk.File = From->GetStringField(TEXT("file"));
		Chunk.Triangles = (int32)From->GetNumberField(TEXT("triangles"));
		Chunk.Box += Place(Corners[0]->AsArray());
		Chunk.Box += Place(Corners[1]->AsArray());
	}
	if (Root->TryGetArrayField(TEXT("lamps"), Lamps)) for (const TSharedPtr<FJsonValue>& One : *Lamps)
	{
		const TSharedPtr<FJsonObject> From = One->AsObject();
		FChunkLamp& Lamp = Out.Lamps.AddDefaulted_GetRef();
		Lamp.At = PlaceIn(From, TEXT("at"));
		Lamp.Colour = ColourIn(From);
		Lamp.Strength = From->GetNumberField(TEXT("strength"));
		Lamp.Reach = From->GetNumberField(TEXT("reach")) * 100.0;
		Lamp.bFill = From->GetBoolField(TEXT("fill"));
		From->TryGetBoolField(TEXT("room"), Lamp.bRoom);
	}
	const TArray<TSharedPtr<FJsonValue>>* Rain = nullptr;
	if (Root->TryGetArrayField(TEXT("rain"), Rain)) for (const TSharedPtr<FJsonValue>& One : *Rain)
	{
		const TSharedPtr<FJsonObject> From = One->AsObject();
		if (!From.IsValid()) continue;
		FChunkRain& Strip = Out.Rain.AddDefaulted_GetRef();
		Strip.At = PlaceIn(From, TEXT("at"));
		Strip.East = PlaceIn(From, TEXT("east")) - Strip.At;
		Strip.South = PlaceIn(From, TEXT("south")) - Strip.At;
		Strip.Count = FMath::Clamp((int32)From->GetNumberField(TEXT("count")), 0, 10000);
		Strip.Height = From->GetNumberField(TEXT("height")) * 100.f;
		From->TryGetBoolField(TEXT("sheltered"), Strip.bSheltered);
	}
	const TSharedPtr<FJsonObject>* Sun = nullptr, * Start = nullptr;
	if (Root->TryGetObjectField(TEXT("sun"), Sun))
	{
		const FVector Travel = PlaceIn(*Sun, TEXT("toward")) - PlaceIn(*Sun, TEXT("at"));
		Out.bHasSun = !Travel.IsNearlyZero();
		if (Out.bHasSun) Out.SunTravel = Travel.GetSafeNormal();
	}
	if (Root->TryGetObjectField(TEXT("start"), Start))
	{
		Out.Start = PlaceIn(*Start, TEXT("at"));
		// The web game turns left for a growing yaw and looks along -z at zero. Here that is along -Y.
		Out.StartYaw = -90.f - FMath::RadiansToDegrees((*Start)->GetNumberField(TEXT("yaw")));
	}
	return true;
}
