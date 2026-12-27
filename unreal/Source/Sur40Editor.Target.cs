using UnrealBuildTool;
public class Sur40EditorTarget : TargetRules {
 public Sur40EditorTarget(TargetInfo Target) : base(Target) { Type = TargetType.Editor; DefaultBuildSettings = BuildSettingsVersion.V5; ExtraModuleNames.Add("Sur40"); }
}
