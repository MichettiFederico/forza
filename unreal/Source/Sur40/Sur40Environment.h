#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "Sur40Environment.generated.h"
class ADirectionalLight;
class ASkyLight;
class AExponentialHeightFog;
UCLASS()
class SUR40_API ASur40Environment : public AActor {
 GENERATED_BODY()
public:
 ASur40Environment();
 virtual void Tick(float DeltaSeconds) override;
 UPROPERTY(EditAnywhere) TObjectPtr<ADirectionalLight> Sun;
 UPROPERTY(EditAnywhere) TObjectPtr<ASkyLight> Sky;
 UPROPERTY(EditAnywhere) TObjectPtr<AExponentialHeightFog> Fog;
 UPROPERTY(EditAnywhere, BlueprintReadWrite) float Hour = 15.f;
 UPROPERTY(EditAnywhere, BlueprintReadWrite) float Rain = 0.f;
 UPROPERTY(EditAnywhere) float DayLengthSeconds = 3600.f;
};
