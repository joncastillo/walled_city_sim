#include "Play/CityText.h"
#include "World/ChunkList.h"
#include "Dom/JsonObject.h"
#include "Serialization/JsonReader.h"
#include "Serialization/JsonSerializer.h"

namespace
{
	using FEntry = TSharedPtr<FJsonObject>;

	FEntry Read(const TArray<uint8>& Bytes)
	{
		if (Bytes.IsEmpty() || Bytes.Num() > 256 * 1024) return nullptr;
		const FUTF8ToTCHAR Data(reinterpret_cast<const ANSICHAR*>(Bytes.GetData()), Bytes.Num());
		FEntry Result;
		if (!FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(FString(Data.Length(), Data.Get())), Result)) return nullptr;
		return Result;
	}

	FString Words(const FEntry& Item, const TCHAR* Key, int32 Limit = 1000)
	{
		FString Value;
		if (Item.IsValid()) Item->TryGetStringField(Key, Value);
		return Value.TrimStartAndEnd().Left(Limit);
	}

	TArray<FEntry> Rows(const FEntry& Root, const TCHAR* Key, int32 Limit)
	{
		TArray<FEntry> Items;
		const TArray<TSharedPtr<FJsonValue>>* Values = nullptr;
		if (Root.IsValid() && Root->TryGetArrayField(Key, Values))
		{
			for (const auto& Value : *Values)
			{
				const FEntry* Item = nullptr;
				if (Value->TryGetObject(Item) && Item->IsValid()) Items.Add(*Item);
				if (Items.Num() >= Limit) break;
			}
		}
		return Items;
	}
}

FString CityText::News(const TArray<uint8>& Bytes)
{
	TArray<FString> Articles;
	for (const auto& Note : Rows(Read(Bytes), TEXT("notes"), 6))
	{
		const FString Heading = Words(Note, TEXT("title"), 100), Text = Words(Note, TEXT("text"), 1600);
		if (!Heading.IsEmpty() && !Text.IsEmpty()) Articles.Add(Heading + TEXT("\n") + Text);
	}
	return FString::Join(Articles, TEXT("\n\n"));
}

FString CityText::Activity(const TArray<uint8>& Bytes)
{
	const FEntry Root = Read(Bytes);
	int32 Agents = 0;
	if (!Root || !Root->TryGetNumberField(TEXT("agents"), Agents) || Agents < 0) return {};
	TArray<FString> Lines;
	Lines.Add(Agents == 1 ? TEXT("One helper is working now.") : FString::Printf(TEXT("%d helpers are working now."), Agents));
	for (const auto& Report : Rows(Root, TEXT("reports"), 5))
	{
		const FString Who = Words(Report, TEXT("source"), 80), Task = Words(Report, TEXT("doing"), 240);
		if (Who.IsEmpty() || Task.IsEmpty()) continue;
		bool bDone = false;
		Report->TryGetBoolField(TEXT("done"), bDone);
		Lines.Add(Who + (bDone ? TEXT("  /  Finished\n") : TEXT("  /  In progress\n")) + Task);
	}
	return FString::Join(Lines, TEXT("\n\n"));
}

CityText::FArticle CityText::Details(const FChunkObject& Object, const TArray<uint8>& Bytes)
{
	const FEntry Root = Read(Bytes);
	FString Title = Words(Root, TEXT("title"), 140);
	if (Title.IsEmpty()) Title = Object.Title;
	if (Title.IsEmpty()) Title = Object.Id.Replace(TEXT("-"), TEXT(" ")).Replace(TEXT("_"), TEXT(" "));
	TArray<FString> Paragraphs, Names;
	const FString About = Words(Root, TEXT("description"), 1600);
	if (!About.IsEmpty()) Paragraphs.Add(About);
	bool bSpoken = false;
	for (const TCHAR* Field : { TEXT("triggered"), TEXT("narrations") })
	{
		for (const auto& Line : Rows(Root, Field, 10))
		{
			const FString Text = Words(Line, TEXT("text"));
			if (Text.IsEmpty()) continue;
			Paragraphs.AddUnique(Text);
			bSpoken = true;
		}
	}
	if (!bSpoken && !Object.Caption.IsEmpty()) Paragraphs.AddUnique(Object.Caption);
	if (Paragraphs.IsEmpty()) Paragraphs.Add(Root ? TEXT("No description has been recorded yet.") : TEXT("No caption is available offline."));
	for (const auto& Contributor : Rows(Root, TEXT("contributors"), 30))
	{
		const FString Name = Words(Contributor, TEXT("shown"), 70);
		if (!Name.IsEmpty()) Names.AddUnique(Name);
	}
	if (Names.Num()) Paragraphs.Add(TEXT("Contributors\n") + FString::Join(Names, TEXT(", ")));
	return { MoveTemp(Title), FString::Join(Paragraphs, TEXT("\n\n")) };
}
