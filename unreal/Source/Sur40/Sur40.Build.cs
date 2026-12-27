using UnrealBuildTool;
public class Sur40 : ModuleRules {
 public Sur40(ReadOnlyTargetRules Target) : base(Target) { PCHUsage = PCHUsageMode.UseExplicitOrSharedPCHs; PublicDependencyModuleNames.AddRange(new string[] {"Core","CoreUObject","Engine","InputCore","EnhancedInput","ChaosVehicles"}); }
}
