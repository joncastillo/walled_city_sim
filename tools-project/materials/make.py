"""Build runtime maps for one asset or all. Usage: python tools-project/materials/make.py plank-shelf [food-can ...]"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
import pbr  # noqa: E402

ROOT = pbr.ROOT


def main(names):
    from importlib import import_module
    props = ROOT / 'components/props'
    recipes = {'plank-shelf': ('plank_shelf', 'run', ROOT / 'components/retail/plank-shelf/textures'),
               'food-can': ('food_can', 'run', ROOT / 'components/retail/goods/textures'),
               'plastic-chair': ('plastic_chair', 'run', ROOT / 'components/household/plastic-chair/textures'),
               'flour-bag': ('shop_props', 'flour_bag', props / 'flour-bag/textures'),
               'flour-floor': ('shop_props', 'flour_floor', props / 'flour-bag/textures'),
               'pulse-bag': ('pulse_bag', 'beans', props / 'pulse-bag/textures'),
               'noodle-machines': ('noodle_machines', 'run', props / 'flour-bag/textures'),
               'rice-heap': ('shop_props', 'rice', ROOT / 'components/retail/bulk/textures'),
               'fridge-enamel': ('shop_props', 'fridge_enamel', ROOT / 'components/retail/cold-case/textures'),
               'cigarette-pack': ('cigarette_pack', 'run', ROOT / 'components/retail/cigarette-case/textures'),
               'butcher-floor': ('wet_floor', 'butcher_floor', props / 'pork/textures'),
               'cotton-weave': ('cloth', 'weave', ROOT / 'components/household/cloth/textures'),
               'jute-sack': ('shop_props', 'jute_sack', props / 'sack/textures')}
    if names and names[0] == 'painted':
        mod = import_module('painted_upgrade')
        print(mod.street() if names[1:] == ['street'] else mod.run(names[1:] or None))
        return
    for name in names or recipes:
        module, fn, out = recipes[name]
        print(name, getattr(import_module(module), fn)(out))


if __name__ == '__main__':
    main(sys.argv[1:])
