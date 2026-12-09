"""Dựng mô hình 3D cho trang "Hành trình" bằng Blender (bpy), xuất một tệp GLB.

Chạy (không cần mở Blender):
    python3 -m venv .venv-blender && .venv-blender/bin/pip install bpy   # Blender 5.x dạng module
    .venv-blender/bin/python art/build_journey_assets.py -- public/models/journey.glb [--render public/journey/poster.jpg]

Mọi hình đều dựng bằng mã (tất định, seed 20301218) để sửa và dựng lại được:
  plant_*   cây dứa sau thu hoạch – 34 lá xếp theo góc vàng 137,5°, quả có mắt theo 8/13 vòng xoắn, chồi ngọn
  leaf      một lá dứa tươi đưa vào máy tách xơ (lòng máng hình chữ V như lá thật)
  decort_*  máy tách xơ Phần 1 của sáng chế: băng tải + cặp trục ép + trục dao, lá vào – chùm xơ ra
  can_*     thùng cúi: cúi ghép xếp vòng theo quỹ đạo cycloid như máy ghép cuộn cúi thật
  cone_*    búp sợi quấn chéo ở nhà máy sợi
Kích thước mang tính minh họa, không phải bản vẽ kỹ thuật của thiết bị VietFiber.
"""
import math
import os
import random
import sys

import bpy
from mathutils import Vector

ARGS = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
OUT = ARGS[0] if ARGS else "journey.glb"
RENDER = ARGS[ARGS.index("--render") + 1] if "--render" in ARGS else None
GOLDEN = math.radians(137.507764)
rnd = random.Random(20301218)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


def material(name, rgb, rough=0.6, sheen=0.0):
    m = bpy.data.materials.new(name)
    try:
        m.use_nodes = True
    except Exception:
        pass
    b = m.node_tree.nodes.get("Principled BSDF")
    b.inputs["Base Color"].default_value = (*rgb, 1)
    b.inputs["Roughness"].default_value = rough
    if sheen and "Sheen Weight" in b.inputs:
        b.inputs["Sheen Weight"].default_value = sheen
    return m


MAT = {
    "leaf": material("leaf", (0.09, 0.30, 0.16), 0.45),
    "leaf_young": material("leaf_young", (0.22, 0.42, 0.20), 0.5),
    "fruit": material("fruit", (0.55, 0.30, 0.05), 0.5),
    "steel": material("steel", (0.55, 0.57, 0.56), 0.3),
    "belt": material("belt", (0.08, 0.09, 0.09), 0.8),
    "fibre": material("fibre", (0.86, 0.80, 0.66), 0.9, sheen=0.6),
    "can": material("can", (0.75, 0.62, 0.20), 0.4),
    "paper": material("paper", (0.62, 0.48, 0.32), 0.8),
}


def obj(name, verts, faces, mat):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(v) for v in verts], [], faces)
    me.validate()
    me.update()
    for p in me.polygons:
        p.use_smooth = True
    me.materials.append(mat)
    ob = bpy.data.objects.new(name, me)
    scene.collection.objects.link(ob)
    return ob


class Mesh:
    """Gom nhiều mảnh vào một mesh để GLB gọn."""

    def __init__(self):
        self.v, self.f = [], []

    def add(self, verts, faces):
        o = len(self.v)
        self.v += verts
        self.f += [tuple(i + o for i in face) for face in faces]


def ring_faces(rings, per, closed=False):
    faces = []
    for r in range(rings - 1):
        for k in range(per if closed else per - 1):
            a, b = r * per + k, r * per + (k + 1) % per
            faces.append((a, b, b + per, a + per))
    return faces


def leaf_strip(base, phi, pitch0, length, width, droop, twist=0.0, seg=26, channel=0.35):
    """Lá dứa: thân dài, gốc hẹp, rộng nhất ở 1/5, thon nhọn; mặt cắt chữ V (lòng máng)."""
    verts = []
    pos = Vector(base)
    ds = length / seg
    side0 = Vector((-math.sin(phi), math.cos(phi), 0))
    for i in range(seg + 1):
        s = i / seg
        pitch = pitch0 - droop * s * s
        d = Vector((math.cos(pitch) * math.cos(phi), math.cos(pitch) * math.sin(phi), math.sin(pitch)))
        n = d.cross(side0).normalized()
        tw = twist * s
        side = side0 * math.cos(tw) + n * math.sin(tw)
        nn = n * math.cos(tw) - side0 * math.sin(tw)
        w = width * (1 - s ** 1.5) * (0.45 + 0.55 * min(1.0, s * 5))
        ch = w * channel
        verts += [pos - side * w + nn * ch, pos, pos + side * w + nn * ch]
        pos = pos + d * ds
    return verts, ring_faces(seg + 1, 3)


def tube(path, radius, sides=8, closed=False):
    """Ống tròn chạy theo đường cong (dùng cho xơ, cúi, sợi)."""
    verts = []
    up = Vector((0, 0, 1))
    for i, p in enumerate(path):
        a = path[max(0, i - 1)]
        b = path[min(len(path) - 1, i + 1)]
        t = (Vector(b) - Vector(a)).normalized()
        ref = up if abs(t.dot(up)) < 0.95 else Vector((1, 0, 0))
        u = t.cross(ref).normalized()
        w = t.cross(u).normalized()
        r = radius(i / max(1, len(path) - 1)) if callable(radius) else radius
        for k in range(sides):
            ang = 2 * math.pi * k / sides
            verts.append(Vector(p) + (u * math.cos(ang) + w * math.sin(ang)) * r)
    return verts, ring_faces(len(path), sides, closed=True)


def cylinder(center, r, length, axis="z", segs=32, cap=True):
    cx, cy, cz = center
    verts, faces = [], []
    for end in (-0.5, 0.5):
        for k in range(segs):
            a = 2 * math.pi * k / segs
            c, s, h = r * math.cos(a), r * math.sin(a), end * length
            verts.append({"z": (cx + c, cy + s, cz + h), "y": (cx + c, cy + h, cz + s), "x": (cx + h, cy + c, cz + s)}[axis])
    faces = ring_faces(2, segs, closed=True)
    if cap:
        faces += [tuple(range(segs))[::-1], tuple(range(segs, 2 * segs))]
    return [Vector(v) for v in verts], faces


def box(center, size):
    cx, cy, cz = center
    sx, sy, sz = (s / 2 for s in size)
    v = [Vector((cx + x * sx, cy + y * sy, cz + z * sz)) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)]
    f = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    return v, f


# ---------------- 1. Cây dứa ----------------
N_LEAVES = 34
leaves = Mesh()
for i in range(N_LEAVES):
    t = i / (N_LEAVES - 1)  # 0 = lá già vòng ngoài, 1 = lá non giữa
    leaves.add(*leaf_strip(
        base=(0, 0, 0.02 + 0.10 * t),
        phi=i * GOLDEN,
        pitch0=math.radians(42 + 40 * t + rnd.uniform(-4, 4)),
        length=0.98 - 0.36 * t + rnd.uniform(-0.04, 0.04),
        width=0.052 - 0.014 * t,
        droop=1.25 - 0.85 * t,
        twist=rnd.uniform(-0.5, 0.5),
    ))
obj("plant_leaves", leaves.v, leaves.f, MAT["leaf"])

stalk_v, stalk_f = cylinder((0, 0, 0.24), 0.028, 0.36, segs=16)
obj("plant_stalk", stalk_v, stalk_f, MAT["leaf_young"])

# Quả: elipxoit, mắt dứa nổi theo hai họ vòng xoắn 8 và 13 (số Fibonacci)
fr_v, fr_f = [], []
U, V = 64, 40
for j in range(V + 1):
    vv = j / V
    zeta = -1 + 2 * vv
    rr = math.sqrt(max(0.0, 1 - zeta * zeta))
    for k in range(U):
        th = 2 * math.pi * k / U
        eye = 0.5 * (math.cos(8 * th + 9 * zeta * math.pi) + math.cos(13 * th - 6 * zeta * math.pi))
        bump = 1 + 0.11 * max(0.0, eye) * rr
        fr_v.append(Vector((0.13 * rr * bump * math.cos(th), 0.13 * rr * bump * math.sin(th), 0.62 + 0.21 * zeta)))
fr_f = ring_faces(V + 1, U, closed=True)
obj("plant_fruit", fr_v, fr_f, MAT["fruit"])

crown = Mesh()
for i in range(22):
    t = i / 21
    crown.add(*leaf_strip(base=(0, 0, 0.81 + 0.02 * t), phi=i * GOLDEN, pitch0=math.radians(58 + 26 * t),
                          length=0.25 - 0.1 * t, width=0.022, droop=0.5 - 0.3 * t, seg=10))
obj("plant_crown", crown.v, crown.f, MAT["leaf_young"])

# ---------------- 2. Một lá đưa vào máy ----------------
lv, lf = leaf_strip(base=(-0.85, 0, 0), phi=0, pitch0=math.radians(10), length=1.75, width=0.085, droop=0.32,
                    twist=0.35, seg=48, channel=0.45)
obj("leaf", lv, lf, MAT["leaf"])

# ---------------- 3. Máy tách xơ (Phần 1 sáng chế) ----------------
steel, belt, fib, green = Mesh(), Mesh(), Mesh(), Mesh()
belt.add(*box((-0.55, 0, 0.30), (1.3, 0.36, 0.03)))
for x in (-1.2, 0.1):
    steel.add(*cylinder((x, 0, 0.30), 0.045, 0.40, axis="y", segs=20))
for x in (-1.15, -0.35, 0.05, 0.65, 0.95):
    for y in (-0.21, 0.21):
        steel.add(*box((x, y, 0.15), (0.04, 0.04, 0.30)))
for z in (0.40, 0.255):  # cặp trục ép
    steel.add(*cylinder((0.20, 0, z), 0.06, 0.42, axis="y", segs=24))
steel.add(*cylinder((0.55, 0, 0.42), 0.20, 0.44, axis="y", segs=40))  # trục dao
for k in range(18):
    a = 2 * math.pi * k / 18
    bx, bz = 0.55 + 0.215 * math.cos(a), 0.42 + 0.215 * math.sin(a)
    v, f = box((0, 0, 0), (0.06, 0.44, 0.018))
    rot = [Vector((p.x * math.cos(a) - p.z * math.sin(a) + bx, p.y, p.x * math.sin(a) + p.z * math.cos(a) + bz)) for p in v]
    steel.add(rot, f)
steel.add(*box((0.55, 0, 0.71), (0.55, 0.48, 0.03)))  # nắp che
for j in range(3):  # lá tươi trên băng tải
    green.add(*leaf_strip(base=(-1.15 + 0.08 * j, -0.1 + 0.1 * j, 0.32), phi=rnd.uniform(-0.08, 0.08), pitch0=0.0,
                          length=1.15, width=0.05, droop=0.0, twist=0.2, seg=20, channel=0.2))
for k in range(46):  # chùm xơ thô ra khỏi máy
    y0 = rnd.uniform(-0.17, 0.17)
    path = [(0.8 + 0.6 * s, y0 * (1 + 0.6 * s), 0.38 - 0.22 * s * s + 0.015 * math.sin(9 * s + k)) for s in [i / 24 for i in range(25)]]
    fib.add(*tube(path, 0.004, sides=4))
obj("decort_steel", steel.v, steel.f, MAT["steel"])
obj("decort_belt", belt.v, belt.f, MAT["belt"])
obj("decort_leaves", green.v, green.f, MAT["leaf"])
obj("decort_fibre", fib.v, fib.f, MAT["fibre"])

# ---------------- 4. Thùng cúi với cúi ghép xếp vòng ----------------
cv, cf = cylinder((0, 0, 0.45), 0.34, 0.9, segs=64, cap=False)
cv2, cf2 = cylinder((0, 0, 0.01), 0.34, 0.02, segs=64)
can = Mesh()
can.add(cv, cf)
can.add(cv2, cf2)
rim = [(0.345 * math.cos(2 * math.pi * k / 96), 0.345 * math.sin(2 * math.pi * k / 96), 0.9) for k in range(97)]
can.add(*tube(rim, 0.014, sides=8))
obj("can_body", can.v, can.f, MAT["can"])
sliver_path = []
steps = 2600
for i in range(steps):
    s = i / steps
    a = i * 0.09          # vòng nhỏ của đầu ra cúi
    b = i * 0.0045        # mâm thùng quay chậm
    z = 0.58 + 0.36 * s + 0.01 * math.sin(a)
    sliver_path.append((0.135 * math.cos(b) + 0.15 * math.cos(a), 0.135 * math.sin(b) + 0.15 * math.sin(a), z))
sv, sf = tube(sliver_path, 0.03, sides=6)
obj("can_sliver", sv, sf, MAT["fibre"])

# ---------------- 5. Búp sợi quấn chéo ----------------
core_v, core_f = cylinder((0, 0, 0.36), 0.06, 0.74, segs=24, cap=False)
obj("cone_core", core_v, core_f, MAT["paper"])
yarn_path = []
for i in range(4200):
    s = i / 4200
    a = i * 0.21
    tri = abs(((i * 0.0062) % 2) - 1)  # đi lại lên xuống: quấn chéo
    z = 0.08 + 0.58 * tri
    layer = 0.12 + 0.12 * s
    r = 0.07 + layer * (1 - 0.6 * (z - 0.08) / 0.58)
    yarn_path.append((r * math.cos(a), r * math.sin(a), z))
yv, yf = tube(yarn_path, 0.006, sides=4)
obj("cone_yarn", yv, yf, MAT["fibre"])

# ---------------- Xuất GLB ----------------
os.makedirs(os.path.dirname(os.path.abspath(OUT)), exist_ok=True)
for o in scene.objects:
    o.select_set(True)
bpy.ops.export_scene.gltf(filepath=os.path.abspath(OUT), export_format="GLB", use_selection=True, export_apply=True,
                          export_yup=True, export_normals=True, export_texcoords=False, export_materials="EXPORT")
print("GLB", OUT, os.path.getsize(OUT), "bytes;", {o.name: len(o.data.vertices) for o in scene.objects})

# ---------------- Ảnh tĩnh (dự phòng khi máy không có WebGL) ----------------
if RENDER:
    for o in scene.objects:
        o.hide_render = not o.name.startswith("plant_")
    world = bpy.data.worlds.new("w")
    scene.world = world
    try:
        world.use_nodes = True
    except Exception:
        pass
    world.node_tree.nodes["Background"].inputs[0].default_value = (0.012, 0.035, 0.028, 1)
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    scene.collection.objects.link(cam)
    cam.location = (1.9, -2.2, 1.15)
    direction = Vector((0, 0, 0.42)) - cam.location
    cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    cam.data.lens = 50
    scene.camera = cam
    for name, loc, energy, color in (("key", (2.5, -1.5, 3.0), 420, (1.0, 0.86, 0.62)), ("rim", (-2.0, 2.0, 2.0), 520, (0.55, 0.8, 0.7))):
        L = bpy.data.objects.new(name, bpy.data.lights.new(name, "AREA"))
        L.data.energy, L.data.size, L.data.color = energy, 2.0, color
        L.location = loc
        L.rotation_euler = (Vector((0, 0, 0.4)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
        scene.collection.objects.link(L)
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 48
    scene.cycles.device = "CPU"
    scene.render.resolution_x, scene.render.resolution_y = 1600, 1000
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 86
    scene.render.filepath = os.path.abspath(RENDER)
    os.makedirs(os.path.dirname(os.path.abspath(RENDER)), exist_ok=True)
    bpy.ops.render.render(write_still=True)
    print("RENDER", RENDER)
