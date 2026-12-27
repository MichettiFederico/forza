#include "Sur40Environment.h"
#include "Engine/DirectionalLight.h"
#include "Engine/SkyLight.h"
#include "Engine/ExponentialHeightFog.h"
#include "Components/DirectionalLightComponent.h"
#include "Components/SkyLightComponent.h"
#include "Components/ExponentialHeightFogComponent.h"
ASur40Environment::ASur40Environment() { PrimaryActorTick.bCanEverTick = true; }
void ASur40Environment::Tick(float Dt) {
 Super::Tick(Dt);
 Hour = FMath::Fmod(Hour + Dt*24.f/FMath::Max(1.f,DayLengthSeconds),24.f);
 const float Elevation = 65.f*FMath::Sin((Hour-6.f)*PI/12.f);
 const float Day = FMath::Clamp(Elevation/12.f,0.f,1.f);
 const float Wet = FMath::Clamp(Rain,0.f,1.f);
 if (Sun) {
  Sun->SetActorRotation(FRotator(-Elevation, (Hour-12.f)*15.f,0.f));
  Sun->GetLightComponent()->SetIntensity(95000.f*Day*(1.f-.8f*Wet));
 }
 if (Sky) Sky->GetLightComponent()->SetIntensity(FMath::Lerp(.08f,1.f,Day)*(1.f-.25f*Wet));
 if (Fog) Fog->GetComponent()->SetFogDensity(FMath::Lerp(.008f,.035f,Wet));
}
