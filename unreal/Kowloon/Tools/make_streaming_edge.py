"""Bake the post-process material for the optional black streaming edge."""
import unreal

FOLDER = '/Game/Surfaces'
NAME = 'M_StreamingEdge'
PATH = FOLDER + '/' + NAME
graph = unreal.MaterialEditingLibrary
material = unreal.EditorAssetLibrary.load_asset(PATH) if unreal.EditorAssetLibrary.does_asset_exist(PATH) else None
if material:
    graph.delete_all_material_expressions(material)
else:
    material = unreal.AssetToolsHelpers.get_asset_tools().create_asset(
        NAME, FOLDER, unreal.Material, unreal.MaterialFactoryNew())

material.set_editor_property('material_domain', unreal.MaterialDomain.MD_POST_PROCESS)
material.set_editor_property('blendable_location', unreal.BlendableLocation.BL_SCENE_COLOR_AFTER_TONEMAPPING)


def node(kind, x, y, **properties):
    expression = graph.create_material_expression(material, kind, x, y)
    for key, value in properties.items():
        expression.set_editor_property(key, value)
    return expression


def wire(source, target, input_pin, output_pin=''):
    if not graph.connect_material_expressions(source, output_pin, target, input_pin):
        raise RuntimeError(f'Cannot connect {source.get_name()} to {target.get_name()}.{input_pin}')


position = node(unreal.MaterialExpressionWorldPosition, -1050, 0)
camera = node(unreal.MaterialExpressionCameraPositionWS, -1050, 140)
distance = node(unreal.MaterialExpressionDistance, -800, 90)
wire(position, distance, 'A')
wire(camera, distance, 'B')

start = node(unreal.MaterialExpressionScalarParameter, -800, 230, parameter_name='FadeStart', default_value=480.0)
end = node(unreal.MaterialExpressionScalarParameter, -800, 370, parameter_name='FadeEnd', default_value=600.0)
fade = node(unreal.MaterialExpressionSmoothStep, -530, 125)
wire(start, fade, 'Min')
wire(end, fade, 'Max')
wire(distance, fade, 'Value')
remaining = node(unreal.MaterialExpressionOneMinus, -305, 125)
wire(fade, remaining, '')

scene = node(unreal.MaterialExpressionSceneTexture, -305, -90,
             scene_texture_id=unreal.SceneTextureId.PPI_POST_PROCESS_INPUT0)
masked = node(unreal.MaterialExpressionMultiply, -75, 0)
wire(scene, masked, 'A', 'Color')
wire(remaining, masked, 'B')
if not graph.connect_material_property(masked, '', unreal.MaterialProperty.MP_EMISSIVE_COLOR):
    raise RuntimeError('Cannot connect the black streaming edge to the material')

graph.recompile_material(material)
if not unreal.EditorAssetLibrary.save_asset(PATH):
    raise RuntimeError('Could not save ' + PATH)
unreal.log('Made ' + PATH)
