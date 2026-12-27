#include "AmarokWheel.h"

UAmarokFrontWheel::UAmarokFrontWheel() {
 // Nominal 255/60 R18: unloaded radius 38.16 cm.
 WheelRadius = 38.16f;
 WheelWidth = 25.5f;
 WheelMass = 32.f;
 bAffectedBySteering = true;
 bAffectedByEngine = true;
 bAffectedByBrake = true;
 bAffectedByHandbrake = false;
 MaxSteerAngle = 34.f;
 SuspensionMaxRaise = 10.f;
 SuspensionMaxDrop = 15.f;
 SpringRate = 320.f;
 SuspensionDampingRatio = .55f;
 FrictionForceMultiplier = 1.f;
}
UAmarokRearWheel::UAmarokRearWheel() {
 WheelRadius = 38.16f;
 WheelWidth = 25.5f;
 WheelMass = 32.f;
 bAffectedBySteering = false;
 bAffectedByEngine = true;
 bAffectedByBrake = true;
 bAffectedByHandbrake = true;
 SuspensionMaxRaise = 12.f;
 SuspensionMaxDrop = 17.f;
 SpringRate = 360.f;
 SuspensionDampingRatio = .60f;
 FrictionForceMultiplier = 1.f;
}
