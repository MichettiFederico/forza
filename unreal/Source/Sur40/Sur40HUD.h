#pragma once
#include "CoreMinimal.h"
#include "GameFramework/HUD.h"
#include "Sur40HUD.generated.h"

UCLASS()
class SUR40_API ASur40HUD : public AHUD {
 GENERATED_BODY()
public:
 virtual void DrawHUD() override;
};
