#include "Sur40HUD.h"
#include "Sur40Vehicle.h"
#include "Engine/Canvas.h"
#include "GameFramework/PlayerController.h"

void ASur40HUD::DrawHUD() {
 Super::DrawHUD();
 const auto* Vehicle = PlayerOwner ? Cast<ASur40Vehicle>(PlayerOwner->GetPawn()) : nullptr;
 if (!Canvas || !Vehicle) return;
 const FSur40Telemetry& T = Vehicle->Telemetry;
 const float S = FMath::Min(Canvas->SizeX / 800.f, Canvas->SizeY / 540.f);
 const float X = Canvas->SizeX - 302.f*S;
 const float Y = Canvas->SizeY - 126.f*S;
 const FLinearColor Accent(.16f,.88f,.76f);
 const FLinearColor Warning(1.f,.46f,.08f);
 const FLinearColor Track(.09f,.13f,.16f);
 const FLinearColor RevColor = T.RPM >= .9f*AmarokManual::Redline ? Warning : Accent;
 const FString Gear = T.Gear < 0 ? FString(TEXT("R")) : T.Gear == 0 ? FString(TEXT("N")) : FString::FromInt(T.Gear);
 DrawRect(FLinearColor(.006f,.013f,.024f,.88f),X,Y,286*S,110*S);
 DrawText(FString::Printf(TEXT("%03d"),FMath::RoundToInt(FMath::Abs(T.SpeedKmh))),
          FLinearColor::White,X+12*S,Y+5*S,nullptr,2.5f*S);
 DrawText(TEXT("km/h"),Accent,X+86*S,Y+21*S,nullptr,S);
 DrawText(TEXT("MARCHA"),FLinearColor::White,X+172*S,Y+21*S,nullptr,S);
 DrawText(Gear,Accent,X+246*S,Y+5*S,nullptr,2.5f*S);
 DrawText(FString::Printf(TEXT("%d RPM"),FMath::RoundToInt(T.RPM)),RevColor,X+12*S,Y+45*S,nullptr,S);
 DrawRect(Track,X+96*S,Y+49*S,174*S,6*S);
 DrawRect(RevColor,X+96*S,Y+49*S,174*S*FMath::Clamp(T.RPM/AmarokManual::Redline,0.f,1.f),6*S);
 DrawText(TEXT("EMBRAGUE"),FLinearColor::White,X+12*S,Y+64*S,nullptr,S);
 DrawRect(Track,X+96*S,Y+68*S,174*S,6*S);
 DrawRect(Accent,X+96*S,Y+68*S,174*S*T.Clutch,6*S);
 DrawRect(FLinearColor::White,X+(96+174*AmarokManual::ReleasePoint)*S,Y+66*S,S,10*S);
 if (!T.bEngineRunning)
  DrawText(TEXT("Motor parado · Embrague + R / B"),Warning,X+12*S,Y+86*S,nullptr,S);
 else if (!Vehicle->ShiftHint.IsEmpty())
  DrawText(Vehicle->ShiftHint,Warning,X+12*S,Y+86*S,nullptr,S);
 else
  DrawText(TEXT("Shift / LB + Q E / X Y"),FLinearColor::White,X+12*S,Y+86*S,nullptr,S);
}
