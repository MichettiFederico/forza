#pragma once
#include "CoreMinimal.h"
#include "WheeledVehiclePawn.h"
#include "ManualDrivetrain.h"
#include "Sur40Telemetry.h"
#include "Sur40Vehicle.generated.h"

class USpringArmComponent;
class UCameraComponent;
UCLASS()
class SUR40_API ASur40Vehicle : public AWheeledVehiclePawn {
 GENERATED_BODY()
public:
 ASur40Vehicle();
 virtual void Tick(float DeltaSeconds) override;
 virtual void SetupPlayerInputComponent(UInputComponent* Input) override;
 UPROPERTY(BlueprintReadOnly, Category="Instruments") FSur40Telemetry Telemetry;
 UPROPERTY(BlueprintReadOnly, Category="Instruments") FString ShiftHint;
protected:
 UPROPERTY(VisibleAnywhere) TObjectPtr<USpringArmComponent> ChaseArm;
 UPROPERTY(VisibleAnywhere) TObjectPtr<UCameraComponent> ChaseCamera;
 UPROPERTY(VisibleAnywhere) TObjectPtr<UCameraComponent> CabinCamera;
 UPROPERTY(VisibleAnywhere, BlueprintReadOnly) FManualDrivetrain Manual;
private:
 float HintSeconds = 0.f;
 float SteeringInputValue = 0.f;
 int32 AppliedGear = -2;
 float Throttle = 0.f;
 void SetThrottle(float Value);
 void SetBrake(float Value);
 void SetSteering(float Value);
 void SetClutch(float Value);
 void GearUp();
 void GearDown();
 void RestartEngine();
 void ToggleCamera();
 void ApplyGear(int32 Gear);
};
