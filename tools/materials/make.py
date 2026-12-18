"""Build runtime maps for one asset or all. Usage: python tools/materials/make.py plank-shelf [food-can]"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
import pbr  # noqa: E402

ROOT = pbr.ROOT


def main(names):
    from importlib import import_module
    recipes = {'plank-shelf': ('plank_shelf', ROOT / 'components/retail/plank-shelf/textures'),
               'food-can': ('food_can', ROOT / 'components/retail/goods/textures'),
               'plastic-chair': ('plastic_chair', ROOT / 'components/household/plastic-chair/textures')}
    for name in names or recipes:
        module, out = recipes[name]
        sizes = import_module(module).run(out)
        print(name, sizes)


if __name__ == '__main__':
    main(sys.argv[1:])
