"""Bake original conversational gestures with NVIDIA MotionBricks SOMA, using CPU ONNX Runtime.
Run python tools/keung-motion/gestures.py .local/soma.onnx from the project root.
"""
import hashlib
import json
from pathlib import Path
import sys

import numpy as np
import onnxruntime as ort
from scipy.ndimage import gaussian_filter1d
from scipy.spatial.transform import Rotation

# SOMA order. Metres, facing +X. Use original poses rather than sample motion files.
def pose(lean, turn):
    spine = [[0, y, 0] for y in (.95, 1.05, 1.16, 1.31, 1.45, 1.5, 1.56)]
    joints = spine + [[.08,1.57,0],[.1,1.65,-.03],[.1,1.65,.03]]
    for s in (-1, 1):
        joints.extend([[0,1.4,s*.06],[0,1.4,s*.19],[-.02,1.12,s*.23],
                       [.1,.91,s*.24],[.15,.86,s*.24],[.13,.75,s*.24]])
    for s in (-1, 1):
        joints.extend([[0,.94,s*.1],[.025,.52,s*.11],[0,.09,s*.12],[.16,.02,s*.12]])
    xyz = np.array(joints)
    rot = Rotation.from_euler('y', 90, degrees=True).as_matrix()
    rotations = np.tile(rot, (30,1,1))
    for first, last, pivot, factor in [(1,22,0,.35),(4,10,4,.65)]:
        delta = Rotation.from_euler('zy', [-lean*factor,turn*factor]).as_matrix()
        xyz[first:last] = (xyz[first:last]-xyz[pivot]) @ delta.T + xyz[pivot]
        rotations[first:last] = delta @ rotations[first:last]
    return np.r_[xyz[1:].flatten(), rotations[:,:,:2].transpose(0,2,1).flatten()]


def generate(model, lean, turn):
    fields = dict(global_root_values=[0,.95,0,1,0], local_root_values=[0,0,0,.95])
    inputs = {k: np.tile(v,(1,8,1)).astype('f') for k,v in fields.items()}
    inputs['local_poses'] = np.array([[pose(0,0)]*4 + [pose(lean,turn)]*4],dtype='f')
    for key in list(inputs):
        inputs['has_'+key] = np.ones((1,8),np.int32)
    inputs['allowed_pred_num_tokens'] = np.eye(11,dtype=np.int32)[3:4]
    raw, count = model.run(['pred_global_motions','pred_num_tokens'],inputs)
    xyz = raw[0,3:4*int(count.item())-3,5:92].reshape(-1,29,3)
    # Chest, neck and head motion relative to their support. Keep hands and feet on their game targets.
    torso = xyz[:,3] - xyz[:,0]
    head = xyz[:,5] - xyz[:,3]
    eyes = xyz[:,8] - xyz[:,7]
    angles = np.array([np.arctan2(torso[:,0],torso[:,1]),np.arctan2(head[:,0],head[:,1]),
                       np.arctan2(eyes[:,0],eyes[:,2])]).T
    angles = gaussian_filter1d(np.unwrap(angles,axis=0),1.4,axis=0)
    t = np.linspace(0,1,len(angles))[:,None]
    # Correct endpoint drift, then smoothly release the gesture.
    angles -= angles[0].copy()
    angles += (t*t*(3-2*t)) * (np.array([lean*.35,lean*.65,turn])-angles[-1])
    # Scale each channel as a whole to preserve the motion between keys.
    angles *= np.minimum(1, np.array([.09,.18,.22]) / np.maximum(1e-6, np.abs(angles).max(axis=0)))
    if not np.isfinite(angles).all():
        raise ValueError('Invalid motion')
    return np.round(angles,4).tolist()


path=Path(sys.argv[1])
if hashlib.file_digest(path.open('rb'),'sha256').hexdigest() != '856419dc72aeb14e591eebf4dd0ea05734a2506ddb00bcd39dd6dac2ad60f4fb':
    raise ValueError('Use the MotionBricks SOMA v6 FP32 model')
model=ort.InferenceSession(str(path),providers=['CPUExecutionProvider'])
clips=[generate(model,*target) for target in [(.21,.08),(-.13,-.16),(.14,-.19)]]
Path('components/characters/people/gestures.json').write_text(json.dumps(clips)+'\n')
