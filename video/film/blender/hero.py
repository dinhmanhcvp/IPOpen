"""Ba cảnh 3D dựng thật (khối, vật liệu, ánh sáng) cho phim DứaTex OS – thay cho sân khấu hạt.

  field   cây dứa giữa ruộng, nắng chiều, máy quay lướt tới (3,6 s)
  decort  máy tách xơ (Phần 1 của sáng chế) – lá chạy trên băng tải vào cặp trục, xơ thô chảy ra (3,6 s)
  can     thùng cúi với cúi ghép xếp vòng, thẻ hồ sơ lô có mã QR, búp sợi bên cạnh (3,6 s)

Chạy (Blender 5.x dạng module bpy):
  python hero.py -- <field|decort|can> <thư_mục_ra> [--still N] [--from N] [--res 1280x720] [--samples 24]
Mọi hình dựng bằng mã, tất định (seed cố định). Kích thước minh họa, không phải bản vẽ thiết bị VietFiber.
"""
import math
import random
import sys
from pathlib import Path

import bpy
from mathutils import Vector

ARGS = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
SHOT, OUT = ARGS[0], Path(ARGS[1])
opt = lambda k, d: ARGS[ARGS.index(k) + 1] if k in ARGS else d
STILL = int(opt("--still", -1))
FROM = int(opt("--from", 1))  # tiếp tục render dở từ khung này
RES = [int(v) for v in opt("--res", "1280x720").split("x")]
SAMPLES = int(opt("--samples", 24))
FRAMES = 108  # 3,6 s × 30 fps
HERE = Path(__file__).resolve().parent
GOLDEN = math.radians(137.507764)

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
rnd = random.Random(20301218)


# ---------------------------------------------------------------- vật liệu
def nodes_mat(name):
    m = bpy.data.materials.new(name)
    m.use_nodes = True  # Blender 4.x chưa tự bật
    nt = m.node_tree
    return m, nt, nt.nodes, nt.links, nt.nodes["Principled BSDF"]


def simple(name, rgb, rough=0.5, metal=0.0, coat=0.0, sheen=0.0):
    m, nt, N, Lk, b = nodes_mat(name)
    b.inputs["Base Color"].default_value = (*rgb, 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    if coat:
        b.inputs["Coat Weight"].default_value = coat
    if sheen:
        b.inputs["Sheen Weight"].default_value = sheen
        b.inputs["Sheen Roughness"].default_value = 0.4
    return m


def bump(nt, b, height_socket, strength=0.3, dist=0.002):
    bp = nt.nodes.new("ShaderNodeBump")
    bp.inputs["Strength"].default_value = strength
    bp.inputs["Distance"].default_value = dist
    nt.links.new(height_socket, bp.inputs["Height"])
    nt.links.new(bp.outputs["Normal"], b.inputs["Normal"])


def ramp(nt, src, stops):
    r = nt.nodes.new("ShaderNodeValToRGB")
    el = r.color_ramp.elements
    el[0].position, el[0].color = stops[0][0], (*stops[0][1], 1)
    el[1].position, el[1].color = stops[-1][0], (*stops[-1][1], 1)
    for p, c in stops[1:-1]:
        e = el.new(p)
        e.color = (*c, 1)
    nt.links.new(src, r.inputs["Fac"])
    return r


def leaf_material(name, base, mid, tip, red_tip=0.0):
    m, nt, N, Lk, b = nodes_mat(name)
    uv = N.new("ShaderNodeUVMap")
    sep = N.new("ShaderNodeSeparateXYZ")
    Lk.new(uv.outputs["UV"], sep.inputs["Vector"])
    stops = [(0.0, base), (0.35, mid), (0.9, tip), (1.0, tuple(t * (1 - red_tip) + r * red_tip for t, r in zip(tip, (0.35, 0.12, 0.08))))]
    col = ramp(nt, sep.outputs["Y"], stops)
    # biến thiên theo từng lá
    oi = N.new("ShaderNodeObjectInfo")
    hsv = N.new("ShaderNodeHueSaturation")
    mr = N.new("ShaderNodeMapRange")
    mr.inputs["To Min"].default_value, mr.inputs["To Max"].default_value = 0.8, 1.15
    Lk.new(oi.outputs["Random"], mr.inputs["Value"])
    Lk.new(mr.outputs["Result"], hsv.inputs["Value"])
    Lk.new(col.outputs["Color"], hsv.inputs["Color"])
    Lk.new(hsv.outputs["Color"], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = 0.42
    b.inputs["Subsurface Weight"].default_value = 0.08
    b.inputs["Coat Weight"].default_value = 0.15
    # rãnh dọc lá
    wave = N.new("ShaderNodeTexWave")
    wave.wave_type, wave.bands_direction = "BANDS", "X"
    wave.inputs["Scale"].default_value = 22
    wave.inputs["Distortion"].default_value = 1.5
    Lk.new(uv.outputs["UV"], wave.inputs["Vector"])
    bump(nt, b, wave.outputs["Fac"], 0.12, 0.001)
    return m


# ---------------------------------------------------------------- hình học
def mesh_obj(name, verts, faces, mat, uvs=None, smooth=True):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    if uvs:
        uvl = me.uv_layers.new(name="UVMap")
        for poly in me.polygons:
            for li in poly.loop_indices:
                uvl.data[li].uv = uvs[me.loops[li].vertex_index]
    me.update()
    o = bpy.data.objects.new(name, me)
    sc.collection.objects.link(o)
    o.data.materials.append(mat)
    if smooth:
        for p in me.polygons:
            p.use_smooth = True
    return o


def add_mod(o, kind, **kw):
    m = o.modifiers.new(kind.lower(), kind)
    for k, v in kw.items():
        setattr(m, k, v)
    return m


def leaf(name, L, W, a0, droop, mat, n=30, twist=0.0, channel=0.35, flat=False):
    """Lá dứa: lòng máng chữ V, nhọn dần, cong ra ngoài theo độ rủ."""
    us = (-1, -0.55, 0, 0.55, 1)
    verts, uvs, faces = [], [], []
    pos = Vector((0, 0, 0))
    for i in range(n + 1):
        s = i / n
        phi = a0 + droop * s ** 1.6
        d = Vector((math.sin(phi), 0, math.cos(phi)))
        nrm = Vector((-math.cos(phi), 0, math.sin(phi)))
        w = W * (1 - s ** 1.8) * min(1, 0.45 + s * 6)
        tw = twist * s
        for u in us:
            off = Vector((0, u * w / 2 * math.cos(tw), 0)) + nrm * (abs(u) ** 1.4 * w * channel * (1 - s * 0.7) + u * w / 2 * math.sin(tw))
            verts.append(tuple(pos + off))
            uvs.append(((u + 1) / 2, s))
        pos = pos + d * (L / n)
    k = len(us)
    for i in range(n):
        for j in range(k - 1):
            a = i * k + j
            faces.append((a, a + 1, a + k + 1, a + k))
    o = mesh_obj(name, verts, faces, mat, uvs)
    add_mod(o, "SOLIDIFY", thickness=0.006 if not flat else 0.004, offset=0)
    add_mod(o, "SUBSURF", levels=1, render_levels=2)
    return o


def join(objs, name):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.convert(target="MESH")
    bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active
    o.name = name
    return o


def cyl(name, r, depth, loc, mat, rot=(0, 0, 0), verts=48, bevel=0.0):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=depth, location=loc, rotation=rot, vertices=verts)
    o = bpy.context.active_object
    o.name = name
    o.data.materials.append(mat)
    bpy.ops.object.shade_smooth()
    if bevel:
        add_mod(o, "BEVEL", width=bevel, segments=3, limit_method="ANGLE")
        o.data.polygons.foreach_set("use_smooth", [True] * len(o.data.polygons))
        add_mod(o, "WEIGHTED_NORMAL")
    return o


def box(name, size, loc, mat, bevel=0.015, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.name = name
    o.scale = size
    bpy.ops.object.transform_apply(scale=True)
    o.data.materials.append(mat)
    if bevel:
        add_mod(o, "BEVEL", width=bevel, segments=4)
        bpy.ops.object.shade_smooth()
        add_mod(o, "WEIGHTED_NORMAL")
    return o


def curve_obj(name, pts_list, radius, mat, res=3):
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = radius
    cu.bevel_resolution = res
    cu.resolution_u = 6
    for pts in pts_list:
        sp = cu.splines.new("POLY")
        sp.points.add(len(pts) - 1)
        for p, q in zip(sp.points, pts):
            p.co = (*q, 1)
    cu.use_fill_caps = True
    o = bpy.data.objects.new(name, cu)
    sc.collection.objects.link(o)
    o.data.materials.append(mat)
    return o


# ---------------------------------------------------------------- cây dứa
LEAF = leaf_material("leaf", (0.42, 0.50, 0.30), (0.16, 0.34, 0.18), (0.08, 0.22, 0.13), red_tip=0.5)
LEAF_Y = leaf_material("leaf_young", (0.55, 0.62, 0.35), (0.25, 0.45, 0.22), (0.14, 0.34, 0.18))


def fruit_material():
    m, nt, N, Lk, b = nodes_mat("fruit")
    tc = N.new("ShaderNodeTexCoord")
    vor = N.new("ShaderNodeTexVoronoi")
    vor.inputs["Scale"].default_value = 26
    Lk.new(tc.outputs["Object"], vor.inputs["Vector"])
    col = ramp(nt, vor.outputs["Distance"], [(0.0, (0.82, 0.52, 0.10)), (0.32, (0.70, 0.40, 0.06)), (0.48, (0.30, 0.25, 0.06)), (0.6, (0.18, 0.20, 0.07))])
    Lk.new(col.outputs["Color"], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = 0.5
    b.inputs["Coat Weight"].default_value = 0.2
    inv = N.new("ShaderNodeMath")
    inv.operation = "SUBTRACT"
    inv.inputs[0].default_value = 1
    Lk.new(vor.outputs["Distance"], inv.inputs[1])
    bump(nt, b, inv.outputs["Value"], 0.9, 0.02)
    return m


FRUIT = fruit_material()
STALK = simple("stalk", (0.30, 0.38, 0.20), 0.6)


def pineapple(name, with_fruit=True, seed=1):
    r = random.Random(seed)
    parts = []
    n = 44
    for i in range(n):
        k = i / n
        L = 0.95 - 0.45 * k + r.uniform(-0.06, 0.06)
        a0 = math.radians(58 - 46 * k + r.uniform(-5, 5))
        droop = math.radians(55 - 25 * k + r.uniform(-8, 8))
        o = leaf(f"{name}_l{i}", L, 0.055 - 0.012 * k, a0, droop, LEAF if k < 0.75 else LEAF_Y, twist=r.uniform(-0.6, 0.6))
        o.rotation_euler = (0, 0, i * GOLDEN + r.uniform(-0.05, 0.05))
        o.location = (0, 0, 0.04 + 0.22 * k)
        parts.append(o)
    if with_fruit:
        bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=40, radius=0.1, location=(0, 0, 0.62))
        f = bpy.context.active_object
        f.scale = (1, 1, 1.45)
        f.data.materials.append(FRUIT)
        bpy.ops.object.shade_smooth()
        parts.append(f)
        parts.append(cyl(f"{name}_ped", 0.022, 0.32, (0, 0, 0.32), STALK, verts=16))
        for j in range(20):
            kk = j / 20
            o = leaf(f"{name}_c{j}", 0.16 - 0.08 * kk, 0.02, math.radians(40 - 30 * kk), math.radians(20), LEAF_Y, n=14, twist=0.3)
            o.rotation_euler = (0, 0, j * GOLDEN)
            o.location = (0, 0, 0.75 + 0.03 * kk)
            parts.append(o)
    return join(parts, name)


# ---------------------------------------------------------------- dựng cảnh
def world(rgb, strength):
    w = bpy.data.worlds.new("w")
    w.use_nodes = True
    sc.world = w
    bg = w.node_tree.nodes["Background"]
    bg.inputs["Color"].default_value = (*rgb, 1)
    bg.inputs["Strength"].default_value = strength


def sky_world(horizon, zenith, strength):
    """Bầu trời chuyển màu (chân trời ấm → đỉnh xanh nhạt): rẻ, tất định, không cần mô hình khí quyển."""
    w = bpy.data.worlds.new("sky")
    w.use_nodes = True
    sc.world = w
    nt = w.node_tree
    N, Lk = nt.nodes, nt.links
    tc = N.new("ShaderNodeTexCoord")
    sep = N.new("ShaderNodeSeparateXYZ")
    Lk.new(tc.outputs["Generated"], sep.inputs["Vector"])
    r = ramp(nt, sep.outputs["Z"], [(0.0, horizon), (0.12, horizon), (0.45, zenith), (1.0, zenith)])
    bg = N["Background"]
    Lk.new(r.outputs["Color"], bg.inputs["Color"])
    bg.inputs["Strength"].default_value = strength


def light(kind, loc, rot, energy, rgb=(1, 1, 1), size=1.0, angle=None):
    ld = bpy.data.lights.new(kind, kind)
    ld.energy = energy
    ld.color = rgb
    if kind == "AREA":
        ld.size = size
    if angle is not None:
        ld.angle = angle
    o = bpy.data.objects.new(kind, ld)
    o.location, o.rotation_euler = loc, rot
    sc.collection.objects.link(o)
    return o


def camera(lens, keys, focus_obj=None, fstop=2.8):
    cd = bpy.data.cameras.new("cam")
    cd.lens = lens
    cam = bpy.data.objects.new("cam", cd)
    sc.collection.objects.link(cam)
    sc.camera = cam
    tgt = bpy.data.objects.new("target", None)
    sc.collection.objects.link(tgt)
    c = cam.constraints.new("TRACK_TO")
    c.target, c.track_axis, c.up_axis = tgt, "TRACK_NEGATIVE_Z", "UP_Y"
    for f, loc, look in keys:
        cam.location = loc
        cam.keyframe_insert("location", frame=f)
        tgt.location = look
        tgt.keyframe_insert("location", frame=f)
    cd.dof.use_dof = True
    cd.dof.aperture_fstop = fstop
    cd.dof.focus_object = focus_obj or tgt
    return cam


def studio_floor(rgb):
    # nền cong liền mạch (sàn + phông)
    verts, faces = [], []
    xs = [-12 + i * 0.5 for i in range(53)]
    prof = []
    for j in range(30):
        a = j / 29
        if a < 0.6:
            prof.append((-4 + a / 0.6 * 6, 0.0))
        else:
            t = (a - 0.6) / 0.4 * math.pi / 2
            prof.append((2 + math.sin(t) * 1.5, (1 - math.cos(t)) * 1.5 + (a - 0.6) * 4))
    for x in xs:
        for (y, z) in prof:
            verts.append((x, y, z))
    n = len(prof)
    for i in range(len(xs) - 1):
        for j in range(n - 1):
            a = i * n + j
            faces.append((a, a + n, a + n + 1, a + 1))
    return mesh_obj("floor", verts, faces, simple("floor", rgb, 0.55))


def finish(frame_end=FRAMES):
    r = sc.render
    r.engine = "CYCLES"
    r.resolution_x, r.resolution_y = RES
    r.resolution_percentage = 100
    r.fps = 30
    r.image_settings.file_format = "JPEG"
    r.image_settings.quality = 94
    r.use_persistent_data = True
    cy = sc.cycles
    cy.device = "CPU"
    if "--gpu" in ARGS:  # nhanh hơn nhiều nếu có card NVIDIA; ảnh khác CPU chút ít do nhiễu
        pr = bpy.context.preferences.addons["cycles"].preferences
        pr.compute_device_type = "OPTIX"
        pr.get_devices()
        for d in pr.devices:
            d.use = d.type == "OPTIX"
        cy.device = "GPU"
    cy.samples = SAMPLES
    cy.adaptive_threshold = 0.03
    cy.use_denoising = True
    cy.max_bounces, cy.diffuse_bounces, cy.glossy_bounces, cy.transmission_bounces = 6, 3, 3, 4
    cy.caustics_reflective = cy.caustics_refractive = False
    sc.view_settings.view_transform = "AgX"
    sc.view_settings.look = "AgX - Medium High Contrast"
    sc.frame_start, sc.frame_end = FROM, frame_end
    OUT.mkdir(parents=True, exist_ok=True)
    if STILL >= 0:
        sc.frame_set(STILL)
        r.filepath = str(OUT / f"{SHOT}_still_{STILL:04d}.jpg")
        bpy.ops.render.render(write_still=True)
    else:
        r.filepath = str(OUT / f"{SHOT}_")
        bpy.ops.render.render(animation=True)


def ease(f0, f1, f):
    t = min(1, max(0, (f - f0) / (f1 - f0)))
    return t * t * (3 - 2 * t)


# ================================================================ CẢNH 1: ruộng dứa
if SHOT == "field":
    sky_world((1.0, 0.80, 0.58), (0.36, 0.52, 0.72), 0.9)
    light("SUN", (0, 0, 10), (math.radians(72), 0, math.radians(-35)), 4.6, (1.0, 0.80, 0.58), angle=math.radians(3))
    # đất đỏ bazan
    m, nt, N, Lk, b = nodes_mat("soil")
    noi = N.new("ShaderNodeTexNoise")
    noi.inputs["Scale"].default_value = 6
    noi.inputs["Detail"].default_value = 12
    col = ramp(nt, noi.outputs["Fac"], [(0.3, (0.20, 0.09, 0.05)), (0.55, (0.36, 0.18, 0.09)), (0.75, (0.46, 0.27, 0.15))])
    Lk.new(col.outputs["Color"], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = 0.95
    n2 = N.new("ShaderNodeTexNoise")
    n2.inputs["Scale"].default_value = 60
    n2.inputs["Detail"].default_value = 8
    bump(nt, b, n2.outputs["Fac"], 0.6, 0.02)
    bpy.ops.mesh.primitive_plane_add(size=60)
    ground = bpy.context.active_object
    ground.data.materials.append(m)
    # luống đất nhô lên theo hàng
    for row in range(-6, 7):
        box(f"bed{row}", (0.75, 40, 0.12), (row * 1.1, 8, 0.0), m, bevel=0.05)

    hero = pineapple("hero", True, seed=7)
    hero.location = (0, 0, 0.04)
    hero.scale = (1.05, 1.05, 1.05)
    variants = [hero] + [pineapple(f"var{i}", i % 2 == 0, seed=20 + i) for i in range(3)]
    for v in variants[1:]:
        v.hide_render = True  # mẫu gốc; ruộng dùng bản sao liên kết
    rr = random.Random(5)
    for row in range(-9, 10):
        for k in range(-3, 48):
            x, y = row * 1.1 + rr.uniform(-0.08, 0.08), k * 0.55 + rr.uniform(-0.08, 0.08)
            if abs(x) < 0.4 and abs(y) < 0.4:
                continue
            src = variants[1 + rr.randrange(3)]
            o = bpy.data.objects.new(f"p{row}_{k}", src.data)  # bản sao liên kết (instance)
            o.location = (x, y, 0.05)
            o.rotation_euler = (rr.uniform(-0.05, 0.05), rr.uniform(-0.05, 0.05), rr.uniform(0, 6.28))
            o.scale = [rr.uniform(0.85, 1.1)] * 3
            sc.collection.objects.link(o)
    focus = bpy.data.objects.new("focus", None)
    focus.location = (0, 0, 0.5)
    sc.collection.objects.link(focus)
    camera(30, [(1, (2.35, -3.1, 1.3), (-0.55, 0.35, 0.42)), (FRAMES, (1.7, -2.3, 1.05), (-0.4, 0.25, 0.45))], focus_obj=focus, fstop=2.8)
    finish()

# ================================================================ CẢNH 2: máy tách xơ
elif SHOT == "decort":
    world((0.03, 0.09, 0.07), 0.6)
    studio_floor((0.05, 0.12, 0.09))
    light("AREA", (-2.2, -3.0, 3.2), (math.radians(55), 0, math.radians(-35)), 900, (1.0, 0.92, 0.82), size=2.5)
    light("AREA", (2.6, 1.8, 2.6), (math.radians(-55), 0, math.radians(140)), 650, (0.75, 0.88, 1.0), size=2.0)
    light("AREA", (0.5, -3.5, 0.8), (math.radians(85), 0, 0), 120, (1, 1, 1), size=3)

    BLUE = simple("paint_blue", (0.010, 0.030, 0.075), 0.55, coat=0.25)  # xanh công nghiệp như máy VietFiber, sơn mờ
    STEEL = simple("steel", (0.62, 0.64, 0.66), 0.28, metal=1.0)
    DARK = simple("dark_steel", (0.08, 0.09, 0.10), 0.45, metal=0.7)
    RUBBER = simple("rubber", (0.025, 0.025, 0.025), 0.7)
    YELLOW = simple("safety", (0.85, 0.62, 0.05), 0.4)
    m, nt, N, Lk, b = nodes_mat("raw_fibre")
    b.inputs["Base Color"].default_value = (0.78, 0.71, 0.52, 1)
    b.inputs["Roughness"].default_value = 0.75
    b.inputs["Sheen Weight"].default_value = 0.8
    FIBRE = m

    # khung + băng tải
    for x in (-1.75, -0.95, -0.15):
        for y in (-0.33, 0.33):
            box("leg", (0.06, 0.06, 0.8), (x, y, 0.4), DARK, 0.008)
    for y in (-0.36, 0.36):
        box("rail", (1.75, 0.05, 0.1), (-0.95, y, 0.82), DARK, 0.01)
    for x in (-1.8, -0.1):
        cyl("drum", 0.055, 0.62, (x, 0, 0.83), STEEL, rot=(math.pi / 2, 0, 0))
    box("belt", (1.7, 0.6, 0.03), (-0.95, 0, 0.875), RUBBER, 0.012)
    for i in range(28):
        box("cleat", (0.012, 0.58, 0.012), (-1.78 + i * 0.062, 0, 0.896), RUBBER, 0.003)
    # thân máy
    box("housing", (0.95, 0.9, 0.8), (0.47, 0, 1.05), BLUE, 0.04)
    box("base", (1.05, 0.95, 0.12), (0.47, 0, 0.6), DARK, 0.02)
    for x in (0.05, 0.9):
        for y in (-0.4, 0.4):
            box("leg2", (0.08, 0.08, 0.6), (x, y, 0.3), DARK, 0.01)
    bpy.ops.mesh.primitive_cylinder_add(radius=0.46, depth=0.92, location=(0.47, 0, 1.45), rotation=(math.pi / 2, 0, 0), vertices=64)
    hood = bpy.context.active_object
    hood.data.materials.append(BLUE)
    bpy.ops.object.shade_smooth()
    add_mod(hood, "BEVEL", width=0.02, segments=3, limit_method="ANGLE")
    # khe nạp với cặp trục ép
    box("mouth", (0.06, 0.66, 0.16), (-0.01, 0, 0.93), DARK, 0.01)
    cyl("roll_top", 0.05, 0.6, (-0.05, 0, 0.97), STEEL, rot=(math.pi / 2, 0, 0))
    cyl("roll_bot", 0.05, 0.6, (-0.05, 0, 0.87), STEEL, rot=(math.pi / 2, 0, 0))
    for i in range(18):
        a = i / 18 * math.tau
        box("flute", (0.008, 0.6, 0.008), (-0.05 + 0.05 * math.cos(a), 0, 0.97 + 0.05 * math.sin(a)), STEEL, 0.002)
    # động cơ + che đai
    cyl("motor", 0.13, 0.34, (0.72, -0.66, 0.42), DARK, rot=(math.pi / 2, 0, 0), bevel=0.01)
    for i in range(8):
        cyl("fin", 0.142, 0.012, (0.72, -0.52 - i * 0.035, 0.42), DARK, rot=(math.pi / 2, 0, 0))
    # cửa xơ ra + máng
    box("chute", (0.32, 0.6, 0.05), (1.07, 0, 0.83), STEEL, 0.01, rot=(0, math.radians(18), 0))
    box("plate", (0.22, 0.14, 0.004), (0.47, -0.452, 1.2), simple("plate", (0.85, 0.85, 0.8), 0.3, metal=1.0), 0.002)
    # bu lông trang trí
    for x in (0.05, 0.89):
        for z in (0.7, 1.4):
            cyl("bolt", 0.014, 0.02, (x, -0.455, z), STEEL, rot=(math.pi / 2, 0, 0), verts=6)
    # xơ thô ra khỏi máy
    rr = random.Random(3)
    strands = []
    for i in range(260):
        y0, z0 = rr.uniform(-0.26, 0.26), rr.uniform(0.84, 0.9)
        L = rr.uniform(0.5, 0.95)
        pts = []
        for j in range(14):
            t = j / 13
            x = 1.08 + t * L * 0.75
            z = z0 - 0.1 * t - (t ** 2) * L * 0.9 + rr.uniform(-0.004, 0.004)
            pts.append((x, y0 * (1 + 0.3 * t) + math.sin(t * 5 + i) * 0.01, max(0.02, z)))
        strands.append(pts)
    curve_obj("fibre_out", strands, 0.0022, FIBRE)
    # đống xơ dưới máng
    for i in range(140):
        a, rad = rr.uniform(0, math.tau), rr.uniform(0, 0.28)
        cx, cy = 1.75 + rad * math.cos(a), rad * math.sin(a) * 1.3
        pts = [(cx + 0.25 * math.cos(a + t), cy + 0.25 * math.sin(a + t) * 0.6, 0.02 + 0.08 * math.sin(t * 2) ** 2 * (1 - rad)) for t in [k * 0.25 for k in range(9)]]
        strands.append(pts)
    curve_obj("fibre_pile", strands[260:], 0.0025, FIBRE)

    # lá trên băng tải, chạy vào máy
    leaves = []
    bpy.context.preferences.edit.keyframe_new_interpolation_type = "LINEAR"
    for i in range(7):
        o = leaf(f"belt_leaf{i}", rr.uniform(0.75, 0.95), 0.06, math.radians(90), math.radians(rr.uniform(-8, 8)), LEAF, n=24, channel=0.12, flat=True)
        o.rotation_euler = (0, 0, rr.uniform(-0.12, 0.12))
        y = rr.uniform(-0.18, 0.18)
        x0 = -2.4 + i * 0.42
        for f in (1, FRAMES):
            o.location = (x0 + (f - 1) * 0.0085, y, 0.905)
            o.keyframe_insert("location", frame=f)
        leaves.append(o)
    # cắt phần lá đã vào trong thân máy
    for o in leaves:
        mod = o.modifiers.new("cut", "BOOLEAN")
        mod.operation = "DIFFERENCE"
        mod.object = bpy.data.objects["housing"]
    bpy.context.preferences.edit.keyframe_new_interpolation_type = "BEZIER"
    camera(30, [(1, (-2.7, -3.5, 2.0), (-0.35, 0.0, 0.92)), (FRAMES, (-0.5, -3.7, 1.75), (0.75, 0.0, 0.85))], fstop=5.0)
    finish()

# ================================================================ CẢNH 3: thùng cúi + thẻ hồ sơ lô
elif SHOT == "can":
    world((0.03, 0.09, 0.07), 0.6)
    studio_floor((0.05, 0.12, 0.09))
    light("AREA", (-2.0, -2.6, 3.0), (math.radians(50), 0, math.radians(-38)), 750, (1.0, 0.92, 0.82), size=2.5)
    light("AREA", (2.2, 1.6, 2.4), (math.radians(-55), 0, math.radians(140)), 550, (0.75, 0.88, 1.0), size=2.0)
    light("AREA", (0.0, -3.0, 2.6), (math.radians(40), 0, 0), 160, (1, 1, 1), size=3)

    GOLD = simple("can_body", (0.78, 0.76, 0.70), 0.32, coat=0.5)  # thân kem, viền vàng thương hiệu
    BAND = simple("can_band", (0.80, 0.50, 0.08), 0.3, metal=0.6, coat=0.4)
    STEEL = simple("steel", (0.62, 0.64, 0.66), 0.25, metal=1.0)
    RUBBER = simple("rubber", (0.03, 0.03, 0.03), 0.6)
    m, nt, N, Lk, b = nodes_mat("sliver")
    b.inputs["Base Color"].default_value = (0.93, 0.90, 0.81, 1)
    b.inputs["Roughness"].default_value = 0.85
    b.inputs["Sheen Weight"].default_value = 1.0
    b.inputs["Sheen Roughness"].default_value = 0.35
    b.inputs["Subsurface Weight"].default_value = 0.15
    tc = N.new("ShaderNodeTexCoord")
    wv = N.new("ShaderNodeTexWave")
    wv.inputs["Scale"].default_value = 180
    wv.inputs["Distortion"].default_value = 6
    Lk.new(tc.outputs["Object"], wv.inputs["Vector"])
    bump(nt, b, wv.outputs["Fac"], 0.35, 0.003)
    SLIVER = m

    R, H = 0.32, 0.9
    bpy.ops.mesh.primitive_cylinder_add(radius=R, depth=H, location=(0, 0, H / 2 + 0.06), vertices=96, end_fill_type="NOTHING")
    can = bpy.context.active_object
    can.data.materials.append(GOLD)
    bpy.ops.object.shade_smooth()
    add_mod(can, "SOLIDIFY", thickness=0.012)
    add_mod(can, "BEVEL", width=0.004, segments=2, limit_method="ANGLE")
    for z in (0.07, H + 0.055):
        bpy.ops.mesh.primitive_torus_add(major_radius=R + 0.004, minor_radius=0.014, location=(0, 0, z), major_segments=96)
        t = bpy.context.active_object
        t.data.materials.append(STEEL)
        bpy.ops.object.shade_smooth()
    for z in (0.3, 0.6):
        bpy.ops.mesh.primitive_torus_add(major_radius=R + 0.002, minor_radius=0.006, location=(0, 0, z), major_segments=96)
        t = bpy.context.active_object
        t.data.materials.append(BAND)
        bpy.ops.object.shade_smooth()
    cyl("bottom", R, 0.02, (0, 0, 0.065), GOLD)
    for k in range(4):
        a = k * math.pi / 2 + math.pi / 4
        cyl("wheel", 0.03, 0.025, (0.22 * math.cos(a), 0.22 * math.sin(a), 0.03), RUBBER, rot=(math.pi / 2, 0, a))
    # cúi xếp vòng (quỹ đạo cycloid của máy cuộn cúi), dâng nhẹ quá miệng thùng
    pts = []
    turns = 11
    for i in range(turns * 48):
        th = i / 48 * math.tau
        ph = th * 0.09
        x = 0.155 * math.cos(ph) + 0.125 * math.cos(th)
        y = 0.155 * math.sin(ph) + 0.125 * math.sin(th)
        z = H + 0.0 + i / (turns * 48) * 0.05 + 0.012 * math.sin(th * 0.5)
        pts.append((x, y, z))
    curve_obj("sliver_top", [pts], 0.022, SLIVER, res=4)
    # lớp cúi bên dưới (nhìn thấy qua khe)
    lower = [(x, y, z - 0.045) for (x, y, z) in pts[::-1]]
    curve_obj("sliver_low", [[(0.98 * x, 0.98 * y, z) for (x, y, z) in lower]], 0.022, SLIVER, res=3)
    # thẻ hồ sơ lô
    m, nt, N, Lk, b = nodes_mat("tag")
    img = N.new("ShaderNodeTexImage")
    img.image = bpy.data.images.load(str((HERE.parent / "assets" / "tag-lo.png").resolve()))
    Lk.new(img.outputs["Color"], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = 0.6
    bpy.ops.mesh.primitive_plane_add(size=1, location=(-0.16, -R - 0.012, H - 0.12), rotation=(math.pi / 2, 0, math.radians(-8)))
    tag = bpy.context.active_object
    tag.scale = (0.15, 0.205, 1)
    tag.data.materials.append(m)
    add_mod(tag, "SOLIDIFY", thickness=0.002)
    curve_obj("string", [[(-0.16, -R - 0.01, H - 0.02), (-0.16, -R - 0.012, H + 0.05)]], 0.0015, simple("twine", (0.6, 0.5, 0.35), 0.8))
    # búp sợi bên cạnh
    m, nt, N, Lk, b = nodes_mat("yarn")
    b.inputs["Base Color"].default_value = (0.92, 0.88, 0.78, 1)
    b.inputs["Roughness"].default_value = 0.8
    b.inputs["Sheen Weight"].default_value = 1.0
    tc = N.new("ShaderNodeTexCoord")
    mul = N.new("ShaderNodeMath")
    mul.operation = "MULTIPLY"
    waves = []
    for ang in (35, -35):
        mp = N.new("ShaderNodeMapping")
        mp.inputs["Rotation"].default_value = (0, math.radians(ang), 0)
        Lk.new(tc.outputs["Object"], mp.inputs["Vector"])
        wv = N.new("ShaderNodeTexWave")
        wv.inputs["Scale"].default_value = 90
        wv.inputs["Distortion"].default_value = 0.4
        Lk.new(mp.outputs["Vector"], wv.inputs["Vector"])
        waves.append(wv)
    Lk.new(waves[0].outputs["Fac"], mul.inputs[0])
    Lk.new(waves[1].outputs["Fac"], mul.inputs[1])
    bump(nt, b, mul.outputs["Value"], 0.5, 0.004)
    YARN = m
    bpy.ops.mesh.primitive_cone_add(radius1=0.13, radius2=0.055, depth=0.27, location=(0.02, -0.78, 0.145), vertices=96)
    cone = bpy.context.active_object
    cone.data.materials.append(YARN)
    bpy.ops.object.shade_smooth()
    add_mod(cone, "BEVEL", width=0.012, segments=4, limit_method="ANGLE")
    cyl("core", 0.03, 0.31, (0.02, -0.78, 0.165), simple("paper", (0.55, 0.40, 0.25), 0.8))
    camera(40, [(1, (1.55, -3.4, 2.4), (-0.55, -0.1, 0.5)), (FRAMES, (1.05, -3.2, 1.25), (-0.5, -0.3, 0.46))], focus_obj=tag, fstop=4.0)
    finish()
