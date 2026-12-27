#pragma once
#include "CoreMinimal.h"
#include "ChaosWheeledVehicleMovementComponent.h"

// Initial simulation calibration, not a certified factory specification.
// Manual gearbox is a gameplay adaptation of the V6 configuration.
namespace AmarokPowertrain {
 inline void Configure(UChaosWheeledVehicleMovementComponent& Move) {
  Move.EngineSetup.MaxTorque = 580.f;
  Move.EngineSetup.MaxRPM = 4600.f;
  Move.EngineSetup.EngineIdleRPM = 800.f;
  auto* Curve = Move.EngineSetup.TorqueCurve.GetRichCurve();
  Curve->Reset();
  Curve->AddKey(800.f,.40f);
  Curve->AddKey(1200.f,.72f);
  Curve->AddKey(1500.f,1.f);
  Curve->AddKey(2500.f,1.f);
  Curve->AddKey(3250.f,.88f);
  Curve->AddKey(4000.f,.68f);
  Curve->AddKey(4600.f,.35f);
  Move.TransmissionSetup.bUseAutomaticGears = false;
  Move.TransmissionSetup.FinalRatio = 3.73f;
  Move.TransmissionSetup.ForwardGearRatios = {4.46f,2.61f,1.72f,1.25f,1.f,.78f};
  Move.TransmissionSetup.ReverseGearRatios = {4.0f};
  Move.TransmissionSetup.GearChangeTime = .25f;
  Move.DifferentialSetup.DifferentialType = EVehicleDifferential::AllWheelDrive;
  Move.DifferentialSetup.FrontRearSplit = .60f;
 }
}
