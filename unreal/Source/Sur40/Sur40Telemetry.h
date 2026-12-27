#pragma once
#include "CoreMinimal.h"
#include "Sur40Telemetry.generated.h"
USTRUCT(BlueprintType)
struct FSur40Telemetry {
 GENERATED_BODY()
 UPROPERTY(BlueprintReadOnly) float SpeedKmh = 0.f;
 UPROPERTY(BlueprintReadOnly) float RPM = 0.f;
 UPROPERTY(BlueprintReadOnly) int32 Gear = 0;
 UPROPERTY(BlueprintReadOnly) float Clutch = 0.f;
 UPROPERTY(BlueprintReadOnly) float Steering = 0.f;
 UPROPERTY(BlueprintReadOnly) bool bEngineRunning = true;
};
