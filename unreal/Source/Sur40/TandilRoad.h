#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "TandilRoad.generated.h"
class USplineComponent;
class UStaticMesh;
UCLASS()
class SUR40_API ATandilRoad : public AActor {
 GENERATED_BODY()
public:
 ATandilRoad();
 UPROPERTY(VisibleAnywhere) TObjectPtr<USplineComponent> Centerline;
 UPROPERTY(EditAnywhere) TObjectPtr<UStaticMesh> RoadSegment;
 UPROPERTY(EditAnywhere) float WidthCm = 700.f;
 UPROPERTY(EditAnywhere) float MeshWidthCm = 100.f;
 UFUNCTION(BlueprintCallable) void SetCenterline(const TArray<FVector>& Points);
};
