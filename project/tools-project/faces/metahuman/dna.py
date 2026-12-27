"""Read a MetaHuman head.dna file and pose its face, without Unreal. The layout follows RigLogic's own source
(Engine/Plugins/Animation/RigLogic/Source/RigLogicLib/Private/dna/DNA.h). Lengths are centimetres, turns degrees.

pose(dna, {'eyeBlinkL': 1.0}) gives, for every mesh, how far each vertex moves. The face moves mostly by its bones;
the face shapes are small corrections on top, so both are applied."""
import struct
import numpy as np


class Stream:
    def __init__(self, data, at):
        self.data, self.at = data, at

    def number(self, form):
        value = struct.unpack_from('>' + form, self.data, self.at)[0]
        self.at += struct.calcsize(form)
        return value

    def array(self, form):
        count = self.number('I')
        out = np.frombuffer(self.data, '>' + form, count, self.at)
        self.at += out.nbytes
        return out.astype(out.dtype.newbyteorder('='))

    def text(self):
        return self.array('u1').tobytes().decode()

    def several(self, read):
        return [read() for _ in range(self.number('I'))]

    def vectors(self):
        return np.stack([self.array('f4'), self.array('f4'), self.array('f4')], 1).astype(np.float64)


def load(path):
    data = open(path, 'rb').read()
    assert data[:3] == b'DNA', 'not a DNA file: ' + path
    top = Stream(data, 7)
    sections = {}
    for _ in range(top.number('I')):
        name = data[top.at:top.at + 4].decode()
        top.at += 8                                    # the name and the layer's own version
        sections[name] = (top.number('I'), top.number('I'))
    return {'controls': None, **definition(Stream(data, sections['defn'][0])),
            **behaviour(Stream(data, sections['bhvr'][0])), 'meshes': geometry(Stream(data, sections['geom'][0]))}


def definition(s):
    for _ in range(4):                                  # level-of-detail tables: joints, shapes, maps, meshes
        s.array('u2')
        s.several(lambda: s.array('u2'))
    names = [s.several(s.text) for _ in range(6)]       # screen controls, raw controls, joints, shapes, maps, meshes
    s.array('u2'), s.array('u2')                        # which shapes belong to which mesh
    return {'controls': names[1], 'joints': names[2], 'shapes': names[3], 'mesh_names': names[5],
            'parents': s.array('u2').astype(int), 'move': s.vectors(), 'turn': s.vectors()}


def behaviour(s):
    psd_count = s.number('H')
    s.array('u2'), s.array('u2')                        # screen control to raw control tables: not needed
    for _ in range(4):
        s.array('f4')
    psds = (s.array('u2'), s.array('u2'), s.array('f4'))        # corrective input, raw control, weight
    s.number('H'), s.number('H')

    def group():
        lods, inputs, outputs, values = s.array('u2'), s.array('u2'), s.array('u2'), s.array('f4')
        s.array('u2')
        return inputs, outputs, values.reshape(len(outputs), len(inputs))

    groups = s.several(group)
    s.array('u2')
    return {'psd_count': psd_count, 'psds': psds, 'groups': groups, 'shape_in': s.array('u2'), 'shape_out': s.array('u2')}


def geometry(s):
    def mesh():
        size = s.number('I')
        end = s.at + size
        positions = s.vectors()
        uvs = np.stack([s.array('f4'), s.array('f4')], 1).astype(np.float64)
        s.vectors()                                             # normals: recomputed by whoever draws the mesh
        layout_positions = s.array('u4')
        layout_uvs, _ = s.array('u4'), s.array('u4')
        faces = s.several(lambda: s.array('u4'))
        s.number('H')
        skin = s.several(lambda: (s.array('f4'), s.array('u2')))
        targets = s.several(lambda: (s.vectors(), s.array('u4'), s.number('H')))
        assert s.at == end, 'mesh layout does not match this DNA version'
        # A face corner is a pair of a point and a place on the texture.
        corners = [(layout_positions[f], layout_uvs[f]) for f in faces]
        return {'positions': positions, 'uvs': uvs, 'faces': corners, 'skin': skin, 'targets': targets}

    return s.several(mesh)


def turned(angles):
    """Rotation matrix for x, then y, then z, in degrees."""
    x, y, z = np.radians(angles)
    cx, sx, cy, sy, cz, sz = np.cos(x), np.sin(x), np.cos(y), np.sin(y), np.cos(z), np.sin(z)
    return (np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]]) @ np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
            @ np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]]))


def bones(dna, delta):
    """World matrix of every joint, with delta (joints x 9: move, turn, scale) added to its rest."""
    out = [None] * len(dna['joints'])

    def world(j):
        if out[j] is None:
            local = np.eye(4)
            local[:3, :3] = turned(dna['turn'][j]) @ turned(delta[j, 3:6]) * (1 + delta[j, 6:9])
            local[:3, 3] = dna['move'][j] + delta[j, :3]
            p = dna['parents'][j]
            out[j] = local if p == j else world(p) @ local
        return out[j]

    return np.stack([world(j) for j in range(len(dna['joints']))])


def inputs(dna, controls):
    rows, columns, weights = dna['psds']
    # Inputs past the raw controls and correctives belong to parts that are not evaluated here; they stay at zero.
    last = max([len(dna['controls']) + dna['psd_count'], *rows + 1, *columns + 1, *dna['shape_in'] + 1,
                *(wanted.max() + 1 for wanted, _, _ in dna['groups'] if len(wanted))])
    values = np.zeros(int(last))
    for name, value in controls.items():
        values[dna['controls'].index('CTRL_expressions.' + name)] = value
    product = {}
    for row, column, weight in zip(rows, columns, weights):
        product[row] = product.get(row, 1.0) * weight * values[column]
    for row, value in product.items():
        values[row] = min(1.0, max(0.0, value))
    return values


def pose(dna, controls):
    """Movement of every vertex of every mesh when the named rig controls are set (0 to 1)."""
    values = inputs(dna, controls)
    delta = np.zeros((len(dna['joints']), 9))
    for wanted, outputs, matrix in dna['groups']:
        out = matrix @ values[wanted]
        np.add.at(delta, (outputs // 9, outputs % 9), out)
    weights = {}
    for a, b in zip(dna['shape_in'], dna['shape_out']):
        weights[b] = weights.get(b, 0.0) + values[a]
    rest = bones(dna, np.zeros_like(delta))
    move = bones(dna, delta) @ np.linalg.inv(rest)
    moved = []
    for mesh in dna['meshes']:
        points = mesh['positions']
        shaped = points.copy()
        for deltas, vertices, channel in mesh['targets']:
            if weights.get(channel, 0) > 0:
                shaped[vertices] += deltas * weights[channel]
        out = np.zeros_like(points)
        for i, (share, joints) in enumerate(mesh['skin']):
            m = np.tensordot(share, move[joints], 1)
            out[i] = m[:3, :3] @ shaped[i] + m[:3, 3]
        moved.append(out - points)
    return moved
