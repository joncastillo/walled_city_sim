"""Check that height_to_normal agrees with a scan's OpenGL normal map (both correlations should be positive)."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
import pbr

d = pbr.SCANS / 'weathered_brown_planks'
disp = np.asarray(Image.open(d / 'disp.png').convert('L'), np.float32) / 255
nor = pbr.load_rgb(d / 'nor_gl_2k.jpg')
mine = pbr.height_to_normal(gaussian_filter(disp, 1.5), 40)
for k, name in enumerate('RG'):
    print(name, np.corrcoef(gaussian_filter(nor[..., k], 1.5).ravel(), mine[..., k].ravel())[0, 1])
