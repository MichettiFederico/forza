#include "Sur40GameMode.h"
#include "Sur40HUD.h"
#include "Sur40Vehicle.h"
ASur40GameMode::ASur40GameMode() {
 DefaultPawnClass = ASur40Vehicle::StaticClass();
 HUDClass = ASur40HUD::StaticClass();
}
