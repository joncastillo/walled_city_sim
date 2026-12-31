#pragma once

#include "CoreMinimal.h"

struct FChunkObject
{
	FString Id;
	FString Title;
	FString Caption;
};

struct FChunkFaces
{
	int32 First = 0;
	int32 End = 0;
	int32 Subject = INDEX_NONE;
};

// The list of chunks the server offers (manifest.json), in Unreal's units. See project/docs/unreal/chunks.md.
struct FChunkEntry
{
	FString Id;
	// Under the server's root, such as chunks/0_0_-1.glb.
	FString File;
	FBox Box = FBox(ForceInit);
	int32 Triangles = 0;
	int64 Bytes = 0;
	bool bHasPictureList = false;
	TArray<FString> Pictures, Lightmaps;
	TArray<FChunkFaces> Inspect;
	int32 SubjectAt(int32 Face) const;
	bool BlocksEntry(const FVector& From, const FVector& To, const FVector& Extent) const;
};

struct FChunkLamp
{
	FVector At = FVector::ZeroVector;
	FLinearColor Colour = FLinearColor::White;
	// Candela, as the web game counts it.
	float Strength = 0.f;
	// Centimetres. Zero for a lamp with no limit.
	float Reach = 0.f;
	// Full length and orientation of the luminous glass, centred on At. Zero for a bulb.
	FVector Tube = FVector::ZeroVector;
	float TubeRadius = 0.f;
	FVector Direction = FVector::ZeroVector;
	float ConeDegrees = 0.f;
	// An artificial fill light from the web scene. Unreal skips it.
	bool bFill = false;
	// The fitting of a room or a stair, which the web game shows with bounced light painted around it.
	bool bRoom = false;
	bool bNightOnly = false;

	bool LightsGlass(const FVector& Spot, double Tolerance = 50.) const;
};

// The drops a leak lets go: from a pipe, from a wet wall, off the edge of a sheet, or a broken thread of them.
enum class EWaterBead : uint8 { Pipe, Wall, Runoff, Thread };

struct FChunkRain
{
	FVector At, East, South;
	int32 Count = 0;
	float Height = 0.f;
	bool bSheltered = false;
	EWaterBead Bead = EWaterBead::Runoff;
	// Seconds between two drops of a leak.
	float Every = .2f;
	// The edge that water pours from in heavy rain.
	TArray<FVector> Curtain;
};

struct FChunkList
{
	FString AssetRevision;
	bool bImmutableAssetNames = false;
	TArray<FChunkEntry> Chunks;
	TMap<FString, int64> PictureBytes;
	TArray<FChunkObject> Objects;
	TArray<FChunkLamp> Lamps;
	TArray<FChunkRain> Rain;
	bool bHasSun = false;
	// The way sunlight travels.
	FVector SunTravel = FVector(0, 0, -1);
	// Where the player's feet start, and the way they face in degrees.
	FVector Start = FVector::ZeroVector;
	float StartYaw = 0.f;
	float StartPitch = 0.f;
};

bool ReadChunkList(const FString& Json, FChunkList& Out);
