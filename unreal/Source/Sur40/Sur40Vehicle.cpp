#include "Sur40Vehicle.h"
#include "AmarokPowertrain.h"
#include "AmarokWheel.h"
#include "ChaosWheeledVehicleMovementComponent.h"
#include "Camera/CameraComponent.h"
#include "GameFramework/SpringArmComponent.h"
#include "Components/InputComponent.h"

ASur40Vehicle::ASur40Vehicle() {
 PrimaryActorTick.bCanEverTick = true;
 if (auto* Move = Cast<UChaosWheeledVehicleMovementComponent>(GetVehicleMovementComponent())) {
  AmarokPowertrain::Configure(*Move);
  Move->bReverseAsBrake = false;
  Move->bThrottleAsBrake = false;
  Move->WheelSetups.SetNum(4);
  const FName Bones[] = {TEXT("wheel_fl"),TEXT("wheel_fr"),TEXT("wheel_rl"),TEXT("wheel_rr")};
  for (int32 I=0; I<4; ++I) {
   Move->WheelSetups[I].BoneName = Bones[I];
   Move->WheelSetups[I].WheelClass = I<2 ? UAmarokFrontWheel::StaticClass() : UAmarokRearWheel::StaticClass();
  }
 }
 ChaseArm = CreateDefaultSubobject<USpringArmComponent>(TEXT("ChaseArm"));
 ChaseArm->SetupAttachment(GetRootComponent());
 ChaseArm->TargetArmLength = 650.f;
 ChaseArm->SetRelativeLocation(FVector(0,0,180));
 ChaseArm->SetRelativeRotation(FRotator(-12,0,0));
 ChaseArm->bEnableCameraLag = true;
 ChaseCamera = CreateDefaultSubobject<UCameraComponent>(TEXT("ChaseCamera"));
 ChaseCamera->SetupAttachment(ChaseArm, USpringArmComponent::SocketName);
 CabinCamera = CreateDefaultSubobject<UCameraComponent>(TEXT("CabinCamera"));
 CabinCamera->SetupAttachment(GetRootComponent());
 CabinCamera->SetRelativeLocation(FVector(35,-36,145));
 CabinCamera->SetAutoActivate(false);
 AutoPossessPlayer = EAutoReceiveInput::Player0;
}
void ASur40Vehicle::SetupPlayerInputComponent(UInputComponent* Input) {
 Super::SetupPlayerInputComponent(Input);
 Input->BindAxis("Throttle",this,&ASur40Vehicle::SetThrottle);
 Input->BindAxis("Brake",this,&ASur40Vehicle::SetBrake);
 Input->BindAxis("Steering",this,&ASur40Vehicle::SetSteering);
 Input->BindAxis("Clutch",this,&ASur40Vehicle::SetClutch);
 Input->BindAction("GearUp",IE_Pressed,this,&ASur40Vehicle::GearUp);
 Input->BindAction("GearDown",IE_Pressed,this,&ASur40Vehicle::GearDown);
 Input->BindAction("RestartEngine",IE_Pressed,this,&ASur40Vehicle::RestartEngine);
 Input->BindAction("ToggleCamera",IE_Pressed,this,&ASur40Vehicle::ToggleCamera);
}
void ASur40Vehicle::SetThrottle(float V) { Throttle = FMath::Clamp(V,0.f,1.f); }
void ASur40Vehicle::SetBrake(float V) { GetVehicleMovementComponent()->SetBrakeInput(FMath::Clamp(V,0.f,1.f)); }
void ASur40Vehicle::SetSteering(float V) { SteeringInputValue = FMath::Clamp(V,-1.f,1.f); GetVehicleMovementComponent()->SetSteeringInput(SteeringInputValue); }
void ASur40Vehicle::SetClutch(float V) { Manual.SetClutch(V); }
void ASur40Vehicle::ApplyGear(int32 Gear) {
 auto* Move = GetVehicleMovementComponent();
 using AmarokManual::ShiftResult;
 switch (AmarokManual::Check(Gear, Move->GetForwardSpeed() * .036f, Manual.Clutch)) {
  case ShiftResult::Accepted:
   Manual.Gear = Gear;
   ShiftHint.Reset();
   return;
  case ShiftResult::Clutch: ShiftHint = TEXT("Pisá el embrague"); break;
  case ShiftResult::Direction: ShiftHint = TEXT("Frená antes de cambiar de sentido"); break;
  case ShiftResult::Overrev: ShiftHint = TEXT("Rebaje bloqueado por exceso de RPM"); break;
  case ShiftResult::Range: return;
 }
 HintSeconds = 1.6f;
}
void ASur40Vehicle::GearUp() { ApplyGear(Manual.Gear+1); }
void ASur40Vehicle::GearDown() { ApplyGear(Manual.Gear-1); }
void ASur40Vehicle::RestartEngine() { if (!Manual.bEngineRunning && Manual.Restart()) ShiftHint.Reset(); }
void ASur40Vehicle::ToggleCamera() {
 const bool bCabin = !CabinCamera->IsActive();
 CabinCamera->SetActive(bCabin);
 ChaseCamera->SetActive(!bCabin);
}
void ASur40Vehicle::Tick(float DeltaSeconds) {
 Super::Tick(DeltaSeconds);
 auto* Move = GetVehicleMovementComponent();
 auto* Wheeled = Cast<UChaosWheeledVehicleMovementComponent>(Move);
 if (!Wheeled) return;
 const float Speed = Move->GetForwardSpeed() * .036f;
 if (Manual.bEngineRunning && AmarokManual::Stall(Manual.LowSpeedSeconds, DeltaSeconds,
     Manual.Gear, Speed, Manual.Clutch, Throttle, Manual.StallRPM)) {
  Manual.bEngineRunning = false;
 }
 const int32 Target = AmarokManual::DriveGear(Manual.Gear, Manual.Clutch, Manual.bEngineRunning);
 if (Target != AppliedGear) {
  Move->SetTargetGear(Target, true);
  AppliedGear = Target;
 }
 const float Grip = FMath::Clamp(1.f - Manual.Clutch / AmarokManual::ReleasePoint, 0.f, 1.f);
 Move->SetThrottleInput(Manual.bEngineRunning ? Throttle * (Target ? Grip : 1.f) : 0.f);
 Telemetry.SpeedKmh = Speed;
 Telemetry.RPM = Manual.bEngineRunning ? Wheeled->GetEngineRotationSpeed() : 0.f;
 Telemetry.Gear = Manual.Gear;
 Telemetry.Clutch = Manual.Clutch;
 Telemetry.Steering = SteeringInputValue;
 Telemetry.bEngineRunning = Manual.bEngineRunning;
 if (HintSeconds > 0.f && (HintSeconds -= DeltaSeconds) <= 0.f) ShiftHint.Reset();
}
