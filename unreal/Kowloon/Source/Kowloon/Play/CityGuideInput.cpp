#include "Play/CityGuide.h"
#include "Play/KowloonWalker.h"
#include "Sky/KowloonSky.h"
#include "World/ChunkStreamer.h"
#include "GameFramework/PlayerController.h"
#include "HAL/PlatformProcess.h"
#include "PlatformHttp.h"
#include "Widgets/Input/SButton.h"
#include "Widgets/Layout/SScrollBox.h"
#include "Widgets/Text/STextBlock.h"

void SCityGuide::CheckShortcuts()
{
	if (Page != EPage::Closed || !Controller.IsValid()) return;
	const auto Pressed = [this](FKey Key) { return Controller->WasInputKeyJustPressed(Key); };
	if (Pressed(EKeys::Tab) || Pressed(EKeys::Escape) || Pressed(EKeys::Gamepad_Special_Right)) Show(EPage::Settings);
	else if (Pressed(EKeys::N) || Pressed(EKeys::Gamepad_Special_Left)) Show(EPage::News);
	else if (Pressed(EKeys::F) || Pressed(EKeys::Gamepad_RightTrigger)) Show(EPage::Inspect);
	else if (Pressed(EKeys::LeftMouseButton) || Pressed(EKeys::Gamepad_FaceButton_Bottom))
	{
		++Request;
		Interact();
	}
}

FReply SCityGuide::OnMouseButtonDown(const FGeometry&, const FPointerEvent& Event)
{
	if (Page == EPage::Inspect && Event.GetEffectingButton() == EKeys::LeftMouseButton)
	{
		Inspect(true);
		return FReply::Handled();
	}
	// A click on empty space must not leave keyboard focus on a viewport that is ignoring player input.
	if (Page != EPage::Closed) return FReply::Handled().SetUserFocus(Resume.ToSharedRef());
	return FReply::Unhandled();
}

FReply SCityGuide::OnPreviewKeyDown(const FGeometry&, const FKeyEvent& Event)
{
	if (Page == EPage::Closed || Event.IsRepeat()) return FReply::Unhandled();
	const FKey Key = Event.GetKey();
	if (Key == EKeys::Escape || Key == EKeys::Gamepad_FaceButton_Right) return Show(EPage::Closed);
	if (Key == EKeys::Gamepad_Special_Right) return Show(EPage::Settings);
	if (Key == EKeys::N || Key == EKeys::Gamepad_Special_Left) return Show(EPage::News);
	if (Key == EKeys::F || Key == EKeys::Gamepad_RightTrigger) return Show(EPage::Inspect);
	// Let Tab, arrows and the gamepad navigate the controls.
	return FReply::Unhandled();
}

void SCityGuide::Dismiss()
{
	if (Page == EPage::Closed) return;
	++Request;
	Page = EPage::Closed;
	Panel->SetVisibility(EVisibility::Collapsed);
	Marker->SetVisibility(EVisibility::Collapsed);
	if (AKowloonWalker* Pawn = Walker.Get())
	{
		Pawn->Inspect(false);
		if (bChanged) Pawn->SavePreferences();
	}
	bChanged = false;
	if (APlayerController* Player = Controller.Get())
	{
		Player->FlushPressedKeys();
		Player->SetShowMouseCursor(false);
		Player->SetInputMode(FInputModeGameOnly());
	}
}

FReply SCityGuide::Show(EPage Target)
{
	if (Target == EPage::Closed || Target == Page)
	{
		Dismiss();
		return FReply::Handled();
	}
	APlayerController* Player = Controller.Get();
	AKowloonWalker* Pawn = Walker.Get();
	if (!Player || !Pawn || !Sky.IsValid() || !Streamer.IsValid()) return FReply::Unhandled();
	if (Page == EPage::Closed)
	{
		Player->FlushPressedKeys();
		Pawn->OpenControls();
		Player->SetShowMouseCursor(true);
	}

	Page = Target;
	++Request;
	Panel->SetVisibility(EVisibility::Visible);
	Settings->SetVisibility(Page == EPage::Settings ? EVisibility::Visible : EVisibility::Collapsed);
	Foot->SetVisibility(Page == EPage::News ? EVisibility::Visible : EVisibility::Collapsed);
	InspectTools->SetVisibility(Page == EPage::Inspect ? EVisibility::Visible : EVisibility::Collapsed);
	Reports->SetVisibility(Page == EPage::News ? EVisibility::Visible : EVisibility::Collapsed);
	Marker->SetVisibility(Page == EPage::Inspect ? EVisibility::HitTestInvisible : EVisibility::Collapsed);
	Pawn->Inspect(Page == EPage::Inspect);
	Scroll->ScrollToStart();
	if (Page == EPage::Inspect) Inspect();
	if (Page == EPage::News) ReadNews();
	if (Page == EPage::Settings)
	{
		UpdateSettings();
		Article(TEXT("Settings"),
			TEXT("Walk with WASD, run with Shift and jump with Space. Press V to switch views.\n\n")
			TEXT("Click to interact. Press F or the right trigger to look closer. Press N for news."));
	}
	FInputModeUIOnly Menu;
	Menu.SetWidgetToFocus(Resume).SetLockMouseToViewportBehavior(EMouseLockMode::DoNotLock);
	Player->SetInputMode(Menu);
	return FReply::Handled();
}

void SCityGuide::Article(const FString& Title, const FString& Text)
{
	Heading->SetText(FText::FromString(Title));
	Body->SetText(FText::FromString(Text));
}

void SCityGuide::UpdateSettings()
{
	TimeOfDay->SetText(FText::FromString(Sky->IsNight() ? TEXT("Night") : TEXT("Day")));
	const FString Weather = Streamer->SceneList().Rain.IsEmpty() ? TEXT("Rain unavailable")
		: FString::Printf(TEXT("Rain   %.0f%%"), Sky->GetRain() * 100.f);
	Rain->SetText(FText::FromString(Weather));
	Exposure->SetText(FText::FromString(FString::Printf(TEXT("Exposure   %+.1f stops"), Sky->GetExposureOffset())));
	View->SetText(FText::FromString(Walker->ThirdPerson() ? TEXT("Third person") : TEXT("First person")));
	Lens->SetText(FText::FromString(FString::Printf(TEXT("Field of view   %d degrees"), Walker->FieldOfView())));
	Sensitivity->SetText(FText::FromString(FString::Printf(TEXT("Look sensitivity   %d%%"), Walker->Sensitivity())));
}

FReply SCityGuide::Handle(EControl Action)
{
	if (!Walker.IsValid() || !Sky.IsValid() || !Streamer.IsValid()) return FReply::Unhandled();
	if (Action == EControl::Refresh)
	{
		++Request;
		Scroll->ScrollToStart();
		ReadNews();
		return FReply::Handled();
	}
	if (Action == EControl::BugReport)
	{
		if (InspectedId.IsEmpty() || !Controller.IsValid()) return FReply::Handled();
		const APawn* Pawn = Controller->GetPawn();
		const FVector At = Pawn ? Pawn->GetActorLocation() : InspectedPoint;
		const FString Url = FString::Printf(
			TEXT("https://kowloon.joncastillo.dev/play?report=unreal&object=%s&x=%.2f&y=%.2f&z=%.2f&tx=%.2f&ty=%.2f&tz=%.2f"),
			*FPlatformHttp::UrlEncode(InspectedId), At.X / 100, At.Z / 100, At.Y / 100,
			InspectedPoint.X / 100, InspectedPoint.Z / 100, InspectedPoint.Y / 100);
		FPlatformProcess::LaunchURL(*Url, nullptr, nullptr);
		return FReply::Handled();
	}
	if (Action == EControl::Website)
	{
		FPlatformProcess::LaunchURL(TEXT("https://kowloon.joncastillo.dev/"), nullptr, nullptr);
		return FReply::Handled();
	}
	switch (Action)
	{
	case EControl::Time: Sky->SetNight(!Sky->IsNight()); break;
	case EControl::Rain:
		Sky->SetRain(Streamer->SceneList(), Sky->GetRain() >= 1.f ? 0.f : Sky->GetRain() + .25f);
		break;
	case EControl::Darker: Sky->SetExposureOffset(Sky->GetExposureOffset() - .5f); break;
	case EControl::Brighter: Sky->SetExposureOffset(Sky->GetExposureOffset() + .5f); break;
	case EControl::View: Walker->ChangeView(); break;
	case EControl::Narrow: Walker->SetLens(Walker->FieldOfView() - 5); break;
	case EControl::Wide: Walker->SetLens(Walker->FieldOfView() + 5); break;
	case EControl::Slow: Walker->SetSensitivity(Walker->Sensitivity() - 25); break;
	case EControl::Fast: Walker->SetSensitivity(Walker->Sensitivity() + 25); break;
	case EControl::Reset:
		if (!Walker->ThirdPerson()) Walker->ChangeView();
		Sky->SetExposureOffset(0.f);
		Walker->SetLens(80);
		Walker->SetSensitivity(100);
		break;
	default: return FReply::Unhandled();
	}
	if (Action != EControl::Time && Action != EControl::Rain && Action != EControl::Darker && Action != EControl::Brighter)
		bChanged = true;
	UpdateSettings();
	return FReply::Handled();
}
