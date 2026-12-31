#include "World/ChunkList.h"
#include "World/WorldUnits.h"
#include "Algo/AllOf.h"
#include "Algo/BinarySearch.h"
#include "Dom/JsonObject.h"
#include "Serialization/JsonReader.h"
#include "Serialization/JsonSerializer.h"

namespace
{
	// A missing index is normal on older exports. Ignore malformed metadata without losing the city.
	void ReadObjects(const TSharedPtr<FJsonObject>& Root, FChunkList& Out)
	{
		const TArray<TSharedPtr<FJsonValue>>* Items = nullptr;
		if (!Root->TryGetArrayField(TEXT("objects"), Items)) return;
		for (const auto& Item : *Items)
		{
			FChunkObject& Entry = Out.Objects.AddDefaulted_GetRef();
			const TSharedPtr<FJsonObject>* Fields = nullptr;
			if (!Item->TryGetObject(Fields) || !(*Fields).IsValid()) continue;
			FString Id;
			if (!(*Fields)->TryGetStringField(TEXT("id"), Id) || Id.IsEmpty() || Id.Len() > 180) continue;
			if (!FChar::IsAlnum(Id[0]) || !Algo::AllOf(Id, [](TCHAR Ch)
			{
				return (Ch <= 127 && FChar::IsAlnum(Ch)) || Ch == '_' || Ch == '.' || Ch == '/' || Ch == ':' || Ch == '-';
			})) continue;
			Entry.Id = MoveTemp(Id);
			(*Fields)->TryGetStringField(TEXT("title"), Entry.Title);
			(*Fields)->TryGetStringField(TEXT("caption"), Entry.Caption);
			Entry.Title.LeftInline(180);
			Entry.Caption.LeftInline(6000);
		}
	}

	void ReadFaces(const TSharedPtr<FJsonObject>& From, FChunkEntry& Chunk, int32 Count)
	{
		const TArray<TSharedPtr<FJsonValue>>* Values = nullptr;
		if (!Count || !From->TryGetArrayField(TEXT("inspect"), Values) || Values->Num() % 3) return;
		int32 Previous = 0;
		for (int32 i = 0; i < Values->Num(); i += 3)
		{
			FChunkFaces Faces;
			if (!(*Values)[i]->TryGetNumber(Faces.First) || !(*Values)[i + 1]->TryGetNumber(Faces.End)
				|| !(*Values)[i + 2]->TryGetNumber(Faces.Subject) || Faces.First < Previous || Faces.First >= Faces.End
				|| Faces.End > Chunk.Triangles || Faces.Subject < 0 || Faces.Subject >= Count)
			{
				Chunk.Inspect.Reset();
				return;
			}
			Previous = Faces.End;
			Chunk.Inspect.Add(Faces);
		}
	}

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

bool FChunkLamp::LightsGlass(const FVector& Spot, double Tolerance) const
{
	if (bFill || Strength <= 0.f) return false;
	const FVector Half = Tube * .5;
	const FVector Closest = Tube.IsNearlyZero() ? At : FMath::ClosestPointOnSegment(Spot, At - Half, At + Half);
	return FVector::DistSquared(Spot, Closest) < FMath::Square(Tolerance);
}

int32 FChunkEntry::SubjectAt(int32 Face) const
{
	const int32 Next = Algo::UpperBoundBy(Inspect, Face, &FChunkFaces::First);
	return Next && Face < Inspect[Next - 1].End ? Inspect[Next - 1].Subject : INDEX_NONE;
}

bool ReadChunkList(const FString& Json, FChunkList& Out)
{
	TSharedPtr<FJsonObject> Root;
	if (!FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(Json), Root) || !Root.IsValid()) return false;
	const TArray<TSharedPtr<FJsonValue>>* Chunks = nullptr, * Lamps = nullptr;
	if (!Root->TryGetArrayField(TEXT("chunks"), Chunks)) return false;
	ReadObjects(Root, Out);
	Root->TryGetStringField(TEXT("assetRevision"), Out.AssetRevision);
	Root->TryGetBoolField(TEXT("immutableAssetNames"), Out.bImmutableAssetNames);
	const TSharedPtr<FJsonObject>* Pictures = nullptr;
	if (Root->TryGetObjectField(TEXT("pictureBytes"), Pictures))
	{
		for (const auto& Picture : (*Pictures)->Values)
		{
			int64 Bytes = 0;
			if (Picture.Value->TryGetNumber(Bytes) && Bytes > 0) Out.PictureBytes.Add(FString(*Picture.Key), Bytes);
		}
	}
	for (const TSharedPtr<FJsonValue>& One : *Chunks)
	{
		const TSharedPtr<FJsonObject> From = One->AsObject();
		const TArray<TSharedPtr<FJsonValue>>& Corners = From->GetArrayField(TEXT("box"));
		if (Corners.Num() < 2) continue;
		FChunkEntry& Chunk = Out.Chunks.AddDefaulted_GetRef();
		Chunk.Id = From->GetStringField(TEXT("id"));
		Chunk.File = From->GetStringField(TEXT("file"));
		Chunk.Triangles = (int32)From->GetNumberField(TEXT("triangles"));
		From->TryGetNumberField(TEXT("bytes"), Chunk.Bytes);
		const auto ReadPictures = [&From](const TCHAR* Field, TArray<FString>& OutNames)
		{
			const TArray<TSharedPtr<FJsonValue>>* Names = nullptr;
			if (!From->TryGetArrayField(Field, Names)) return false;
			for (const auto& Name : *Names)
			{
				FString Address;
				if (!Name->TryGetString(Address)) return false;
				OutNames.Add(MoveTemp(Address));
			}
			return true;
		};
		Chunk.bHasPictureList = ReadPictures(TEXT("pictures"), Chunk.Pictures)
			&& ReadPictures(TEXT("lightmaps"), Chunk.Lightmaps);
		ReadFaces(From, Chunk, Out.Objects.Num());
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
		From->TryGetBoolField(TEXT("nightOnly"), Lamp.bNightOnly);
		const TArray<TSharedPtr<FJsonValue>>* Target = nullptr;
		double Angle = 0.0;
		if (From->TryGetArrayField(TEXT("toward"), Target) && Target->Num() == 3 &&
			From->TryGetNumberField(TEXT("angle"), Angle) && Angle > 0.0 && Angle <= HALF_PI)
		{
			Lamp.Direction = (Place(*Target) - Lamp.At).GetSafeNormal();
			if (!Lamp.Direction.IsNearlyZero()) Lamp.ConeDegrees = float(FMath::RadiansToDegrees(Angle));
		}
		double Radius;
		if (Lamp.ConeDegrees == 0.f && From->TryGetNumberField(TEXT("tubeRadius"), Radius) && Radius > 0.)
		{
			const FVector Tube = PlaceIn(From, TEXT("tube"));
			if (!Tube.ContainsNaN() && Tube.Size() > Radius * 200. && Tube.Size() <= Lamp.Reach)
			{
				Lamp.Tube = Tube;
				Lamp.TubeRadius = Radius * 100.;
			}
		}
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
		// Scenes exported before 2027 do not say how a leak drips. Several drops there stood for a thread.
		if (Strip.Count > 1) Strip.Bead = EWaterBead::Thread;
		const TSharedPtr<FJsonObject>* Drip = nullptr;
		if (From->TryGetObjectField(TEXT("drip"), Drip))
		{
			const FString Bead = (*Drip)->GetStringField(TEXT("bead"));
			Strip.Bead = Bead == TEXT("pipe") ? EWaterBead::Pipe : Bead == TEXT("wall") ? EWaterBead::Wall
				: Bead == TEXT("thread") ? EWaterBead::Thread : EWaterBead::Runoff;
			Strip.Every = FMath::Clamp((float)(*Drip)->GetNumberField(TEXT("every")), 0.f, 60.f);
		}
		const TArray<TSharedPtr<FJsonValue>>* Curtain = nullptr;
		if (From->TryGetArrayField(TEXT("curtain"), Curtain)) for (const TSharedPtr<FJsonValue>& Point : *Curtain)
			Strip.Curtain.Add(Place(Point->AsArray()));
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

bool FChunkEntry::BlocksEntry(const FVector& From, const FVector& To, const FVector& Extent) const
{
	const FBox Reaches = Box.ExpandBy(Extent);
	// A chunk can straddle a doorway. Always let the player back out of its bounds.
	if (Reaches.IsInsideOrOn(From) && !Reaches.IsInsideOrOn(To)) return false;
	return FMath::LineBoxIntersection(Reaches, From, To, To - From);
}
