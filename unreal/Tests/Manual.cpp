#include "../Source/Sur40/AmarokManual.h"
#include <initializer_list>
#include <cassert>
#include <cstdio>

int main() {
 using namespace AmarokManual;
 using R = ShiftResult;
 assert(Check(-2,0,1)==R::Range && Check(7,0,1)==R::Range);
 assert(Check(1,0,.79f)==R::Clutch && Check(1,0,.8f)==R::Accepted);
 assert(Check(-1,3,1)==R::Accepted && Check(-1,3.1f,1)==R::Direction);
 assert(Check(1,-4,1)==R::Direction && Check(0,-40,1)==R::Accepted);
 assert(Check(1,50,1)==R::Overrev && Check(2,50,1)==R::Accepted);
 assert(DriveGear(2,.8f,true)==0 && DriveGear(2,.5f,true)==2);
 assert(DriveGear(-1,0,false)==0 && DriveGear(-1,0,true)==-1);
 for (int Gear=1; Gear<=TopGear; ++Gear) {
  const float Limit = Redline/CoupledRPM(Gear,1);
  assert(Check(Gear,Limit-.1f,1)==R::Accepted);
  assert(Check(Gear,Limit+.1f,1)==R::Overrev);
 }
 for (int FPS : {30,60,120}) {
  float Seconds=0;
  const float Dt=1.f/FPS;
  for(int I=0; I<FPS; ++I) {
   assert(!Stall(Seconds,Dt,0,0,0,0,500));
   assert(!Stall(Seconds,Dt,1,0,1,0,500));
   assert(!Stall(Seconds,Dt,1,10,0,0,500));
  }
  for(int I=0; I<FPS/2; ++I) assert(!Stall(Seconds,Dt,1,0,0,1,500));
  assert(!Stall(Seconds,Dt,1,8,0,1,500) && Seconds==0);
  int Frames=1;
  while (!Stall(Seconds,Dt,-1,0,0,0,500)) assert(++Frames<FPS);
  assert(Frames*Dt>=.319f && Frames*Dt<.321f+Dt);
  std::printf("%d fps: stall %.3f s\n", FPS,Frames*Dt);
 }
}
