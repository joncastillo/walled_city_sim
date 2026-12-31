"""Makes the two materials of the falling water in Content/Surfaces (Source/Kowloon/Sky/FallingWater.cpp).

    UnrealEditor-Cmd.exe Kowloon.uproject -run=pythonscript -script=Tools/make_water.py

Both are unlit, as in the web game: the code gives them the colour of the light where they hang.
"""
import unreal

FOLDER = '/Game/Surfaces'
graph = unreal.MaterialEditingLibrary
P = unreal.MaterialProperty


def wire(a, a_pin, b, b_pin):
    if not graph.connect_material_expressions(a, a_pin, b, b_pin):
        raise RuntimeError('No wire from "%s" of %s to "%s" of %s' % (a_pin, a.get_name(), b_pin, b.get_name()))


def water(name, code, inputs, instanced):
    path = FOLDER + '/' + name
    if unreal.EditorAssetLibrary.does_asset_exist(path):
        unreal.EditorAssetLibrary.delete_asset(path)
    material = unreal.AssetToolsHelpers.get_asset_tools().create_asset(name, FOLDER, unreal.Material, unreal.MaterialFactoryNew())
    material.set_editor_property('blend_mode', unreal.BlendMode.BLEND_TRANSLUCENT)
    material.set_editor_property('shading_model', unreal.MaterialShadingModel.MSM_UNLIT)
    material.set_editor_property('two_sided', True)
    if instanced:
        material.set_editor_property('used_with_instanced_static_meshes', True)
    made = {}
    for row, (pin, (kind, source_pin, settings)) in enumerate(inputs.items()):
        node = made[pin] = graph.create_material_expression(material, kind, -800, 150 * row)
        for key, value in settings.items():
            node.set_editor_property(key, value)
    custom = graph.create_material_expression(material, unreal.MaterialExpressionCustom, -400, 0)
    pins = []
    for pin in inputs:
        entry = unreal.CustomInput()
        entry.set_editor_property('input_name', pin)
        pins.append(entry)
    custom.set_editor_property('inputs', pins)
    custom.set_editor_property('output_type', unreal.CustomMaterialOutputType.CMOT_FLOAT4)
    custom.set_editor_property('code', code)
    for pin, (_, source_pin, _) in inputs.items():
        wire(made[pin], source_pin, custom, pin)
    for channels, to in (('rgb', P.MP_EMISSIVE_COLOR), ('a', P.MP_OPACITY)):
        mask = graph.create_material_expression(material, unreal.MaterialExpressionComponentMask, -150, 200 * len(channels))
        for channel in 'rgba':
            mask.set_editor_property(channel, channel in channels)
        wire(custom, '', mask, '')
        if not graph.connect_material_property(mask, '', to):
            raise RuntimeError('No wire to ' + str(to))
    graph.recompile_material(material)
    unreal.EditorAssetLibrary.save_asset(path)
    unreal.log('Made ' + path)


# Water is seen by its rim and one glint, and the middle stays clear (waterFilm in components/weather/drip).
water('M_FallingDrop', '''
float3 dn = normalize(Facing), dv = normalize(Toward);
float rim = Rim * pow(1.0 - abs(dot(dn, dv)), 1.6);
float3 lamp = normalize(mul(float3(-.35, .75, -.55), (float3x3)ResolvedView.ViewToTranslatedWorld));
float glint = Rim * pow(max(0.0, dot(reflect(-dv, dn), lamp)), 24.0);
float shown = lerp(1.0, .3 + 1.9 * rim, Rim);
return float4(Colour * (.55 + 1.3 * rim + 2.5 * glint), min(1.0, Solid * shown + glint) * Edge);
''', {
    'Facing': (unreal.MaterialExpressionVertexNormalWS, '', {}),
    'Toward': (unreal.MaterialExpressionCameraVectorWS, '', {}),
    'Colour': (unreal.MaterialExpressionPerInstanceCustomData3Vector, '', {'data_index': 0}),
    'Solid': (unreal.MaterialExpressionPerInstanceCustomData, '', {'data_index': 3}),
    'Edge': (unreal.MaterialExpressionVertexColor, 'A', {}),
    'Rim': (unreal.MaterialExpressionScalarParameter, '', {'parameter_name': 'Rim', 'default_value': 1.0}),
}, True)

water('M_WaterCurtain', '''
float strand = Texture2DSample(Strands, StrandsSampler, At + float2(0, Slide)).a;
return float4(Colour, Solid * strand * Edge);
''', {
    'Strands': (unreal.MaterialExpressionTextureObjectParameter, '', {'parameter_name': 'Strands',
        'texture': unreal.load_asset('/Engine/EngineResources/WhiteSquareTexture'), 'sampler_type': unreal.MaterialSamplerType.SAMPLERTYPE_LINEAR_COLOR}),
    'At': (unreal.MaterialExpressionTextureCoordinate, '', {}),
    'Edge': (unreal.MaterialExpressionVertexColor, 'A', {}),
    'Colour': (unreal.MaterialExpressionVectorParameter, '', {'parameter_name': 'Colour', 'default_value': unreal.LinearColor(1, 1, 1, 1)}),
    'Solid': (unreal.MaterialExpressionScalarParameter, '', {'parameter_name': 'Solid', 'default_value': 0.5}),
    'Slide': (unreal.MaterialExpressionScalarParameter, '', {'parameter_name': 'Slide', 'default_value': 0.0}),
}, False)
