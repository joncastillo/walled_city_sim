using UnrealBuildTool;

public class Kowloon : ModuleRules
{
	public Kowloon(ReadOnlyTargetRules Target) : base(Target)
	{
		PCHUsage = PCHUsageMode.UseExplicitOrSharedPCHs;
		PublicIncludePaths.Add("Kowloon");
		PublicDependencyModuleNames.AddRange(new string[] { "Core", "CoreUObject", "Engine", "InputCore", "EnhancedInput" });
		// HTTP and Json fetch and read the chunk list. The mesh and image modules turn a chunk into something to draw.
		PrivateDependencyModuleNames.AddRange(new string[] {
			"HTTP", "Json", "MeshDescription", "StaticMeshDescription", "ImageCore", "PhysicsCore", "RenderCore", "RHI", "Slate", "SlateCore"
		});
		AddEngineThirdPartyPrivateStaticDependencies(Target, "dr_libs");
	}
}
