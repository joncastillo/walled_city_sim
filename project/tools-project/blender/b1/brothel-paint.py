# Repaints the code-drawn brothel maps with P-H3-Image through the shared ComfyUI (maps/br-*.png).
#   python tools-project/blender/b1/brothel-paint.py [name ...]
import io, os, sys
from pathlib import Path
from PIL import Image

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1] / 'textures'))
import h3

KEEP = 'Keep the same layout, scale, colours and pattern positions. Flat even light, no shadows, no objects, seamless edges. 1989 Hong Kong.'
PROMPTS = {
    'rosewood': 'old dark red Chinese rosewood with fine grain, rubbed varnish, scratches and hand grime',
    'iron': 'old pink glossy enamel paint on a bed frame, very small pinhead chips showing brown rust, mostly intact paint',
    'sheeta': 'a faded pink cotton bed sheet printed with small flowers, woven threads, washed and stained',
    'sheetb': 'a faded rose cotton bed sheet printed with small flowers, woven threads, washed and stained',
    'quilta': 'a crimson Chinese cotton quilt cover printed with peonies and leaves, stitched quilting, worn satin sheen',
    'quiltb': 'a brick red Chinese cotton quilt cover printed with pink blossoms and leaves, stitched quilting, worn',
    'pillow': 'a cream cotton pillow slip embroidered with small red flowers, slightly yellowed',
    'curtain': 'a plum red printed cotton door curtain with flowers, woven texture, faded',
    'robe': 'a purple red printed rayon dressing gown fabric with flowers',
    'paper': 'old deep rose pink striped wallpaper with small sprigs, the same strong pink colour, faint water stains and foxing, paper intact',
    'boards': 'old narrow red brown wooden floor boards, nail heads, dirt in the gaps, scuffed',
    'mat': 'a woven straw floor mat dyed rose red with a pale woven border, frayed and trodden',
    'calendar': 'a 1980s Hong Kong wall calendar print: the same red header and gold characters and date numbers, the flower picture repainted as lush lifelike peonies in gouache, offset print on cheap yellowed paper',
    'silk': 'plain red silk cloth with a fine weave, keeping the thin dark vertical and horizontal lines flat and straight',
}

for name in sys.argv[1:] or PROMPTS:
    guide = HERE / 'maps' / f'br-{name}_flat.png'
    size = Image.open(guide).size
    prompt = f'Edit <Picture 1> into a photographed surface texture of {PROMPTS[name]}. ' + KEEP
    data = h3.paint('http://127.0.0.1:8188', [guide], prompt, h3.fit(size), 5)
    Image.open(io.BytesIO(data)).convert('RGB').resize(size, Image.LANCZOS).save(HERE / 'maps' / f'br-{name}.png', optimize=True)
    print(name, flush=True)
