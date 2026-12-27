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
void ASur40Vehicle::SetSteering(float V) { GetVehicleMovementComponent()->SetSteeringInput(FMath::Clamp(V,-1.f,1.f)); }
void ASur40Vehicle::SetClutch(float V) { Manual.SetClutch(V); }
void ASur40Vehicle::ApplyGear(int32 Gear) {
 auto* Move = GetVehicleMovementComponent();
 if (Manual.Shift(Gear, Move->GetForwardSpeed() * .036f)) Move->SetTargetGear(Gear,true);
}
void ASur40Vehicle::GearUp() { ApplyGear(Manual.Gear+1); }
void ASur40Vehicle::GearDown() { ApplyGear(Manual.Gear-1); }
void ASur40Vehicle::RestartEngine() { Manual.Restart(); }
void ASur40Vehicle::ToggleCamera() {
 const bool bCabin = !CabinCamera->IsActive();
 CabinCamera->SetActive(bCabin);
 ChaseCamera->SetActive(!bCabin);
}
void ASur40Vehicle::Tick(float DeltaSeconds) {
 Super::Tick(DeltaSeconds);
 auto* Move = GetVehicleMovementComponent();
 Move->SetUseAutomaticGears(false);
 if (auto* Wheeled = Cast<UChaosWheeledVehicleMovementComponent>(Move)) Manual.Update(Wheeled->GetEngineRotationSpeed());
 Move->SetThrottleInput(Manual.bEngineRunning && Manual.Gear != 0 ? Throttle * (1.f-Manual.Clutch) : 0.f);
}
