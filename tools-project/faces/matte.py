"""Put a portrait's subject on pure white: python matte.py in.png out.png [mask.png]"""
import sys

import numpy as np
from PIL import Image
from rembg import new_session, remove

picture = Image.open(sys.argv[1]).convert('RGB')
mask = remove(picture, session=new_session('isnet-general-use'), only_mask=True)
m = np.asarray(mask, float)[:, :, None] / 255
Image.fromarray(np.uint8(np.asarray(picture) * m + 255 * (1 - m))).save(sys.argv[2])
if len(sys.argv) > 3:
    mask.save(sys.argv[3])
