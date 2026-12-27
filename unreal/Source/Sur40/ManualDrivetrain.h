#pragma once
#include "CoreMinimal.h"
#include "AmarokManual.h"
#include "ManualDrivetrain.generated.h"

USTRUCT(BlueprintType)
struct FManualDrivetrain {
 GENERATED_BODY()
 UPROPERTY(BlueprintReadOnly) int32 Gear = 0;
 UPROPERTY(BlueprintReadOnly) float Clutch = 0.f;
 UPROPERTY(BlueprintReadOnly) bool bEngineRunning = true;
 UPROPERTY(EditAnywhere) float StallRPM = 500.f;
 void SetClutch(float Pedal) { Clutch = FMath::Clamp(Pedal,0.f,1.f); }
 float LowSpeedSeconds = 0.f;
 bool Restart() {
  if (Gear != 0 && Clutch < AmarokManual::ReleasePoint) return false;
  LowSpeedSeconds = 0.f;
  bEngineRunning = true;
  return true;
 }
};
