#pragma once

#include "CoreMinimal.h"

// The list of chunks the server offers (manifest.json), in Unreal's units. See project/docs-project/unreal/chunks.md.
struct FChunkEntry
{
	FString Id;
	// Under the server's root, such as chunks/0_0_-1.glb.
	FString File;
	FBox Box = FBox(ForceInit);
	int32 Triangles = 0;
};

struct FChunkLamp
{
	FVector At = FVector::ZeroVector;
	FLinearColor Colour = FLinearColor::White;
	// Candela, as the web game counts it.
	float Strength = 0.f;
	// Centimetres. Zero for a lamp with no limit.
	float Reach = 0.f;
	// Stands in for sky light in the web game. A ray traced sky does that job here.
	bool bFill = false;
	// The fitting of a room or a stair, which the web game shows with bounced light painted around it.
	bool bRoom = false;
};

struct FChunkRain
{
	FVector At, East, South;
	int32 Count = 0;
	float Height = 0.f;
	bool bSheltered = false;
};

struct FChunkList
{
	FString AssetRevision;
	bool bImmutableAssetNames = false;
	TArray<FChunkEntry> Chunks;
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
