#include "Sky/FallingWater.h"
#include "Kowloon.h"
#include "Components/InstancedStaticMeshComponent.h"
#include "Components/StaticMeshComponent.h"
#include "Engine/StaticMesh.h"
#include "Engine/Texture2D.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "MeshDescription.h"
#include "World/ChunkList.h"
#include "World/ChunkMesh.h"
#include "World/GlbFile.h"

namespace
{
	constexpr float Gravity = 9.81f;
	constexpr float BeadRadius = .008f;
	// The waterfall's numbers, as in curtain.ts.
	constexpr float CurtainStarts = .3f, CurtainFull = .85f, CurtainPush = .14f, CurtainWide = .5f, CurtainTall = .4f;
	constexpr int32 CurtainRows = 24, CurtainPicture = 256, SprayDrops = 60;
	const FTransform Hidden(FQuat::Identity, FVector::ZeroVector, FVector::ZeroVector);

	FTransform At(const FVector& Ground, float X, float Y, float Up, const FVector& Scale)
	{
		return FTransform(FQuat::Identity, Ground + 100. * FVector(X, Y, Up), Scale);
	}

	// Builds a shape given in the web game's metres, with Y up.
	UStaticMesh* Shape(UObject* Owner, FGlbPart&& Part, UMaterialInterface* Surface)
	{
		FGlbFile File;
		File.Looks.AddDefaulted_GetRef().bNoCollision = true;
		File.Parts.Add(MoveTemp(Part));
		const TSharedPtr<FMeshDescription> Laid = ChunkMesh::Describe(File);
		return ChunkMesh::Build(Owner, *Laid, File, {}, { Surface });
	}

	// A falling drop: round below, drawn to a neck above.
	FGlbPart BeadShape()
	{
		const FVector2f Profile[] = { { 0, -1 }, { .5f, -.9f }, { .84f, -.6f }, { 1, -.15f }, { .9f, .3f }, { .6f, .75f }, { .3f, 1.2f }, { .12f, 1.65f }, { 0, 2 } };
		constexpr int32 Sides = 14, Count = UE_ARRAY_COUNT(Profile);
		FGlbPart Part;
		for (int32 Side = 0; Side <= Sides; Side++) for (int32 i = 0; i < Count; i++)
		{
			const float Angle = Side * UE_TWO_PI / Sides, S = FMath::Sin(Angle), C = FMath::Cos(Angle);
			const FVector2f Along = Profile[FMath::Min(i + 1, Count - 1)] - Profile[FMath::Max(i - 1, 0)];
			Part.Points.Add(BeadRadius * FVector3f(Profile[i].X * S, Profile[i].Y, Profile[i].X * C));
			Part.Normals.Add(FVector3f(Along.Y * S, -Along.X, Along.Y * C).GetSafeNormal());
			Part.Uvs.Add(FVector2f(float(Side) / Sides, float(i) / Count));
			if (Side == Sides || i == Count - 1) continue;
			const uint32 A = Side * Count + i, B = A + Count;
			Part.Corners.Append({ A, B, A + 1, B, B + 1, A + 1 });
		}
		return Part;
	}

	// The ripple where a drop lands, one metre across its radius.
	FGlbPart RingShape()
	{
		constexpr int32 Sides = 32;
		FGlbPart Part;
		for (int32 Side = 0; Side <= Sides; Side++) for (const float Radius : { .93f, 1.f })
		{
			const float Angle = Side * UE_TWO_PI / Sides;
			Part.Points.Add(Radius * FVector3f(FMath::Cos(Angle), 0, FMath::Sin(Angle)));
			Part.Normals.Add(FVector3f(0, 1, 0));
			Part.Uvs.Add(FVector2f(float(Side) / Sides, Radius));
			if (Side == Sides || Radius < 1.f) continue;
			const uint32 A = Side * 2;
			Part.Corners.Append({ A, A + 2, A + 1, A + 1, A + 2, A + 3 });
		}
		return Part;
	}

	// A flat streak one metre long and wide, standing on its head and fading to its tail.
	FGlbPart StreakShape()
	{
		FGlbPart Part;
		for (const float Up : { 0.f, 1.f }) for (const float Side : { -.5f, .5f })
		{
			Part.Points.Add(FVector3f(Side, Up, 0));
			Part.Normals.Add(FVector3f(0, 0, 1));
			Part.Uvs.Add(FVector2f(Side + .5f, Up));
			Part.Colours.Add(FVector4f(1, 1, 1, Up > 0.f ? .12f : 1.f));
		}
		Part.Corners = { 0, 1, 2, 2, 1, 3 };
		return Part;
	}

	// Smooth noise from 0 to 1 that repeats after 'Across' steps one way and 'Down' steps the other.
	double Noise(double X, double Y, int32 Across, int32 Down)
	{
		const int32 I = FMath::FloorToInt32(X), K = FMath::FloorToInt32(Y);
		const auto Ease = [](double T) { return T * T * (3 - 2 * T); };
		const auto Read = [Across, Down](int32 P, int32 Q)
		{
			return FMath::Frac(FMath::Sin((P % Across) * 127.1 + (Q % Down) * 311.7 + Across * 17.3) * 43758.5453);
		};
		const double A = Ease(X - I), B = Ease(Y - K);
		return FMath::Lerp(FMath::Lerp(Read(I, K), Read(I + 1, K), A), FMath::Lerp(Read(I, K + 1), Read(I + 1, K + 1), A), B);
	}

	// How solid the waterfall is at each point, kept in alpha. See curtainPixels in curtain.ts.
	UTexture2D* StrandPicture(double Cover)
	{
		TArray<FColor> Pixels;
		Pixels.Reserve(CurtainPicture * CurtainPicture);
		for (int32 Y = 0; Y < CurtainPicture; Y++) for (int32 X = 0; X < CurtainPicture; X++)
		{
			const double V = double(Y) / CurtainPicture, Plain = double(X) / CurtainPicture;
			const double U = Plain + 1 + .035 * (Noise(Plain * 6, V * 3, 6, 3) - .5);
			const double Strand = .5 * Noise(U * 9, 0, 9, 1) + .3 * Noise(U * 23, 0, 23, 1) + .2 * Noise(U * 47, 0, 47, 1);
			const double Broken = .6 * Noise(U * 23, V * 5, 23, 5) + .4 * Noise(U * 47, V * 17, 47, 17);
			Pixels.Add(FColor(255, 255, 255, FMath::RoundToInt32(255 * FMath::SmoothStep(1 - Cover, 1.22 - Cover, Strand + .5 * (Broken - .5)))));
		}
		UTexture2D* Picture = UTexture2D::CreateTransient(CurtainPicture, CurtainPicture, PF_B8G8R8A8);
		void* Into = Picture->GetPlatformData()->Mips[0].BulkData.Lock(LOCK_READ_WRITE);
		FMemory::Memcpy(Into, Pixels.GetData(), Pixels.Num() * sizeof(FColor));
		Picture->GetPlatformData()->Mips[0].BulkData.Unlock();
		Picture->AddressX = Picture->AddressY = TA_Wrap;
		Picture->SRGB = false;
		Picture->UpdateResource();
		return Picture;
	}
}

static UMaterialInterface* DropMaterial()
{
	UMaterialInterface* Drop = LoadObject<UMaterialInterface>(nullptr, TEXT("/Game/Surfaces/M_FallingDrop.M_FallingDrop"));
	if (!Drop) UE_LOG(LogKowloon, Warning, TEXT("The falling water has no material. Run Tools/make_water.py."));
	return Drop;
}

void UFallingWater::DrawStreaks(TConstArrayView<FWaterStreak> Now, const FVector& Eye)
{
	if (!Streaks)
	{
		UMaterialInterface* Drop = Now.IsEmpty() ? nullptr : DropMaterial();
		if (!Drop) return;
		UMaterialInstanceDynamic* Flat = UMaterialInstanceDynamic::Create(Drop, this);
		Flat->SetScalarParameterValue(TEXT("Rim"), 0.f);
		Streaks = MakeInstances(Shape(this, StreakShape(), Flat), 0);
	}
	const int32 Before = Streaks->GetInstanceCount(), Count = FMath::Max(Before, Now.Num());
	Streaks->SetVisibility(!Now.IsEmpty());
	if (Now.IsEmpty()) return;
	TArray<FTransform> Places;
	Places.Init(Hidden, Count);
	TArray<float> Lights;
	Lights.SetNumZeroed(Count * 4);
	for (int32 i = 0; i < Now.Num(); i++)
	{
		const FWaterStreak& One = Now[i];
		const FVector Along = One.Tail - One.Head, Toward = Eye - One.Head;
		// Thinner than a pixel it would flicker, so it widens with distance.
		const double Wide = FMath::Max(.12, Toward.Length() * .0009);
		Places[i] = FTransform(FRotationMatrix::MakeFromZY(Along, Toward).ToQuat(), One.Head, FVector(Wide, 1., Along.Length()) / 100.);
		FMemory::Memcpy(&Lights[i * 4], &One.Light, 4 * sizeof(float));
	}
	if (Count > Before)
	{
		TArray<FTransform> More;
		More.Init(Hidden, Count - Before);
		Streaks->AddInstances(More, false, true);
	}
	Streaks->SetCustomData(0, Count - 1, Lights);
	Streaks->BatchUpdateInstancesTransforms(0, Places, true, true, true);
}

bool UFallingWater::Owns(const FChunkRain& Area)
{
	return !Area.Curtain.IsEmpty() || (Area.bSheltered && Area.East.IsNearlyZero() && Area.South.IsNearlyZero());
}

FVector2f UFallingWater::CurtainFlow(float Rain)
{
	const float Flow = FMath::Clamp((Rain - CurtainStarts) / (CurtainFull - CurtainStarts), 0.f, 1.f);
	return FVector2f(FMath::Min(1.f, Flow * 2.5f), FMath::SmoothStep(.25f, 1.f, Flow));
}

void UFallingWater::Clear()
{
	Leaks.Reset();
	Threads.Reset();
	Spray.Reset();
	Lip.Reset();
	if (Beads) Beads->DestroyComponent();
	if (Rings) Rings->DestroyComponent();
	for (UStaticMeshComponent* Curtain : Curtains) if (Curtain) Curtain->DestroyComponent();
	Beads = Rings = nullptr;
	Curtains.Reset();
	CurtainLooks.Reset();
}

UInstancedStaticMeshComponent* UFallingWater::MakeInstances(UStaticMesh* Mesh, int32 Count)
{
	UInstancedStaticMeshComponent* Made = NewObject<UInstancedStaticMeshComponent>(GetOwner());
	Made->SetStaticMesh(Mesh);
	Made->SetupAttachment(this);
	Made->SetCollisionEnabled(ECollisionEnabled::NoCollision);
	Made->SetCastShadow(false);
	Made->SetVisibleInRayTracing(false);
	// The colour, then how solid it is.
	Made->SetNumCustomDataFloats(4);
	Made->RegisterComponent();
	TArray<FTransform> All;
	All.Init(Hidden, Count);
	Made->AddInstances(All, false, true);
	return Made;
}

void UFallingWater::Place(const FChunkList& List, TFunctionRef<FLinearColor(const FVector&)> LightAt)
{
	Clear();
	UMaterialInterface* Drop = DropMaterial();
	if (!Drop) return;
	FRandomStream Random(730);
	Chance.Initialize(731);
	for (const FChunkRain& Area : List.Rain)
	{
		if (!Owns(Area)) continue;
		if (!Area.Curtain.IsEmpty())
		{
			PlaceCurtain(Area.Curtain, LightAt, Random);
			continue;
		}
		if (Area.Height <= 0.f || Area.Count <= 0) continue;
		const float Height = Area.Height / 100.f, Fall = FMath::Sqrt(2 * Height / Gravity);
		const FLinearColor Light = LightAt(Area.At + FVector(0, 0, .5 * Area.Height));
		if (Area.Bead == EWaterBead::Thread)
		{
			constexpr int32 Count = 16;
			for (int32 i = 0; i < Count; i++)
				Threads.Add({ Area.At, Light, Height, Fall, (i + Random.GetFraction() * .7f) / Count, .26f + Random.GetFraction() * .3f });
			continue;
		}
		FLeak& Leak = Leaks.AddDefaulted_GetRef();
		Leak.Ground = Area.At;
		Leak.Light = Light;
		Leak.Height = Height;
		Leak.Every = Area.Every;
		Leak.Age = -Area.Every * Random.GetFraction();
		Leak.bWall = Area.Bead == EWaterBead::Wall;
		Leak.bRunoff = Area.Bead == EWaterBead::Runoff;
		Leak.Fall = Fall;
		for (int32 i = 0; i < Leak.Crown.Num(); i++)
			Leak.Crown[i] = { i * .7f + Random.GetFraction(), .12f + Random.GetFraction() * .2f, .45f + Random.GetFraction() * .65f, .32f + Random.GetFraction() * .24f };
	}
	if (IsEmpty()) return;

	UMaterialInstanceDynamic* Round = UMaterialInstanceDynamic::Create(Drop, this), * Flat = UMaterialInstanceDynamic::Create(Drop, this);
	Flat->SetScalarParameterValue(TEXT("Rim"), 0.f);
	Beads = MakeInstances(Shape(this, BeadShape(), Round), Leaks.Num() * 10 + Threads.Num() + Lip.Num() + Spray.Num());
	Rings = MakeInstances(Shape(this, RingShape(), Flat), Leaks.Num());
	int32 Next = 0;
	const auto Paint = [this, &Next](const FLinearColor& Light, float Solid)
	{
		Beads->SetCustomData(Next++, MakeArrayView({ Light.R, Light.G, Light.B, Solid }));
	};
	for (const FLeak& Leak : Leaks) for (int32 i = 0; i < 10; i++) Paint(Leak.Light, Leak.bRunoff ? .5f : .56f);
	for (const FThread& Thread : Threads) Paint(Thread.Light, .5f);
	for (const FLipBead& One : Lip) Paint(One.Light, .5f);
	for (const FSpray& One : Spray) Paint(One.Light, .5f);
}

void UFallingWater::PlaceCurtain(const TArray<FVector>& Edge, TFunctionRef<FLinearColor(const FVector&)> LightAt, FRandomStream& Random)
{
	const int32 Last = Edge.Num() - 1;
	if (Last < 1) return;
	// Beads strung under the wet lip, unevenly sized and spaced.
	for (int32 i = 1; i <= Last; i++)
	{
		const double Length = FVector::Dist(Edge[i - 1], Edge[i]) / 100.;
		for (double Along = Random.GetFraction() * .03; Along < Length; Along += .022 + Random.GetFraction() * .05)
		{
			const FVector Point = FMath::Lerp(Edge[i - 1], Edge[i], Along / Length);
			const float Size = .35f + FMath::Square(Random.GetFraction()) * .85f;
			Lip.Add({ FTransform(FQuat::Identity, Point - FVector(0, 0, .6 + Size * .8), FVector(Size, Size, Size * (.8f + Random.GetFraction() * .7f))), LightAt(Point) });
		}
	}

	UMaterialInterface* Parent = LoadObject<UMaterialInterface>(nullptr, TEXT("/Game/Surfaces/M_WaterCurtain.M_WaterCurtain"));
	if (!Parent) return;
	// Work in metres from the first point of the edge, with the web game's axes.
	const FVector Origin(Edge[0].X, Edge[0].Y, 0);
	FGlbPart Ribbon;
	TArray<FVector2f> Away;
	float Along = 0.f;
	for (int32 i = 0; i <= Last; i++)
	{
		const FVector Point = (Edge[i] - Origin) / 100., Before = Edge[FMath::Max(0, i - 1)], After = Edge[FMath::Min(Last, i + 1)];
		Along += FVector::DistXY(Edge[i], Before) / 100.;
		const FVector2f Run = FVector2f(After.X - Before.X, After.Y - Before.Y).GetSafeNormal();
		Away.Add(FVector2f(-Run.Y, Run.X) * CurtainPush);
		const float Fall = FMath::Sqrt(2 * Point.Z / Gravity), Side = FMath::Min3(1.f, i / 1.5f, (Last - i) / 1.5f);
		for (int32 Row = 0; Row <= CurtainRows; Row++)
		{
			const float T = Fall * Row / CurtainRows;
			Ribbon.Points.Add(FVector3f(Point.X + Away[i].X * T, Point.Z - Gravity / 2 * T * T, Point.Y + Away[i].Y * T));
			Ribbon.Normals.Add(FVector3f(Away[i].X, 0, Away[i].Y).GetSafeNormal());
			Ribbon.Uvs.Add(FVector2f(Along / CurtainWide, -T / CurtainTall));
			Ribbon.Colours.Add(FVector4f(1, 1, 1, Side * (1 - .45f * Row / CurtainRows) * FMath::Min(1.f, (CurtainRows - Row) / 2.f)));
			if (Row == CurtainRows || i == Last) continue;
			const uint32 A = i * (CurtainRows + 1) + Row, B = A + CurtainRows + 1;
			Ribbon.Corners.Append({ A, A + 1, B, B, A + 1, B + 1 });
		}
	}
	const FVector Middle = Edge[Last / 2];
	const FLinearColor Light = LightAt(FVector(Middle.X, Middle.Y, Middle.Z / 2));
	for (const double Cover : { .4, .58 })
	{
		UMaterialInstanceDynamic* Look = UMaterialInstanceDynamic::Create(Parent, this);
		Look->SetTextureParameterValue(TEXT("Strands"), StrandPicture(Cover));
		Look->SetVectorParameterValue(TEXT("Colour"), Light * .75f);
		UStaticMeshComponent* Curtain = NewObject<UStaticMeshComponent>(GetOwner());
		FGlbPart Copy = Ribbon;
		Curtain->SetStaticMesh(Shape(this, MoveTemp(Copy), Look));
		Curtain->SetupAttachment(this);
		Curtain->SetCollisionEnabled(ECollisionEnabled::NoCollision);
		Curtain->SetCastShadow(false);
		Curtain->SetVisibleInRayTracing(false);
		Curtain->SetVisibility(false);
		Curtain->RegisterComponent();
		Curtain->SetWorldLocation(Origin);
		Curtains.Add(Curtain);
		CurtainLooks.Add(Look);
	}
	// Drops thrown up where it hits the ground.
	for (int32 n = 0; n < SprayDrops; n++)
	{
		const float Spot = Random.GetFraction() * Last;
		const int32 i = FMath::Min(FMath::FloorToInt32(Spot), Last - 1);
		const FVector Lipped = FMath::Lerp(Edge[i], Edge[i + 1], Spot - i);
		const float Fall = FMath::Sqrt(2 * Lipped.Z / 100. / Gravity), Angle = Random.GetFraction() * UE_TWO_PI, Out = .1f + Random.GetFraction() * .35f;
		Spray.Add({ FVector(Lipped.X, Lipped.Y, 0) + 100. * Fall * FVector(Away[i].X, Away[i].Y, 0), Out * FVector2f(FMath::Cos(Angle), FMath::Sin(Angle)),
			Light, .5f + Random.GetFraction() * .9f, .18f + Random.GetFraction() * .3f, Random.GetFraction() });
	}
}

void UFallingWater::Advance(float Seconds, float Rain, const FVector& Eye)
{
	if (!Beads || !Rings) return;
	const FVector Middle = Leaks.IsEmpty() ? Curtains.IsEmpty() ? Threads[0].Ground : Curtains[0]->GetComponentLocation() : Leaks.Last().Ground;
	const bool bNear = FVector::DistSquared(Eye, Middle) < FMath::Square(3500.0);
	if (bNear != bShown)
	{
		bShown = bNear;
		Beads->SetVisibility(bNear);
		Rings->SetVisibility(bNear);
	}
	const FVector2f Flow = CurtainFlow(Rain);
	for (int32 i = 0; i < Curtains.Num(); i++)
	{
		const float Strength = i % 2 ? Flow.Y : Flow.X;
		Curtains[i]->SetVisibility(bNear && Strength > .01f);
		CurtainLooks[i]->SetScalarParameterValue(TEXT("Solid"), Strength * (i % 2 ? .3f : .5f));
	}
	if (!bNear) return;
	Seconds = FMath::Min(Seconds, .1f);
	Clock = FMath::Fmod(Clock + Seconds, CurtainTall * 1000.);
	for (UMaterialInstanceDynamic* Look : CurtainLooks) Look->SetScalarParameterValue(TEXT("Slide"), FMath::Frac(Clock / CurtainTall));

	TArray<FTransform> Drops, Ripples;
	Drops.Reserve(Beads->GetInstanceCount());
	for (int32 Index = 0; Index < Leaks.Num(); Index++)
	{
		FLeak& Leak = Leaks[Index];
		// A wet wall only drips while it rains.
		if (Leak.bWall && Rain <= 0.f)
		{
			Leak.Age = -Leak.Every;
			for (int32 i = 0; i < 10; i++) Drops.Add(Hidden);
			Ripples.Add(Hidden);
			continue;
		}
		Leak.Age += Seconds;
		const float Impact = Leak.Age - Leak.Fall;
		if (Impact > .38f) Leak.Age = -Leak.Every * (.46f + Chance.GetFraction()) / (Leak.bWall ? 1 + Rain * 3 : 1);
		const float Age = Leak.Age;
		// It swells while it hangs. Falling, the eye draws it out into a short streak.
		const float Swell = FMath::Max(.35f, 1 + FMath::Min(0.f, Age) * (Leak.bRunoff ? 4.f : .7f));
		float Wide = (Leak.bRunoff ? .6f : 1.f) * (Age < 0 ? Swell : .8f), Long = Age < 0 ? Swell * 1.15f : 1 + FMath::Min(4.5f, Age * 9);
		float Up = Leak.Height - Gravity / 2 * FMath::Square(FMath::Max(0.f, Age)), Size = 1.f;
		if (Leak.bWall)
		{
			// Its bead is 3 mm and hangs by its neck.
			Size = .003f / BeadRadius;
			if (Age >= 0)
			{
				Long = 1.15f + FMath::Min(4.5f, Age * Age * 30);
				Wide = FMath::Max(.8f, 1 - Age * 2);
			}
			Up -= .006f * (Age < 0 ? Long : 1.15f);
		}
		const bool bSeen = Age > (Leak.bRunoff ? -.14f : -.9f) && Age < Leak.Fall;
		Drops.Add(bSeen ? At(Leak.Ground, 0, 0, Up, Size * FVector(Wide, Wide, Long)) : Hidden);
		for (const FThrown& One : Leak.Crown)
		{
			const float High = One.Up * Impact - Gravity / 2 * Impact * Impact;
			Drops.Add(Impact > 0 && High > 0
				? At(Leak.Ground, FMath::Cos(One.Angle) * One.Out * Impact, FMath::Sin(One.Angle) * One.Out * Impact, .012f + High, FVector(One.Size)) : Hidden);
		}
		const float Reach = .01f + FMath::Max(0.f, Impact) * (Leak.bWall ? .22f : .45f);
		Ripples.Add(Impact >= 0 ? At(Leak.Ground, 0, 0, .012f, FVector(Reach, Reach, 1)) : Hidden);
		Rings->SetCustomData(Index, MakeArrayView({ Leak.Light.R, Leak.Light.G, Leak.Light.B, FMath::Max(0.f, .21f - Impact * .56f) }));
	}
	for (const FThread& Thread : Threads)
	{
		const float Age = FMath::Frac(Clock / Thread.Fall + Thread.Phase) * Thread.Fall;
		Drops.Add(At(Thread.Ground, .004f * FMath::Sin(Thread.Phase * 40), 0, Thread.Height - Gravity / 2 * Age * Age,
			Thread.Size * FVector(1, 1, 1.5f + Age * 7)));
	}
	for (const FLipBead& One : Lip) Drops.Add(One.At);
	const int32 Thrown = FMath::CeilToInt32(Spray.Num() * (.25f * Flow.X + .75f * Flow.Y));
	for (int32 i = 0; i < Spray.Num(); i++)
	{
		const FSpray& One = Spray[i];
		const float Life = 2 * One.Up / Gravity, Age = FMath::Frac(Clock / Life + One.Phase) * Life;
		Drops.Add(i < Thrown ? At(One.Ground, One.Away.X * Age, One.Away.Y * Age, .012f + One.Up * Age - Gravity / 2 * Age * Age, FVector(One.Size)) : Hidden);
	}
	Beads->BatchUpdateInstancesTransforms(0, Drops, true, true, true);
	Rings->BatchUpdateInstancesTransforms(0, Ripples, true, true, true);
}
