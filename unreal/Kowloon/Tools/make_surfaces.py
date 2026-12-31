"""Makes the seven parent materials that chunk surfaces are built on, in Content/Surfaces.

Run it again after changing it; it replaces the old ones:
    UnrealEditor-Cmd.exe Kowloon.uproject -run=pythonscript -script=Tools/make_surfaces.py

A chunk's look sets these by name (see Source/Kowloon/World/Surfaces.cpp):
    Tint, Glow                     colours; Tint's fourth number is the opacity
    Roughness, Metalness, Cutoff   numbers
    NormalScale                    X and Y strength for the normal picture
    Unlit                          1 shows the colour as it is, whatever the light
    ColourPicture, GlowPicture, NormalPicture, RoughPicture   with HasColourPicture and so on set to 1
    BakedPicture, HasBakedPicture, BakedGain   optional diffuse lighting from the web scene, using UV1
"""
import unreal

FOLDER = '/Game/Surfaces'
WHITE = '/Engine/EngineResources/WhiteSquareTexture'
FLAT = '/Engine/EngineMaterials/DefaultNormal'
DITHER = '/Engine/Functions/Engine_MaterialFunctions02/Utility/DitherTemporalAA'
graph = unreal.MaterialEditingLibrary
P = unreal.MaterialProperty


# The editor says nothing when a wire names a pin that does not exist, so each one is checked.
def wire(a, a_pin, b, b_pin):
    if not graph.connect_material_expressions(a, a_pin, b, b_pin):
        raise RuntimeError('No wire from "%s" of %s to "%s" of %s' % (a_pin, a.get_name(), b_pin, b.get_name()))


def output(a, pin, to):
    if not graph.connect_material_property(a, pin, to):
        raise RuntimeError('No wire from "%s" of %s to %s' % (pin, a.get_name(), to))


def surface(name, blend, two_sided, water=False):
    path = FOLDER + '/' + name
    if unreal.EditorAssetLibrary.does_asset_exist(path):
        unreal.EditorAssetLibrary.delete_asset(path)
    material = unreal.AssetToolsHelpers.get_asset_tools().create_asset(name, FOLDER, unreal.Material, unreal.MaterialFactoryNew())
    material.set_editor_property('blend_mode', blend)
    material.set_editor_property('two_sided', two_sided)
    row = [0]

    def node(kind, **settings):
        row[0] += 1
        made = graph.create_material_expression(material, kind, -900 + 150 * (row[0] % 6), 120 * row[0])
        for key, value in settings.items():
            made.set_editor_property(key, value)
        return made

    def join(kind, a, b, a_pin='', b_pin=''):
        made = node(kind)
        wire(a, a_pin, made, 'A')
        wire(b, b_pin, made, 'B')
        return made

    def number(name, default):
        return node(unreal.MaterialExpressionScalarParameter, parameter_name=name, default_value=default)

    def colour(name, default):
        return node(unreal.MaterialExpressionVectorParameter, parameter_name=name, default_value=default)

    def picture(name, default, kind):
        return node(unreal.MaterialExpressionTextureSampleParameter2D, parameter_name=name,
                    texture=unreal.load_asset(default), sampler_type=kind)

    def constant(value):
        return node(unreal.MaterialExpressionConstant, r=value)

    # 'pin' of the picture where there is one, and 'without' where there is none.
    def where_pictured(sample, pin, switch, without):
        made = node(unreal.MaterialExpressionLinearInterpolate)
        wire(without, '', made, 'A')
        wire(sample, pin, made, 'B')
        wire(switch, '', made, 'Alpha')
        return made

    one = constant(1.0)
    tint = colour('Tint', unreal.LinearColor(1, 1, 1, 1))
    colour_picture = picture('ColourPicture', WHITE, unreal.MaterialSamplerType.SAMPLERTYPE_COLOR)
    has_colour = number('HasColourPicture', 0.0)
    painted = join(unreal.MaterialExpressionMultiply, tint, where_pictured(colour_picture, 'RGB', has_colour, one))
    # Vertex colours are white where a chunk has none.
    shown = join(unreal.MaterialExpressionMultiply, painted, node(unreal.MaterialExpressionVertexColor))
    opacity = join(unreal.MaterialExpressionMultiply, tint, where_pictured(colour_picture, 'A', has_colour, one), a_pin='A')

    unlit = number('Unlit', 0.0)
    has_bake = number('HasBakedPicture', 0.0)
    replace_diffuse = join(unreal.MaterialExpressionMax, unlit, has_bake)
    lit = node(unreal.MaterialExpressionOneMinus)
    wire(replace_diffuse, '', lit, '')
    output(join(unreal.MaterialExpressionMultiply, shown, lit), '', P.MP_BASE_COLOR)

    glow = colour('Glow', unreal.LinearColor(0, 0, 0, 1))
    glow_picture = picture('GlowPicture', WHITE, unreal.MaterialSamplerType.SAMPLERTYPE_COLOR)
    glowing = join(unreal.MaterialExpressionMultiply, glow, where_pictured(glow_picture, 'RGB', number('HasGlowPicture', 0.0), one))
    own_colour = join(unreal.MaterialExpressionMultiply, shown, unlit)
    bake = picture('BakedPicture', WHITE, unreal.MaterialSamplerType.SAMPLERTYPE_COLOR)
    bake_uv = node(unreal.MaterialExpressionTextureCoordinate, coordinate_index=1)
    wire(bake_uv, '', bake, 'UVs')
    scale = join(unreal.MaterialExpressionMultiply, has_bake, number('BakedGain', 0.0))
    irradiance = join(unreal.MaterialExpressionMultiply, bake, scale, a_pin='RGB')
    baked_diffuse = join(unreal.MaterialExpressionMultiply, shown, irradiance)
    emission = join(unreal.MaterialExpressionAdd, glowing, own_colour)
    output(join(unreal.MaterialExpressionAdd, emission, baked_diffuse), '', P.MP_EMISSIVE_COLOR)

    # glTF keeps roughness in the green part of this picture and metalness in the blue part.
    rough_picture = picture('RoughPicture', WHITE, unreal.MaterialSamplerType.SAMPLERTYPE_COLOR)
    has_rough = number('HasRoughPicture', 0.0)
    roughness = join(unreal.MaterialExpressionMultiply, number('Roughness', 1.0), where_pictured(rough_picture, 'G', has_rough, one))
    metalness = join(unreal.MaterialExpressionMultiply, number('Metalness', 0.0), where_pictured(rough_picture, 'B', has_rough, one))
    output(roughness, '', P.MP_ROUGHNESS)
    output(metalness, '', P.MP_METALLIC)
    if water:
        # Twice the usual reflection. Real pools carry a film of oil and dust, and a lane this dark shows little else.
        output(constant(1.0), '', P.MP_SPECULAR)

    normal_picture = picture('NormalPicture', FLAT, unreal.MaterialSamplerType.SAMPLERTYPE_NORMAL)
    flat = node(unreal.MaterialExpressionConstant3Vector, constant=unreal.LinearColor(0, 0, 1, 1))
    # glTF's normal pictures count green upwards and Unreal's downwards.
    turned = join(unreal.MaterialExpressionMultiply, normal_picture,
                  node(unreal.MaterialExpressionConstant3Vector, constant=unreal.LinearColor(1, -1, 1, 1)), a_pin='RGB')
    scale = colour('NormalScale', unreal.LinearColor(1, 1, 1, 1))
    scaled = join(unreal.MaterialExpressionMultiply, turned, scale, b_pin='RGB')
    normal = node(unreal.MaterialExpressionNormalize)
    wire(scaled, '', normal, '')
    output(where_pictured(normal, '', number('HasNormalPicture', 0.0), flat), '', P.MP_NORMAL)

    if blend == unreal.BlendMode.BLEND_TRANSLUCENT:
        material.set_editor_property('translucency_lighting_mode', unreal.TranslucencyLightingMode.TLM_SURFACE_PER_PIXEL_LIGHTING)
        output(opacity, '', P.MP_OPACITY)
    if blend == unreal.BlendMode.BLEND_MASKED:
        # Unreal cuts at a third. Shifting the opacity moves the cut to the chunk's own number.
        shift = join(unreal.MaterialExpressionSubtract, constant(1.0 / 3), number('Cutoff', 0.5))
        mask = join(unreal.MaterialExpressionAdd, opacity, shift)
        if water:
            # The picture alone says where the water lies. Dither softens its shore, and the engine smooths the dither.
            mask = node(unreal.MaterialExpressionMaterialFunctionCall)
            mask.set_material_function(unreal.load_asset(DITHER))
            wire(where_pictured(colour_picture, 'A', has_colour, one), '', mask, 'Alpha Threshold')
        output(mask, '', P.MP_OPACITY_MASK)

    graph.recompile_material(material)
    unreal.EditorAssetLibrary.save_asset(path)
    unreal.log('Made ' + path)


for blend_name, blend in (('Solid', unreal.BlendMode.BLEND_OPAQUE), ('CutOut', unreal.BlendMode.BLEND_MASKED),
                          ('Blended', unreal.BlendMode.BLEND_TRANSLUCENT)):
    surface('M_Chunk_' + blend_name, blend, False)
    surface('M_Chunk_' + blend_name + '_TwoSided', blend, True)
surface('M_Chunk_Water', unreal.BlendMode.BLEND_MASKED, False, water=True)
