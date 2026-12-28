#pragma once

#include "CoreMinimal.h"

// One chunk as it comes from the server: a binary glTF file written by tools/chunks. Only what that tool
// writes is read: one mesh, 32-bit numbers, pictures named by address. See project/docs/unreal/chunks.md.
enum class EGlbBlend : uint8 { Solid, CutOut, Blended };

enum class EGlbWrap : uint8 { Repeat, Clamp, Mirror };

struct FGlbPicture
{
	// Under the server's root, such as pictures/0123abcd.png.
	FString Address;
	EGlbWrap Across = EGlbWrap::Repeat;
	EGlbWrap Down = EGlbWrap::Repeat;
};

struct FGlbLook
{
	FLinearColor Colour = FLinearColor::White;
	// Already multiplied by its strength, so it can be far above one.
	FLinearColor Glow = FLinearColor::Black;
	float Roughness = 1.f;
	float Metalness = 0.f;
	FVector2f NormalScale = FVector2f(1.f, 1.f);
	float Cutoff = .5f;
	EGlbBlend Blend = EGlbBlend::Solid;
	bool bTwoSided = false;
	// Shown at its own colour whatever the light.
	bool bUnlit = false;
	// A bulb, tube or neon sign.
	bool bLamp = false;
	bool bNoCollision = false;
	// Places in FGlbFile::Pictures, or -1 for none.
	int32 ColourPicture = -1;
	int32 NormalPicture = -1;
	int32 RoughPicture = -1;
	int32 GlowPicture = -1;
	int32 BakedPicture = -1;
	float BakedGain = 0.f;
};

// The triangles of one look. Points are in metres as written; Uvs and Colours are empty when the look needs none.
struct FGlbPart
{
	TArray<FVector3f> Points;
	TArray<FVector3f> Normals;
	TArray<FVector2f> Uvs;
	TArray<FVector2f> BakedUvs;
	TArray<FVector4f> Colours;
	TArray<uint32> Corners;
	int32 Look = 0;
};

struct FGlbFile
{
	TArray<FGlbPart> Parts;
	TArray<FGlbLook> Looks;
	TArray<FGlbPicture> Pictures;
};

// Safe to call from any thread. 'Why' says what was wrong with a file that could not be read.
bool ReadGlb(TConstArrayView<uint8> Bytes, FGlbFile& Out, FString& Why);
