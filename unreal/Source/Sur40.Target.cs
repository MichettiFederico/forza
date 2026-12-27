using UnrealBuildTool;
public class Sur40Target : TargetRules {
 public Sur40Target(TargetInfo Target) : base(Target) { Type = TargetType.Game; DefaultBuildSettings = BuildSettingsVersion.V5; ExtraModuleNames.Add("Sur40"); }
}
