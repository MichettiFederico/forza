#include "TandilRoad.h"
#include "Components/SplineComponent.h"
#include "Components/SplineMeshComponent.h"
ATandilRoad::ATandilRoad() {
 Centerline = CreateDefaultSubobject<USplineComponent>(TEXT("Centerline"));
 SetRootComponent(Centerline);
}
void ATandilRoad::SetCenterline(const TArray<FVector>& Points) {
 TArray<USplineMeshComponent*> Old;
 GetComponents<USplineMeshComponent>(Old);
 for (auto* Part : Old) Part->DestroyComponent();
 Centerline->ClearSplinePoints(false);
 for (const auto& P : Points) Centerline->AddSplinePoint(P,ESplineCoordinateSpace::Local,false);
 Centerline->UpdateSpline();
 if (!RoadSegment || MeshWidthCm <= 0.f) return;
 for (int32 I=0; I+1<Points.Num(); ++I) {
  auto* Part = NewObject<USplineMeshComponent>(this);
  AddInstanceComponent(Part);
  Part->SetupAttachment(Centerline);
  Part->SetStaticMesh(RoadSegment);
  Part->SetForwardAxis(ESplineMeshAxis::X,false);
  Part->SetStartScale(FVector2D(WidthCm/MeshWidthCm,1),false);
  Part->SetEndScale(FVector2D(WidthCm/MeshWidthCm,1),false);
  Part->SetStartAndEnd(Centerline->GetLocationAtSplinePoint(I,ESplineCoordinateSpace::Local),Centerline->GetTangentAtSplinePoint(I,ESplineCoordinateSpace::Local),Centerline->GetLocationAtSplinePoint(I+1,ESplineCoordinateSpace::Local),Centerline->GetTangentAtSplinePoint(I+1,ESplineCoordinateSpace::Local));
  Part->SetCollisionEnabled(ECollisionEnabled::QueryAndPhysics);
  Part->RegisterComponent();
 }
}
