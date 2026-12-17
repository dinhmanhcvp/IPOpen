"""Kiểm tra GLB: mỗi node gồm bao nhiêu mảnh rời (đảo lưới), mảnh nào không chạm mảnh nào khác trong cùng cụm.

Chạy: blender --background --python art/inspect_glb.py -- public/models/journey.glb [--render out_dir]
Cụm = tiền tố tên node trước dấu "_" (plant, decort, can, cone; "leaf" là cụm riêng).
--render: chụp ảnh từng cụm (Workbench) để so sánh trước/sau.
"""
import math
import os
import sys
from collections import defaultdict

import bmesh
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

ARGS = sys.argv[sys.argv.index("--") + 1:]
GLB = ARGS[0]
RENDER = ARGS[ARGS.index("--render") + 1] if "--render" in ARGS else None
TOUCH = 0.006  # m: hai mảnh cách nhau ≤ 6 mm coi là chạm

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=os.path.abspath(GLB))
meshes = [o for o in bpy.context.scene.objects if o.type == "MESH"]


def group_of(o):
    top = o
    while top.parent:
        top = top.parent
    return top.name.split("_")[0] if top is o else top.name


islands = []  # (group, node, idx, bvh, bbox_min, bbox_max, nverts)
for o in meshes:
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bm.transform(o.matrix_world)
    bm.verts.ensure_lookup_table()
    seen, parts = set(), []
    for v in bm.verts:
        if v.index in seen:
            continue
        stack, comp = [v], []
        seen.add(v.index)
        while stack:
            x = stack.pop()
            comp.append(x)
            for e in x.link_edges:
                y = e.other_vert(x)
                if y.index not in seen:
                    seen.add(y.index)
                    stack.append(y)
        parts.append(comp)
    for k, comp in enumerate(parts):
        ids = {v.index for v in comp}
        pts = [v.co.copy() for v in comp]
        faces = [[v.index for v in f.verts] for f in bm.faces if f.verts[0].index in ids]
        remap = {v.index: i for i, v in enumerate(comp)}
        tree = BVHTree.FromPolygons(pts, [[remap[i] for i in f] for f in faces]) if faces else None
        lo = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
        hi = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
        islands.append((group_of(o), o.name, k, tree, lo, hi, pts))
    bm.free()

by_group = defaultdict(list)
for isl in islands:
    by_group[isl[0]].append(isl)


def near(a, b):
    lo1, hi1, lo2, hi2 = a[4], a[5], b[4], b[5]
    if any(lo1[i] - TOUCH > hi2[i] or lo2[i] - TOUCH > hi1[i] for i in range(3)):
        return False
    if a[3] is None or b[3] is None:
        return False
    if a[3].overlap(b[3]):
        return True
    for src, dst in ((a, b), (b, a)):  # cả hai chiều: đỉnh thưa của mảnh này có thể nằm xa mặt mảnh kia
        for p in src[6][::max(1, len(src[6]) // 800)]:
            if dst[3].find_nearest(p, TOUCH)[0] is not None:
                return True
    return False


report = {}
for g, isl in sorted(by_group.items()):
    # cụm liền khối = đồ thị "chạm nhau" liên thông
    n = len(isl)
    adj = [[] for _ in range(n)]
    for i in range(n):
        for j in range(i + 1, n):
            if near(isl[i], isl[j]):
                adj[i].append(j)
                adj[j].append(i)
    comp_id, c = [-1] * n, 0
    for s in range(n):
        if comp_id[s] >= 0:
            continue
        stack = [s]
        comp_id[s] = c
        while stack:
            x = stack.pop()
            for y in adj[x]:
                if comp_id[y] < 0:
                    comp_id[y] = c
                    stack.append(y)
        c += 1
    sizes = defaultdict(int)
    for k in comp_id:
        sizes[k] += 1
    main = max(sizes, key=sizes.get)
    lo = Vector([min(i[4][a] for i in isl) for a in range(3)])
    hi = Vector([max(i[5][a] for i in isl) for a in range(3)])
    print(f"\n== {g}: {n} mảnh, {c} khối liên thông, bbox {tuple(round(x, 3) for x in lo)} → {tuple(round(x, 3) for x in hi)}")
    nodes = defaultdict(int)
    for i in isl:
        nodes[i[1]] += 1
    for nm, k in nodes.items():
        print(f"   node {nm}: {k} mảnh")
    stray = [isl[i] for i in range(n) if comp_id[i] != main]
    for s in stray[:80]:
        print(f"   RỜI  {s[1]}#{s[2]}  {len(s[6])} đỉnh  bbox {tuple(round(x, 3) for x in s[4])} → {tuple(round(x, 3) for x in s[5])}")
    if len(stray) > 80:
        print(f"   … và {len(stray) - 80} mảnh rời nữa")
    report[g] = (n, c, len(stray))
print("\nTÓM TẮT", {g: f"{v[0]} mảnh / {v[1]} khối / {v[2]} rời" for g, v in report.items()})

if RENDER:
    os.makedirs(RENDER, exist_ok=True)
    sc = bpy.context.scene
    sc.render.engine = "BLENDER_WORKBENCH"
    sc.display.shading.light = "STUDIO"
    sc.display.shading.color_type = "MATERIAL"
    sc.display.shading.show_cavity = True
    sc.display.shading.show_object_outline = True
    sc.render.resolution_x, sc.render.resolution_y = 900, 640
    sc.render.film_transparent = False
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    sc.collection.objects.link(cam)
    sc.camera = cam
    for g, isl in by_group.items():
        names = {i[1] for i in isl}
        for o in meshes:
            o.hide_render = o.name not in names
        lo = Vector([min(i[4][a] for i in isl) for a in range(3)])
        hi = Vector([max(i[5][a] for i in isl) for a in range(3)])
        c, r = (lo + hi) / 2, (hi - lo).length / 2
        d = Vector((1.0, -1.35, 0.75)).normalized()
        cam.location = c + d * r * 3.1
        cam.rotation_euler = (c - cam.location).to_track_quat("-Z", "Y").to_euler()
        sc.render.filepath = os.path.join(os.path.abspath(RENDER), f"{g}.png")
        bpy.ops.render.render(write_still=True)
