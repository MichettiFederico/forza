# Sur40 — Unreal Engine 5.6 / C++
Native migration in progress. The web edition remains on main. This branch is not yet playable or compiled.

Open Sur40.uproject with UE 5.6 and Visual Studio C++ game development tools. Generate project files and build Sur40Editor Development. Chaos Vehicles and Enhanced Input are enabled. Lumen and virtual shadows are configured; actual GPU support must be verified.

## Manual driving

The default game mode selects the vehicle and its instrument HUD. Hold Shift or LB before shifting up (E or Y) or down (Q or X). Release the clutch while applying throttle. Reverse is one step below neutral. After a stall, depress the clutch and press R or B. C or RB switches cameras.

The HUD displays selected gear even while Chaos is in neutral with the pedal depressed. Partial clutch scales throttle. Low-speed stall timing and the RPM estimate for downshift protection are gameplay approximations using nominal wheel radius and signed vehicle speed. Wheel slip and clutch temperature are not modeled by these rules.

## Verification

Run `g++ -std=c++17 -Wall -Wextra -Werror Tests/Manual.cpp -o manual && ./manual` from this directory. The standalone tests passed at simulated 30, 60 and 120 Hz. They cover selection, overspeed, direction changes, disengagement and stall timing.

Pending in UE 5.6: build the module, assign a licensed rigged skeletal mesh and physics asset, create a test map with PlayerStart and collision, check the HUD, free revs, restart and reverse on keyboard and gamepad. Verify the Tandil route against geographic and elevation data. Preserve source attribution. DLSS is optional and not integrated. Do not replace the existing download until a Windows package is validated.
