#pragma once
#include "CoreMinimal.h"
#include "ChaosVehicleWheel.h"
#include "AmarokWheel.generated.h"

UCLASS()
class SUR40_API UAmarokFrontWheel : public UChaosVehicleWheel {
 GENERATED_BODY()
public:
 UAmarokFrontWheel();
};
UCLASS()
class SUR40_API UAmarokRearWheel : public UChaosVehicleWheel {
 GENERATED_BODY()
public:
 UAmarokRearWheel();
};
