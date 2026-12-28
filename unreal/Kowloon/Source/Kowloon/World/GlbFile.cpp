#include "World/GlbFile.h"
#include "Dom/JsonObject.h"
#include "Serialization/JsonReader.h"
#include "Serialization/JsonSerializer.h"

namespace
{
	using FJson = TSharedPtr<FJsonObject>;
	const TArray<TSharedPtr<FJsonValue>> Empty;

	const TArray<TSharedPtr<FJsonValue>>& List(const FJson& In, const TCHAR* Name)
	{
		const TArray<TSharedPtr<FJsonValue>>* Found = nullptr;
		return In.IsValid() && In->TryGetArrayField(Name, Found) ? *Found : Empty;
	}

	FJson Child(const FJson& In, const TCHAR* Name)
	{
		const FJson* Found = nullptr;
		return In.IsValid() && In->TryGetObjectField(Name, Found) ? *Found : nullptr;
	}

	double Number(const FJson& In, const TCHAR* Name, double Otherwise)
	{
		double Value = Otherwise;
		if (In.IsValid()) In->TryGetNumberField(Name, Value);
		return Value;
	}

	FLinearColor Colour(const FJson& In, const TCHAR* Name, const FLinearColor& Otherwise)
	{
		const TArray<TSharedPtr<FJsonValue>>& Values = List(In, Name);
		if (Values.Num() < 3) return Otherwise;
		return FLinearColor(Values[0]->AsNumber(), Values[1]->AsNumber(), Values[2]->AsNumber(), Values.Num() > 3 ? Values[3]->AsNumber() : 1.0);
	}

	// The list of numbers an accessor names, copied out of the binary block. False when it does not fit the block.
	template <typename T>
	bool Copy(const FJson& Root, int32 Accessor, TConstArrayView<uint8> Block, TArray<T>& Out)
	{
		const TArray<TSharedPtr<FJsonValue>>& Accessors = List(Root, TEXT("accessors"));
		const TArray<TSharedPtr<FJsonValue>>& Views = List(Root, TEXT("bufferViews"));
		if (!Accessors.IsValidIndex(Accessor)) return false;
		const FJson From = Accessors[Accessor]->AsObject();
		const int32 View = (int32)Number(From, TEXT("bufferView"), -1);
		if (!Views.IsValidIndex(View)) return false;
		const int64 Count = (int64)Number(From, TEXT("count"), 0);
		const int64 Start = (int64)Number(Views[View]->AsObject(), TEXT("byteOffset"), 0) + (int64)Number(From, TEXT("byteOffset"), 0);
		if (Count < 0 || Start < 0 || Start + Count * (int64)sizeof(T) > Block.Num()) return false;
		Out.SetNumUninitialized(Count);
		FMemory::Memcpy(Out.GetData(), Block.GetData() + Start, Count * sizeof(T));
		return true;
	}

	int32 PictureOf(const FJson& In, const TCHAR* Name)
	{
		return (int32)Number(Child(In, Name), TEXT("index"), -1);
	}

	FGlbLook ReadLook(const FJson& In)
	{
		FGlbLook Look;
		const FJson Surface = Child(In, TEXT("pbrMetallicRoughness")), More = Child(In, TEXT("extensions"));
		Look.Colour = Colour(Surface, TEXT("baseColorFactor"), FLinearColor::White);
		Look.Roughness = Number(Surface, TEXT("roughnessFactor"), 1);
		Look.Metalness = Number(Surface, TEXT("metallicFactor"), 1);
		const double Strength = Number(Child(More, TEXT("KHR_materials_emissive_strength")), TEXT("emissiveStrength"), 1);
		Look.Glow = Colour(In, TEXT("emissiveFactor"), FLinearColor::Black) * Strength;
		Look.bUnlit = Child(More, TEXT("KHR_materials_unlit")).IsValid();
		const FJson Extras = Child(In, TEXT("extras"));
		Look.bLamp = Extras.IsValid() && Extras->HasField(TEXT("lamp"));
		if (Extras.IsValid()) Extras->TryGetBoolField(TEXT("noCollision"), Look.bNoCollision);
		Look.bTwoSided = In->HasField(TEXT("doubleSided")) && In->GetBoolField(TEXT("doubleSided"));
		const FString Mode = In->HasField(TEXT("alphaMode")) ? In->GetStringField(TEXT("alphaMode")) : TEXT("OPAQUE");
		Look.Blend = Mode == TEXT("MASK") ? EGlbBlend::CutOut : Mode == TEXT("BLEND") ? EGlbBlend::Blended : EGlbBlend::Solid;
		Look.Cutoff = Number(In, TEXT("alphaCutoff"), .5);
		Look.ColourPicture = PictureOf(Surface, TEXT("baseColorTexture"));
		Look.RoughPicture = PictureOf(Surface, TEXT("metallicRoughnessTexture"));
		const FJson Normal = Child(In, TEXT("normalTexture"));
		Look.NormalPicture = (int32)Number(Normal, TEXT("index"), -1);
		const float NormalStrength = Number(Normal, TEXT("scale"), 1);
		Look.NormalScale = FVector2f(NormalStrength, NormalStrength);
		const auto& NormalAxes = List(Child(Normal, TEXT("extras")), TEXT("scaleXY"));
		double NormalX, NormalY;
		if (NormalAxes.Num() == 2 && NormalAxes[0]->TryGetNumber(NormalX) && NormalAxes[1]->TryGetNumber(NormalY))
			Look.NormalScale = FVector2f(NormalX, NormalY);
		Look.GlowPicture = PictureOf(In, TEXT("emissiveTexture"));
		const FJson Baked = Child(Child(In, TEXT("extras")), TEXT("light"));
		Look.BakedPicture = (int32)Number(Baked, TEXT("index"), -1);
		Look.BakedGain = Number(Baked, TEXT("gain"), 0);
		return Look;
	}

	// glTF names a picture through a texture, which pairs an image with the way it repeats.
	void ReadPictures(const FJson& Root, TArray<FGlbPicture>& Out)
	{
		const TArray<TSharedPtr<FJsonValue>>& Images = List(Root, TEXT("images")), & Samplers = List(Root, TEXT("samplers"));
		const auto Wrap = [](const FJson& Sampler, const TCHAR* Axis)
		{
			const int32 Mode = (int32)Number(Sampler, Axis, 10497);
			return Mode == 33071 ? EGlbWrap::Clamp : Mode == 33648 ? EGlbWrap::Mirror : EGlbWrap::Repeat;
		};
		for (const TSharedPtr<FJsonValue>& One : List(Root, TEXT("textures")))
		{
			const FJson Texture = One->AsObject();
			const int32 Image = (int32)Number(Texture, TEXT("source"), -1), Sampler = (int32)Number(Texture, TEXT("sampler"), -1);
			FGlbPicture& Picture = Out.AddDefaulted_GetRef();
			if (Images.IsValidIndex(Image))
			{
				// Chunks name pictures as ../pictures/NAME. Only the name is trusted.
				const FString Uri = Images[Image]->AsObject()->GetStringField(TEXT("uri"));
				Picture.Address = TEXT("pictures/") + FPaths::GetCleanFilename(Uri);
			}
			if (Samplers.IsValidIndex(Sampler))
			{
				const FJson Settings = Samplers[Sampler]->AsObject();
				Picture.Across = Wrap(Settings, TEXT("wrapS"));
				Picture.Down = Wrap(Settings, TEXT("wrapT"));
			}
		}
	}
}

bool ReadGlb(TConstArrayView<uint8> Bytes, FGlbFile& Out, FString& Why)
{
	// Twelve bytes of header, then blocks of length, name and contents: first the JSON, then the numbers.
	const auto Word = [&Bytes](int64 At) { uint32 Value; FMemory::Memcpy(&Value, Bytes.GetData() + At, 4); return Value; };
	const uint32 Magic = 0x46546c67, JsonName = 0x4e4f534a, BinaryName = 0x004e4942;
	if (Bytes.Num() < 28 || Word(0) != Magic || Word(16) != JsonName) { Why = TEXT("not a binary glTF file"); return false; }
	const int64 JsonLength = Word(12), BinaryAt = 20 + JsonLength;
	if (BinaryAt + 8 > Bytes.Num() || Word(BinaryAt + 4) != BinaryName) { Why = TEXT("no binary block"); return false; }
	const int64 BinaryLength = Word(BinaryAt);
	if (BinaryAt + 8 + BinaryLength > Bytes.Num()) { Why = TEXT("binary block cut short"); return false; }
	const TConstArrayView<uint8> Block(Bytes.GetData() + BinaryAt + 8, BinaryLength);

	const FUTF8ToTCHAR Text((const ANSICHAR*)Bytes.GetData() + 20, JsonLength);
	FJson Root;
	if (!FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(FString(Text.Length(), Text.Get())), Root) || !Root.IsValid())
	{
		Why = TEXT("unreadable JSON");
		return false;
	}
	for (const TSharedPtr<FJsonValue>& Look : List(Root, TEXT("materials"))) Out.Looks.Add(ReadLook(Look->AsObject()));
	ReadPictures(Root, Out.Pictures);
	const TArray<TSharedPtr<FJsonValue>>& Meshes = List(Root, TEXT("meshes"));
	if (!Meshes.Num()) { Why = TEXT("no mesh"); return false; }
	for (const TSharedPtr<FJsonValue>& One : List(Meshes[0]->AsObject(), TEXT("primitives")))
	{
		const FJson Primitive = One->AsObject(), Lists = Child(Primitive, TEXT("attributes"));
		FGlbPart& Part = Out.Parts.AddDefaulted_GetRef();
		Part.Look = (int32)Number(Primitive, TEXT("material"), 0);
		const bool bShape = Copy(Root, (int32)Number(Lists, TEXT("POSITION"), -1), Block, Part.Points)
			&& Copy(Root, (int32)Number(Lists, TEXT("NORMAL"), -1), Block, Part.Normals)
			&& Copy(Root, (int32)Number(Primitive, TEXT("indices"), -1), Block, Part.Corners);
		if (!bShape || Part.Normals.Num() != Part.Points.Num()) { Why = TEXT("a part does not fit the file"); return false; }
		Copy(Root, (int32)Number(Lists, TEXT("TEXCOORD_0"), -1), Block, Part.Uvs);
		Copy(Root, (int32)Number(Lists, TEXT("TEXCOORD_1"), -1), Block, Part.BakedUvs);
		Copy(Root, (int32)Number(Lists, TEXT("COLOR_0"), -1), Block, Part.Colours);
	}
	return true;
}
