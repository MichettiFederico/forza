#pragma once
#include "CoreMinimal.h"

// Local tangent-plane approximation for city-scale import.
// Unreal X east, Y south, Z up; all units centimeters.
struct FTandilGeo {
 double OriginLat = -37.3217;
 double OriginLon = -59.1332;
 double OriginHeight = 0.;
 FVector Project(double Lat, double Lon, double HeightMeters) const {
  constexpr double EarthRadius = 6378137.;
  const double Scale = EarthRadius * PI / 180.;
  return FVector((Lon-OriginLon)*Scale*FMath::Cos(OriginLat*PI/180.)*100.,
                 -(Lat-OriginLat)*Scale*100.,
                 (HeightMeters-OriginHeight)*100.);
 }
};
