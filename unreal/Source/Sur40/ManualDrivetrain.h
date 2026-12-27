#pragma once
#include "CoreMinimal.h"
#include "ManualDrivetrain.generated.h"

// Independent manual gearbox state, ready for integration with Chaos.
USTRUCT(BlueprintType)
struct FManualDrivetrain {
 GENERATED_BODY()
 UPROPERTY(BlueprintReadOnly) int32 Gear = 0;
 UPROPERTY(BlueprintReadOnly) float Clutch = 1.f;
 UPROPERTY(BlueprintReadOnly) bool bEngineRunning = true;
 UPROPERTY(EditAnywhere) float IdleRPM = 800.f;
 UPROPERTY(EditAnywhere) float StallRPM = 500.f;
 void SetClutch(float Pedal) { Clutch = FMath::Clamp(Pedal,0.f,1.f); }
 bool Shift(int32 RequestedGear, float SpeedKmh) {
  if (RequestedGear < -1 || RequestedGear > 6 || Clutch < .8f) return false;
  if (RequestedGear == -1 && FMath::Abs(SpeedKmh) > 3.f) return false;
  Gear = RequestedGear; return true;
 }
 void Update(float EngineRPM) { if (Gear != 0 && Clutch < .15f && EngineRPM < StallRPM) bEngineRunning = false; }
 bool Restart() { if (Gear != 0 && Clutch < .8f) return false; bEngineRunning = true; return true; }
};
