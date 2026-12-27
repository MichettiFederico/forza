#pragma once
#include <cmath>

// Gameplay calibration shared with Chaos. Speed is signed in km/h.
namespace AmarokManual {
 constexpr float RadiusCm = 38.16f;
 constexpr float FinalDrive = 3.73f;
 constexpr float Redline = 4600.f;
 constexpr float Reverse = 4.f;
 constexpr float Forward[] = {4.46f, 2.61f, 1.72f, 1.25f, 1.f, .78f};
 constexpr int TopGear = sizeof(Forward) / sizeof(Forward[0]);
 constexpr float ReleasePoint = .8f;

 inline float CoupledRPM(int Gear, float Speed) {
  if (Gear == 0 || Gear < -1 || Gear > TopGear) return 0.f;
  const float Ratio = Gear < 0 ? Reverse : Forward[Gear-1];
  return std::abs(Speed) * (100000.f / 60.f) * FinalDrive * Ratio / (6.2831853f * RadiusCm);
 }

 enum class ShiftResult { Accepted, Range, Clutch, Direction, Overrev };
 inline ShiftResult Check(int Gear, float Speed, float Pedal) {
  if (Gear < -1 || Gear > TopGear) return ShiftResult::Range;
  if (Pedal < ReleasePoint) return ShiftResult::Clutch;
  if ((Gear < 0 && std::abs(Speed) > 3.f) || (Gear > 0 && Speed < -3.f))
   return ShiftResult::Direction;
  if (CoupledRPM(Gear, Speed) > Redline) return ShiftResult::Overrev;
  return ShiftResult::Accepted;
 }

 inline int DriveGear(int Gear, float Pedal, bool Running) {
  return Running && Pedal < ReleasePoint ? Gear : 0;
 }

 // Chaos maintains idle speed. Estimate lugging from wheel speed instead.
 inline bool Stall(float& Seconds, float Dt, int Gear, float Speed, float Pedal,
                   float Gas, float StallRPM) {
  if (!Gear || Pedal >= .15f || CoupledRPM(Gear, Speed) >= StallRPM) {
   Seconds = 0.f;
   return false;
  }
  Seconds += Dt;
  return Seconds >= .32f + .65f * Gas;
 }
}
