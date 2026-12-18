"""Build shared SOMA poses for the shopkeeper bottle study (metres, Y up)."""
import json
from pathlib import Path

import numpy as np
from scipy.spatial.transform import Rotation

OUT = Path(".local/bottle-study")
PARENT = [-1,0,1,2,3,4,5,6,6,6,3,10,11,12,13,13,3,16,17,18,19,19,0,22,23,24,0,26,27,28]
# Frame, floor x/z, heading in degrees, body pose.
MARKS = [
    (0, 0, 0, 0, "sit"), (20, 0, .16, 0, "rise"), (46, 0, .39, 5, "stand"),
    (72, .57, .37, 100, "step"),
    (97, 1.25, 0, 90, "stand"), (142, 1.25, 0, 90, "shelf"),
    (172, 1.25, 0, 90, "carry"), (208, .95, .72, 0, "carry"),
    (243, .95, .72, 0, "give"), (274, .78, .67, -100, "stand"), (294, .39, .53, -105, "step"),
    (314, 0, .39, 0, "stand"), (339, 0, .16, 0, "rise"), (359, 0, 0, 0, "sit"),
]

def pose(rest, x, z, heading, action):
    yaw = Rotation.from_euler("y", heading, degrees=True).as_matrix()
    height = .58 if action == "sit" else .78 if action == "rise" else .985
    root = np.array([x, height, z])
    rotations = np.repeat(yaw[None], 30, axis=0)
    if action == "rise":
        lean = Rotation.from_euler("x", 26, degrees=True).as_matrix()
        rotations[1:22] = yaw @ lean
    joints = np.zeros_like(rest)
    joints[0] = root
    for j in range(1, 30):
        parent = PARENT[j]
        # Set elbow, wrist, knee and ankle directions in the keeper's body space.
        direction = None
        if j in (12, 13, 18, 19):
            side = 1 if j < 16 else -1
            upper, lower = [side*.12,-.95,.16], [side*.04,-.83,.5]
            if action == "sit":
                upper, lower = [side*.12,-.93,.29], [-side*.16,-.28,.92]
            if side < 0 and action in ("shelf", "carry", "give"):
                upper, lower = {
                    "shelf": ([-.2,.61,.77], [.06,.79,.61]),
                    "carry": ([-.2,-.95,.21], [.43,.65,.64]),
                    "give": ([-.1,-.82,.57], [.08,-.16,.98]),
                }[action]
            direction = upper if j in (12,18) else lower
        if j in (23,27,24,28) and action == "sit":
            direction = [0,-.09,1] if j in (23,27) else [0,-1,-.12]
        if action == "step" and j in (23,24,27,28):
            direction = {23:[0,-.92,.38],24:[0,-1,.03],27:[0,-.99,-.05],28:[0,-.90,-.42]}[j]
        if action == "rise" and j in (23,24,27,28):
            direction = [0,-.55,.84] if j in (23,27) else [0,-.95,-.30]
        offset = rest[j] - rest[parent]
        if direction is not None:
            unit = offset / np.linalg.norm(offset)
            dest = np.asarray(direction) / np.linalg.norm(direction)
            axis = np.cross(unit, dest)
            angle = np.arctan2(np.linalg.norm(axis), unit @ dest)
            rotations[parent] = yaw @ Rotation.from_rotvec(axis / np.linalg.norm(axis) * angle).as_matrix()
        joints[j] = joints[parent] + rotations[parent] @ offset
    local = rotations.copy()
    for j in range(1, 30):
        local[j] = rotations[PARENT[j]].T @ rotations[j]
    return joints, rotations, Rotation.from_matrix(local).as_rotvec()

if __name__ == "__main__":
    import torch
    rest = torch.load(".local/kimodo/kimodo/assets/skeletons/somaskel30/joints.p").squeeze().numpy()
    OUT.mkdir(parents=True, exist_ok=True)
    joint, rotation, local = map(np.stack, zip(*(pose(rest, *m[1:]) for m in MARKS)))
    frames = [m[0] for m in MARKS]
    # Give Kimodo the route and four contacts. It chooses its own gait and turns.
    contact = [i for i,m in enumerate(MARKS) if m[-1] in ("sit","give","shelf")]
    constraints = [dict(type="fullbody", frame_indices=[frames[i] for i in contact],
                        root_positions=joint[contact,0].tolist(), local_joints_rot=local[contact].tolist()),
                   dict(type="root2d", frame_indices=frames, smooth_root_2d=joint[:,0][:,[0,2]].tolist(),
                        global_root_heading=[[float(np.cos(np.deg2rad(m[3]))),float(np.sin(np.deg2rad(m[3])))] for m in MARKS])]
    (OUT/"constraints.json").write_text(json.dumps(constraints))
    np.savez(OUT/"marks.npz", frames=frames, joint=joint, rotation=rotation, rest=rest)
