"""Generate chained MotionBricks transitions from the shared poses and export both takes."""
import ast
import json

import numpy as np
import onnxruntime as ort
from scipy.spatial.transform import Rotation
from poses import OUT, PARENT

def heading(points):
    across = points[:,26] - points[:,22]
    return np.arctan2(across[:,2], -across[:,0])

def transition(model, joints, rotations, rest, bind, duration):
    origin = joints[3,0] * [1,0,1]
    basis = Rotation.from_euler("y", heading(joints)[3] - np.pi/2).as_matrix()
    points = (joints - origin) @ basis
    matrices = basis.T @ rotations @ bind
    angles = heading(points)
    root = points[:,0]
    nxt = [1,2,3,3,5,6,7,7]
    step = (root[nxt] - root) * 30
    turn = angles[nxt] - angles
    local = points[:,1:] - root[:,None,:] * [1,0,1]
    inputs = dict(global_root_values=np.c_[root,np.cos(angles),np.sin(angles)],
                  local_root_values=np.c_[30*np.arctan2(np.sin(turn),np.cos(turn)),step[:,0],step[:,2],root[:,1]],
                  local_poses=np.c_[local.reshape(8,-1),matrices[:,:,:,:2].swapaxes(-1,-2).reshape(8,-1)])
    inputs = {k:v[None].astype("f") for k,v in inputs.items()}
    inputs.update({"has_"+k:np.ones((1,8),np.int32) for k in list(inputs)})
    tokens = int(np.clip(round((duration+6)/4),6,16))
    inputs["allowed_pred_num_tokens"] = np.eye(11,dtype=np.int32)[tokens-6:tokens-5]
    raw,count = model.run(["pred_global_motions","pred_num_tokens"],inputs)
    data = raw[0,3:4*int(count.item())-3]
    # Recover the model's global rotations, then apply the shared SOMA bone lengths.
    xy = data[:,92:272].reshape(-1,30,2,3)
    def unit(v):
        return v / np.linalg.norm(v,axis=-1,keepdims=True).clip(1e-8)
    x = unit(xy[:,:,0])
    z = unit(np.cross(x,xy[:,:,1]))
    rotation = basis @ np.stack([x,np.cross(z,x),z],axis=-1) @ bind.swapaxes(-1,-2)
    # Enforce the supplied endpoints, as the MotionBricks runtime does after ONNX.
    blend = np.linspace(0,1,len(data))
    blend = blend * blend * (3-2*blend)
    for idx,target,weight in [(0,3,1-blend),(-1,4,blend)]:
        delta = Rotation.from_matrix(rotations[target] @ rotation[idx].swapaxes(-1,-2)).as_rotvec()
        correction = Rotation.from_rotvec((weight[:,None,None]*delta).reshape(-1,3))
        rotation = correction.as_matrix().reshape(rotation.shape) @ rotation
    joint = np.zeros((len(data),30,3))
    joint[:,0] = data[:,:3] @ basis.T + origin
    joint[:,0] += (1-blend[:,None])*(joints[3,0]-joint[0,0]) + blend[:,None]*(joints[4,0]-joint[-1,0])
    for j,p in enumerate(PARENT[1:],1):
        joint[:,j] = joint[:,p] + rotation[:,p] @ (rest[j]-rest[p])
    return joint,rotation

def joint_names(size):
    from pathlib import Path
    code = ast.parse(Path(".local/kimodo/kimodo/skeleton/definitions.py").read_text(encoding="utf8"))
    cls = next(c for c in code.body if getattr(c,"name","")==f"SOMASkeleton{size}")
    pairs = next(a.value for a in cls.body if isinstance(a,ast.Assign) and a.targets[0].id=="bone_order_names_with_parents")
    return [name for name,_ in ast.literal_eval(pairs)]

if __name__ == "__main__":
    marks = np.load(OUT/"marks.npz")
    poses,rot = marks["joint"],marks["rotation"]
    joints,rotations = [np.repeat(poses[:1],4,axis=0)],[np.repeat(rot[:1],4,axis=0)]
    take = [poses[:1]]
    model = ort.InferenceSession(".local/soma.onnx",providers=["CPUExecutionProvider"])
    import torch
    names = joint_names(77)
    bind = torch.load(".local/kimodo/kimodo/assets/skeletons/somaskel77/standard_t_pose_global_offsets_rots.p").numpy()
    bind = bind[[names.index(n) for n in joint_names(30)]]
    for i,duration in enumerate(np.diff(marks["frames"]),1):
        j,r = transition(model, np.concatenate([joints[-1][-4:],np.repeat(poses[i:i+1],4,axis=0)]),
                         np.concatenate([rotations[-1][-4:],np.repeat(rot[i:i+1],4,axis=0)]),marks["rest"],bind,duration)
        joints.append(j)
        rotations.append(r)
        # Match action boundaries on both screens; the model generates at token intervals.
        frame = np.linspace(0,len(j)-1,duration)
        lo = frame.astype(int)
        take.append(j[lo] + (j[np.minimum(lo+1,len(j)-1)]-j[lo])*(frame-lo)[:,None,None])
    mb = np.concatenate(take)
    np.save(OUT/"motionbricks.npy",mb)
    k = np.load(OUT/"constrained.npz")["posed_joints"]
    names = joint_names(77)
    kim = k[:,[names.index(n) for n in joint_names(30)]]
    assert mb.shape == kim.shape == (360,30,3)
    assert np.isfinite(mb).all() and np.isfinite(kim).all()
    from pathlib import Path
    target = Path("tools/bottle-study/takes.json")
    target.write_text(json.dumps({key:np.rint(points*1000).astype(int).tolist() for key,points in
        [("MotionBricks",mb),("Kimodo",kim)]},separators=(",",":"))+"\n")
    for name,p in [("MotionBricks",mb),("Kimodo",kim)]:
        print(name, "wrist at pickup and handoff",p[[142,243],19].round(2),"final hips",p[-1,0].round(2))
