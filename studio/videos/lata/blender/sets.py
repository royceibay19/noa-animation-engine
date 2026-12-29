# Ang Lata ni Lola: the places, built as real 3D sets and path-traced in Blender (Cycles), one plate per camera shot.
#   blender -b --python sets.py -- <out folder> [--shots hook,care] [--percent 100] [--samples 96]
# Writes <shot>-bg.png, <shot>-fg.png (things in front of the people), the props they hold, and layout.json
# (where each character must be drawn, projected from the same camera).
import bpy, sys, math, json, random, os
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view

args = sys.argv[sys.argv.index('--') + 1:]
OUT = args[0]
opt = lambda n, d: args[args.index(n) + 1] if n in args else d
ONLY = opt('--shots', '')
PERCENT = int(opt('--percent', 100))
SAMPLES = int(opt('--samples', 96))
FONT = None

# ---------------------------------------------------------------- materials
def lin(h):
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4 for v in c) + (1,)

MATS = {}
def mat(color, rough=.6, metal=0.0, grain=0.0, scale=6.0, bump=0.0, stretch=(1, 1, 1), emit=0.0, trans=0.0):
    """A surface: `grain` varies the colour with noise, `bump` roughens it, `stretch` draws the noise into wood grain."""
    key = (color, rough, metal, grain, scale, bump, stretch, emit, trans)
    if key in MATS:
        return MATS[key]
    m = bpy.data.materials.new(color)
    m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    b = n['Principled BSDF']
    b.inputs['Base Color'].default_value = lin(color)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if trans:
        b.inputs['Transmission Weight'].default_value = trans
    if emit:
        b.inputs['Emission Color'].default_value = lin(color)
        b.inputs['Emission Strength'].default_value = emit
    if grain or bump:
        co = n.new('ShaderNodeNewGeometry')
        mp = n.new('ShaderNodeMapping')
        mp.inputs['Scale'].default_value = stretch
        l.new(co.outputs['Position'], mp.inputs['Vector'])
        tx = n.new('ShaderNodeTexNoise')
        tx.inputs['Scale'].default_value = scale
        tx.inputs['Detail'].default_value = 8
        tx.inputs['Roughness'].default_value = .65
        l.new(mp.outputs['Vector'], tx.inputs['Vector'])
        if grain:
            ramp = n.new('ShaderNodeValToRGB')
            c = lin(color)
            ramp.color_ramp.elements[0].position = .32
            ramp.color_ramp.elements[0].color = tuple(v * (1 - grain) for v in c[:3]) + (1,)
            ramp.color_ramp.elements[1].position = .7
            ramp.color_ramp.elements[1].color = tuple(min(1, v * (1 + grain * .7)) for v in c[:3]) + (1,)
            l.new(tx.outputs['Fac'], ramp.inputs['Fac'])
            l.new(ramp.outputs['Color'], b.inputs['Base Color'])
        if bump:
            bp = n.new('ShaderNodeBump')
            bp.inputs['Strength'].default_value = bump
            bp.inputs['Distance'].default_value = .02
            l.new(tx.outputs['Fac'], bp.inputs['Height'])
            l.new(bp.outputs['Normal'], b.inputs['Normal'])
    MATS[key] = m
    return m

wood = lambda c, r=.45: mat(c, r, grain=.45, scale=5, bump=.25, stretch=(1, 1, 14))
wood_x = lambda c, r=.45: mat(c, r, grain=.45, scale=5, bump=.25, stretch=(1, 14, 14))
plaster = lambda c: mat(c, .88, grain=.3, scale=2.2, bump=.55)
metal = lambda c, r=.3: mat(c, r, metal=.9, grain=.12, scale=18)
plastic = lambda c, r=.32: mat(c, r)
paint = lambda c, r=.55: mat(c, r, grain=.08, scale=9, bump=.06)

# ---------------------------------------------------------------- geometry
def _finish(o, m, bev=0.0, smooth=True):
    if m:
        o.data.materials.append(m)
    if bev:
        md = o.modifiers.new('bevel', 'BEVEL')
        md.width, md.segments, md.limit_method = bev, 3, 'ANGLE'
    if smooth:
        for p in o.data.polygons:
            p.use_smooth = True
        if hasattr(o.data, 'set_sharp_from_angle'):
            o.data.set_sharp_from_angle(angle=math.radians(35))
    return o

def mesh(name, verts, faces, m, bev=0.0, smooth=True):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.update()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    return _finish(o, m, bev, smooth)

def box(x, y, z, sx, sy, sz, m, bev=.008, rz=0.0, ry=0.0):
    v = [(dx * sx / 2, dy * sy / 2, dz * sz / 2) for dx in (-1, 1) for dy in (-1, 1) for dz in (-1, 1)]
    f = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    o = mesh('box', v, f, m, min(bev, min(sx, sy, sz) * .4))
    o.location, o.rotation_euler = (x, y, z), (0, ry, rz)
    return o

def lathe(x, y, z, profile, m, steps=40, scale=(1, 1, 1), rot=(0, 0, 0)):
    """A turned shape from (radius, height) pairs."""
    v, f = [], []
    for r, h in profile:
        for i in range(steps):
            a = i / steps * math.tau
            v.append((math.cos(a) * r, math.sin(a) * r, h))
    for j in range(len(profile) - 1):
        for i in range(steps):
            a, b = j * steps + i, j * steps + (i + 1) % steps
            f.append((a, b, b + steps, a + steps))
    o = mesh('turned', v, f, m)
    o.location, o.scale, o.rotation_euler = (x, y, z), scale, rot
    return o

def cyl(x, y, z, r, h, m, steps=32, rot=(0, 0, 0), r2=None):
    return lathe(x, y, z, [(0, -h / 2), (r * .94, -h / 2), (r, -h / 2 + min(h, r) * .05), (r if r2 is None else r2, h / 2 - min(h, r) * .05), ((r if r2 is None else r2) * .94, h / 2), (0, h / 2)], m, steps, rot=rot)

def ball(x, y, z, r, m, scale=(1, 1, 1), steps=24):
    n = 14
    return lathe(x, y, z, [(math.sin(math.pi * i / n) * r, -math.cos(math.pi * i / n) * r) for i in range(n + 1)], m, steps, scale)

def tube(points, r, m, smooth=True, taper=None):
    cu = bpy.data.curves.new('tube', 'CURVE')
    cu.dimensions, cu.bevel_depth, cu.bevel_resolution, cu.use_fill_caps = '3D', r, 4, True
    sp = cu.splines.new('BEZIER')
    sp.bezier_points.add(len(points) - 1)
    for i, p in enumerate(points):
        bp = sp.bezier_points[i]
        bp.co = p
        bp.handle_left_type = bp.handle_right_type = 'AUTO' if smooth else 'VECTOR'
        if taper:
            bp.radius = taper[i]
    o = bpy.data.objects.new('tube', cu)
    cu.materials.append(m)
    bpy.context.collection.objects.link(o)
    return o

def text(s, x, y, z, size, m, width=None, depth=.003, font=None):
    cu = bpy.data.curves.new('t', 'FONT')
    cu.body, cu.size, cu.align_x, cu.align_y, cu.extrude = s, size, 'CENTER', 'CENTER', depth
    cu.font = bpy.data.fonts.load(font) if font else FONT
    o = bpy.data.objects.new('text', cu)
    cu.materials.append(m)
    o.location, o.rotation_euler = (x, y, z), (math.pi / 2, 0, 0)
    bpy.context.collection.objects.link(o)
    if width:
        bpy.context.view_layer.update()
        if o.dimensions.x > width:
            o.scale = (width / o.dimensions.x,) * 3
    return o

def disc(x, y, z, r, m, depth=.012):
    return cyl(x, y, z, r, depth, m, 48, (math.pi / 2, 0, 0))

# ---------------------------------------------------------------- lights
def area(x, y, z, power, color, size, aim=(0, 0, 1)):
    d = bpy.data.lights.new('area', 'AREA')
    d.energy, d.size, d.color = power, size, lin(color)[:3]
    o = bpy.data.objects.new('area', d)
    o.location = (x, y, z)
    o.rotation_euler = (Vector(aim) - Vector((x, y, z))).to_track_quat('-Z', 'Y').to_euler()
    bpy.context.collection.objects.link(o)
    return o

def point(x, y, z, power, color, size=.08):
    d = bpy.data.lights.new('point', 'POINT')
    d.energy, d.shadow_soft_size, d.color = power, size, lin(color)[:3]
    o = bpy.data.objects.new('point', d)
    o.location = (x, y, z)
    bpy.context.collection.objects.link(o)
    return o

def sun(power, color, direction, angle=2.0):
    d = bpy.data.lights.new('sun', 'SUN')
    d.energy, d.color, d.angle = power, lin(color)[:3], math.radians(angle)
    o = bpy.data.objects.new('sun', d)
    o.rotation_euler = Vector(direction).to_track_quat('-Z', 'Y').to_euler()
    bpy.context.collection.objects.link(o)
    return o

def sky(color, strength):
    w = bpy.data.worlds.new('w')
    bpy.context.scene.world = w
    w.use_nodes = True
    bg = w.node_tree.nodes['Background']
    bg.inputs['Color'].default_value = lin(color)
    bg.inputs['Strength'].default_value = strength

# ---------------------------------------------------------------- shared things
def tiles(colors, size=.34, x0=-3.4, x1=3.4, y0=-2.6, y1=2.8, rough=.28):
    box(0, (y0 + y1) / 2, -.05, x1 - x0, y1 - y0, .06, mat('#4a3a2e', .9), 0)
    r = random.Random(3)
    nx, ny = int((x1 - x0) / size), int((y1 - y0) / size)
    for i in range(nx):
        for j in range(ny):
            c = colors[(i + j) % len(colors)]
            box(x0 + (i + .5) * size, y0 + (j + .5) * size, -.012 + r.uniform(-.001, .001), size - .008, size - .008, .026, mat(c, rough, grain=.22, scale=7, bump=.08), .004)

def planks(x0, x1, z0, z1, y, colors, w=.19, seed=1, vertical=True):
    r = random.Random(seed)
    if vertical:
        x = x0
        while x < x1:
            box(x + w / 2, y + r.uniform(-.004, .004), (z0 + z1) / 2, w - .008, .05, z1 - z0, wood(r.choice(colors), .55), .007)
            x += w
    else:
        z = z0
        while z < z1:
            box((x0 + x1) / 2, y + r.uniform(-.004, .004), z + w / 2, x1 - x0, .05, w - .008, wood_x(r.choice(colors), .55), .007)
            z += w

def beams(y0, y1, z=2.72, color='#3a2010'):
    for y in [y0 + i * .7 for i in range(int((y1 - y0) / .7) + 1)]:
        box(0, y, z, 6.8, .13, .16, wood_x(color))
    for x in (-1.9, 1.9):
        box(x, (y0 + y1) / 2, z - .1, .13, y1 - y0, .13, wood(color))

def capiz(x, y, z, w=.9, h=1.0, glow='#ffe2a8', power=2.2, frame='#3f220e'):
    """A sliding capiz window: pale shell panes behind a dark lattice."""
    box(x, y + .03, z, w, .012, h, mat(glow, .4, emit=power, grain=.25, scale=14), 0)
    nx, nz = 6, 7
    for i in range(nx + 1):
        box(x - w / 2 + i * w / nx, y, z, .014 if i % 3 else .05, .035, h, wood(frame), .003)
    for j in range(nz + 1):
        box(x, y - .004, z - h / 2 + j * h / nz, w, .03, .012 if j % nz else .07, wood(frame), .003)
    box(x, y - .03, z - h / 2 - .06, w + .2, .14, .05, wood(frame))
    box(x, y - .02, z + h / 2 + .06, w + .16, .1, .07, wood(frame))

def frame(x, y, z, w, h, inner='#f3ead6', lines=True, border='#2e1a0c'):
    box(x, y, z, w, .035, h, wood(border, .3))
    box(x, y - .02, z, w - .06, .006, h - .06, paint(inner), 0)
    if lines:
        r = random.Random(int(x * 100 + z * 37))
        for i in range(int((h - .16) / .035)):
            lw = r.uniform(.5, .82) * (w - .1)
            box(x, y - .025, z + h / 2 - .09 - i * .035, lw, .002, .008, mat('#6d5a48', .8), 0)
        disc(x + w * .22, y - .026, z - h / 2 + .08, .025, metal('#d8a23a'), .004)

def clock(x, y, z, r=.15):
    disc(x, y, z, r, wood('#2e1a0c', .25), .05)
    disc(x, y - .03, z, r * .86, paint('#f7f2e4', .3), .006)
    ink = mat('#201a16', .5)
    for i in range(12):
        a = i * math.tau / 12
        box(x + math.sin(a) * r * .7, y - .036, z + math.cos(a) * r * .7, .008, .003, .024, ink, 0, ry=a)
    box(x - r * .17, y - .038, z + r * .1, .013, .003, r * .42, ink, 0, ry=-1.05)
    box(x, y - .04, z + r * .29, .009, .003, r * .6, ink, 0)
    disc(x, y - .043, z, .011, mat('#b8322a', .4), .004)

def monobloc(x, y, color='#e9e5da', rz=0.0, s=1.0):
    m = plastic(color)
    c, sn = math.cos(rz), math.sin(rz)
    at = lambda dx, dy: (x + (dx * c - dy * sn) * s, y + (dx * sn + dy * c) * s)
    px, py = at(0, 0)
    box(px, py, .43 * s, .42 * s, .4 * s, .045 * s, m, .02, rz)
    for dx in (-.17, .17):
        for dy in (-.16, .16):
            a, b = at(dx, dy), at(dx * 1.18, dy * 1.18)
            tube([(b[0], b[1], 0), (a[0], a[1], .42 * s)], .022 * s, m, False)
    for dx in (-.19, .19):
        a = at(dx, .18)
        tube([(a[0], a[1], .43 * s), (a[0], a[1], .86 * s)], .022 * s, m, False)
    for z in (.64, .72, .8):
        px, py = at(0, .18)
        box(px, py, z * s, .4 * s, .03 * s, .05 * s, m, .012, rz)

def table(x, y, z, w, d, color='#7a4a20', cloth=None):
    box(x, y, z - .025, w, d, .05, wood_x(color, .3), .012)
    for dx in (-w / 2 + .06, w / 2 - .06):
        for dy in (-d / 2 + .06, d / 2 - .06):
            box(x + dx, y + dy, (z - .05) / 2, .055, .055, z - .05, wood(color))
    if cloth:
        box(x, y - d / 2 + .004, z - .17, w - .02, .012, .24, mat(cloth, .9, grain=.12, scale=40, bump=.2), .003)

def plant(x, y, z=0.0, s=1.0, seed=2):
    lathe(x, y, z, [(0, 0), (.1 * s, 0), (.14 * s, .2 * s), (.15 * s, .22 * s), (.12 * s, .22 * s), (0, .2 * s)], mat('#a4502c', .8, grain=.25, scale=12, bump=.2))
    r = random.Random(seed)
    for i in range(30):
        a, t = r.uniform(0, math.tau), r.uniform(.25, 1)
        top = (x + math.cos(a) * .22 * s * (1.1 - t * .5), y + math.sin(a) * .22 * s * (1.1 - t * .5), z + (.2 + t * .5) * s)
        tube([(x, y, z + .2 * s), top], .004 * s, mat('#3f6a26', .6), False)
        ball(*top, .06 * s, mat(r.choice(['#3f7a2c', '#4f9a34', '#5c8a24']), .45), (1.2, .5, .7), 12)

def fan(x, y, color='#3e8a9a'):
    m = plastic(color)
    lathe(x, y, 0, [(0, 0), (.19, 0), (.17, .05), (.04, .09), (0, .09)], m)
    cyl(x, y, .55, .022, .95, metal('#c8ccd4'))
    ball(x, y + .03, 1.08, .075, m, (1, 1.2, 1))
    for r in (.07, .14, .2, .235):
        ring = [(x + math.cos(i / 24 * math.tau) * r, y - .07, 1.08 + math.sin(i / 24 * math.tau) * r) for i in range(25)]
        tube(ring, .0035, metal('#d8dce4'))
    for i in range(12):
        a = i / 12 * math.tau
        tube([(x, y - .085, 1.08), (x + math.cos(a) * .235, y - .07, 1.08 + math.sin(a) * .235)], .0025, metal('#d8dce4'), False)
    for i in range(3):
        a = i / 3 * math.tau
        ball(x + math.cos(a) * .11, y - .03, 1.08 + math.sin(a) * .11, .085, mat('#6ab8d8', .15, trans=.5), (1, .12, .7), 16)

def banderitas(x0, x1, y, z, sag=.18, n=16):
    cols = ['#d8323a', '#f2c14e', '#2a8aca', '#3e9a4a', '#e8e2d0']
    zz = lambda u: z - math.sin(u * math.pi) * sag
    tube([(x0 + (x1 - x0) * i / 8, y, zz(i / 8)) for i in range(9)], .004, mat('#3a2c20', .9))
    for i in range(n):
        u = (i + .5) / n
        x, top, w = x0 + (x1 - x0) * u, zz(u), (x1 - x0) / n * .42
        mesh('flaglet', [(x - w, y, top), (x + w, y, top), (x, y + .02, top - .17)], [(0, 1, 2)], mat(cols[i % 5], .75), 0, False)

def philippine_flag(x, y, ztop, w=.7):
    h = w * .55
    cyl(x, y, ztop / 2 + .04, .016, ztop + .06, metal('#d8b04a'))
    ball(x, y, ztop + .08, .035, metal('#f2c14e', .2))
    cyl(x, y, .03, .13, .06, wood('#3a2010'))
    nx, nz = 24, 12
    wave = lambda u: math.sin(u * 9) * .03 * u
    pt = lambda u, v, lift=0.0: (x + .02 + u * w, y + wave(u) - lift, ztop - v * h - u * u * .05)
    for color, lo, hi in (('#0038a8', 0, .5), ('#ce1126', .5, 1)):
        v, f = [], []
        for i in range(nx + 1):
            for j in range(nz // 2 + 1):
                v.append(pt(i / nx, lo + (hi - lo) * j / (nz // 2)))
        k = nz // 2 + 1
        for i in range(nx):
            for j in range(nz // 2):
                a = i * k + j
                f.append((a, a + k, a + k + 1, a + 1))
        mesh('flag', v, f, mat(color, .65))
    reach = h * .866 / w
    v, f = [], []
    n = 10
    for i in range(n + 1):
        u = reach * i / n
        for j in range(n + 1):
            top, bot = .5 * i / n, 1 - .5 * i / n
            v.append(pt(u, top + (bot - top) * j / n, .006))
    for i in range(n):
        for j in range(n):
            a = i * (n + 1) + j
            f.append((a, a + n + 1, a + n + 2, a + 1))
    mesh('chevron', v, f, mat('#f7f4ea', .65))
    gold = mat('#fcd116', .4, emit=.25)
    su, sv = reach * .34, .5
    c = Vector(pt(su, sv, .014))
    disc(c.x, c.y, c.z, h * .09, gold, .004)
    for i in range(8):
        a = i * math.tau / 8
        box(c.x + math.cos(a) * h * .14, c.y - .002, c.z + math.sin(a) * h * .14, h * .09, .003, h * .022, gold, 0, ry=-a)
    for u, vv in ((.05, .09), (.05, .91), (reach * .82, .5)):
        p = pt(u, vv, .012)
        disc(p[0], p[1], p[2], h * .04, gold, .004)

def banana(x, y, z, s=1.0):
    """Two hands of bananas on one stalk, hung from a string."""
    tube([(x, y, z + .5 * s), (x, y, z + .1 * s)], .006, mat('#8a6a3a', .9))
    cyl(x, y, z + .02, .03 * s, .16 * s, mat('#5a6a24', .7))
    r = random.Random(int(x * 91))
    for row, col in ((0, '#f2be18'), (1, '#ffd32a')):
        for k in (-2, -1, 1, 2):
            a = k * .62 + r.uniform(-.05, .05)
            sx, sy = math.sin(a), -math.cos(a) * .5
            base = (x + sx * .02 * s, y + sy * .03 * s, z + (.03 - row * .11) * s)
            mid = (x + sx * .12 * s, y + sy * .12 * s, z - (.11 + row * .11) * s)
            tip = (x + sx * .2 * s, y + sy * .18 * s, z - (.07 + row * .11) * s)
            tube([base, mid, tip], .026 * s, mat(col, .42, grain=.18, scale=30), taper=[.55, 1, .35])
            ball(*tip, .01 * s, mat('#3a2408', .7))

def jar(x, y, z, fill, r=.055, h=.15):
    cyl(x, y, z + h * .45, r * .86, h * .86, mat(fill, .5, grain=.45, scale=45, bump=.4))
    lathe(x, y, z, [(0, 0), (r, 0), (r, h * .85), (r * .7, h), (r * .72, h * 1.04)], mat('#eef6f8', .04, trans=.96))
    cyl(x, y, z + h * 1.08, r * .74, h * .12, metal('#c8ccd4'))

def can(x, y, z, color, r=.05, h=.13):
    cyl(x, y, z + h / 2, r, h, metal('#c8ccd4'))
    cyl(x, y, z + h / 2, r * 1.015, h * .7, paint(color, .4))

def pot(x, y, z, r=.16, lid=True):
    m = metal('#b8bcc4', .28)
    lathe(x, y, z, [(0, 0), (r * .8, 0), (r, r * .2), (r, r * 1.05), (r * 1.06, r * 1.1), (r * .95, r * 1.1)], m)
    if lid:
        ball(x, y, z + r * 1.1, r, m, (1, 1, .3))
        cyl(x, y, z + r * 1.45, r * .16, r * .14, mat('#20180f', .4))
    for s in (-1, 1):
        tube([(x + s * r, y, z + r * .85), (x + s * r * 1.35, y, z + r * .9), (x + s * r, y, z + r * .7)], .012, mat('#20180f', .4))

def dish(x, y, z, sauce, bits, seed=1, w=.25, d=.24):
    lathe(x, y, z, [(0, 0), (w * .42, 0), (w * .5, .05), (w * .53, .06)], metal('#d8dce4', .2), scale=(1, d / w, 1))
    cyl(x, y, z + .03, w * .46, .03, mat(sauce, .25, grain=.35, scale=30))
    r = random.Random(seed)
    for i in range(34):
        a, q = r.uniform(0, math.tau), math.sqrt(r.random()) * w * .38
        box(x + math.cos(a) * q, y + math.sin(a) * q * d / w, z + .055 + r.uniform(0, .025), r.uniform(.022, .045), r.uniform(.022, .045), r.uniform(.018, .032),
            mat(r.choice(bits), .3, grain=.3, scale=60), .008, r.uniform(0, 3))

def plate_of_food(x, y, z):
    lathe(x, y, z, [(0, 0), (.08, 0), (.125, .018), (.13, .022)], paint('#f4f0e6', .18))
    r = random.Random(7)
    for i in range(70):
        a, q = r.uniform(0, math.tau), math.sqrt(r.random()) * .05
        ball(x - .035 + math.cos(a) * q, y + math.sin(a) * q, z + .022 + (.05 - q) * .5, .012, mat('#f6f2e4', .5), (1.3, .8, .7), 8)
    for i in range(7):
        box(x + .05 + r.uniform(-.03, .03), y + r.uniform(-.04, .04), z + .033, .035, .03, .025, mat('#6a3014', .2, grain=.4, scale=60), .008, r.uniform(0, 3))

def glass(x, y, z):
    lathe(x, y, z, [(0, .004), (.03, .004), (.038, .11), (.036, .11), (.029, .012), (0, .012)], mat('#e8f6fa', .02, trans=1.0))
    cyl(x, y, z + .045, .03, .065, mat('#cfe8f0', .02, trans=.95))

# ---------------------------------------------------------------- places
def hall():
    """The barangay hall office."""
    sky('#3a2c22', .35)
    tiles(['#9a4a30', '#b9744c'], .32)
    box(0, 2.33, 1.9, 6.8, .1, 2.0, plaster('#7d9170'), 0)
    planks(-3.4, 3.4, 0, .98, 2.25, ['#6a3c18', '#7a4820', '#5e3414'], .17)
    box(0, 2.2, 1.0, 6.8, .07, .07, wood_x('#3a2010'))
    box(0, 2.2, .05, 6.8, .07, .1, wood_x('#3a2010'))
    for x in (-2.6, 2.6):
        box(x, 1.2, 1.5, .1, 3.6, 3.0, plaster('#748868'), 0)
        box(x * .97, 1.2, .5, .05, 3.6, 1.0, wood('#6a3c18'))
    beams(-.6, 2.2, 2.78)
    capiz(-1.62, 2.24, 1.6, .82, .95, power=3.2)
    # sign, seal, clock, frames, calendar, bulletin board
    box(0, 2.24, 2.5, 1.55, .05, .24, wood_x('#2a1608'))
    box(0, 2.205, 2.5, 1.47, .01, .18, paint('#163a63'), 0)
    text('BARANGAY SAN ROQUE', 0, 2.195, 2.5, .11, mat('#ffe27a', .4, emit=.3), 1.36)
    disc(0, 2.22, 2.06, .24, metal('#e8b84a', .3), .03)
    disc(0, 2.2, 2.06, .222, paint('#1c4a8a', .35), .012)
    disc(0, 2.19, 2.06, .15, paint('#fff4d0', .4), .008)
    disc(0, 2.182, 2.1, .045, mat('#f2a81e', .4, emit=.2), .006)
    mesh('roof', [(-.08, 2.176, 2.03), (.08, 2.176, 2.03), (0, 2.176, 2.11)], [(0, 1, 2)], mat('#b8322a', .5), 0, False)
    box(0, 2.18, 1.99, .11, .006, .08, mat('#8a5424', .5), 0)
    text('BARANGAY', 0, 2.182, 2.245, .036, mat('#fff4d0', .4))
    text('SAN ROQUE', 0, 2.182, 1.875, .036, mat('#fff4d0', .4))
    clock(.62, 2.24, 2.12, .14)
    frame(-.62, 2.25, 2.12, .34, .28)
    for x, z, w, h in ((1.22, 2.12, .34, .42), (1.66, 2.08, .3, .36)):
        frame(x, 2.25, z, w, h)
    box(-.66, 2.25, 1.56, .6, .025, .56, paint('#f8f6ee', .25))
    text('DISYEMBRE', -.66, 2.228, 1.78, .06, mat('#1c4a8a', .5), .5)
    for i in range(31):
        text(str(i + 1), -.9 + (i % 7) * .08, 2.228, 1.68 - (i // 7) * .07, .032, mat('#b8322a' if i % 7 == 0 else '#2a2420', .6))
    box(.72, 2.25, 1.55, .66, .03, .52, wood('#5a3212'))
    box(.72, 2.23, 1.55, .6, .01, .46, mat('#b8864a', .95, grain=.35, scale=60, bump=.5), 0)
    text('PASKILAN', .72, 2.22, 1.73, .055, mat('#2a1608', .6))
    r = random.Random(4)
    for i in range(6):
        px, pz = .52 + (i % 3) * .2, 1.6 - (i // 3) * .2
        box(px, 2.218, pz, .15, .002, .16, paint(r.choice(['#fff8e6', '#ffe98a', '#bfe0f4', '#ffd0d8'])), 0, ry=r.uniform(-.07, .07))
        for l in range(4):
            box(px, 2.214, pz + .04 - l * .026, .1, .001, .006, mat('#6d5a48', .8), 0)
        ball(px, 2.212, pz + .065, .011, plastic('#b8322a'))
    philippine_flag(-.86, 1.98, 2.16, .46)
    # computer desk with printer
    table(-.95, 1.9, .76, .95, .52, '#8a5424')
    box(-1.08, 2.02, 1.07, .46, .05, .3, plastic('#1c1d22', .25))
    box(-1.08, 1.992, 1.07, .42, .004, .26, mat('#bfe0f4', .2, emit=1.3), 0)
    box(-1.08, 1.986, 1.18, .42, .002, .045, mat('#1c4a8a', .4, emit=.8), 0)
    for i in range(6):
        box(-1.1 - (i % 2) * .03, 1.986, 1.12 - i * .03, .32 - (i % 2) * .07, .002, .008, mat('#3a5a7a', .6), 0)
    cyl(-1.08, 2.04, .85, .025, .18, plastic('#1c1d22'))
    box(-1.08, 2.03, .77, .2, .14, .015, plastic('#1c1d22'))
    box(-1.08, 1.76, .775, .38, .14, .022, plastic('#d8d8d2'))
    for i in range(12):
        for j in range(4):
            box(-1.25 + i * .031, 1.72 + j * .029, .79, .023, .022, .008, plastic('#f0f0ea'), .003)
    box(-.67, 1.92, .85, .3, .28, .17, plastic('#e4e4de'))
    box(-.67, 1.98, .99, .22, .02, .15, paint('#fbfaf4'), 0)
    box(-.67, 1.775, .83, .22, .02, .03, plastic('#2a2c32'))
    # filing cabinet, with folders on top
    box(1.38, 1.98, .68, .5, .46, 1.36, metal('#8d96a0', .42), .02)
    for z in (.2, .53, .86, 1.17):
        box(1.38, 1.742, z, .44, .014, .28, metal('#a8b0ba', .4), .008)
        box(1.38, 1.72, z + .07, .15, .03, .025, metal('#e0e4ea', .2))
        box(1.38, 1.732, z - .02, .12, .004, .05, paint('#fbfaf4'), 0)
    for i, c in enumerate(['#b8322a', '#2a6a9a', '#e8b83a', '#3e9a4a']):
        box(1.22 + i * .075, 1.98, 1.51, .055, .3, .27, paint(c), .008)
    # landline on a side table
    table(.82, 1.92, .76, .4, .36, '#8a5424')
    box(.82, 1.9, .8, .26, .2, .08, plastic('#a8231c', .2), .03)
    for i in range(9):
        cyl(.76 + (i % 3) * .06, 1.795, .84 - (i // 3) * .03, .012, .02, paint('#fff4d0'), rot=(math.pi / 2, 0, 0))
    tube([(.69, 1.9, .9), (.82, 1.9, .93), (.95, 1.9, .9)], .026, plastic('#8a1c16', .2))
    for x in (.69, .95):
        ball(x, 1.9, .885, .045, plastic('#8a1c16', .2))
    tube([(.7, 1.82, .87), (.62, 1.76, .78), (.66, 1.78, .72), (.72, 1.82, .79)], .006, plastic('#3a1c16'))
    monobloc(-1.62, 1.35, rz=-.5)
    monobloc(1.68, 1.25, rz=.55)
    plant(-2.05, 1.85, 0, 1.2)
    # ceiling lamp
    box(0, 1.0, 2.66, .9, .1, .05, mat('#fff4d8', .4, emit=4.0))
    banderitas(-2.4, 2.4, 1.75, 2.93, .2, 20)

def hall_lights():
    area(-1.6, 2.0, 1.75, 45, '#ffd9a0', .8, (.3, .4, .6))
    area(-2.2, -1.4, 2.7, 70, '#ffc078', 1.0, (0, .6, .7))
    area(2.3, -1.0, 2.0, 12, '#c8d8ff', 1.4, (0, 1, 1))
    point(0, 1.0, 2.45, 35, '#ffd9a0', .2)

def karinderya():
    monobloc(-.55, .24, '#c8362e', 0, .92)
    sky('#2c1c12', .3)
    tiles(['#c4b090', '#8a6a4a'], .33, rough=.32)
    planks(-3.4, 3.4, 0, 3.2, 2.34, ['#8a5426', '#9a6230', '#7a4620', '#8e5a2c'], .2, 5)
    for x in (-2.5, 2.5):
        planks_side = plaster('#3e7a6a')
        box(x, 1.2, 1.6, .1, 3.6, 3.2, planks_side, 0)
    beams(-.6, 2.2, 2.76)
    capiz(1.75, 2.28, 1.62, .8, .9, '#ffd890', 2.6)
    # the sign
    box(-.02, 2.28, 2.06, 1.95, .05, .3, wood_x('#3a2010'))
    box(-.02, 2.245, 2.06, 1.85, .012, .23, paint('#b8322a'), 0)
    text('KARINDERYA NI LOLA PILAR', -.02, 2.232, 2.06, .12, mat('#fff4d0', .45, emit=.3), 1.74)
    # shelves of goods
    r = random.Random(11)
    for x, z in ((-1.1, 1.78), (-1.1, 1.4), (.95, 1.78)):
        box(x, 2.2, z, .95, .24, .04, wood_x('#6a3c18'))
        px = x - .4
        while px < x + .42:
            kind = r.random()
            if kind < .45:
                jar(px, 2.18, z + .02, r.choice(['#d8a44a', '#8a3a1a', '#e8d8a0', '#4a2a14', '#c8582a']))
            elif kind < .8:
                can(px, 2.18, z + .02, r.choice(['#b8322a', '#2a6a9a', '#3e8a4a', '#e8b83a']))
            else:
                box(px, 2.18, z + .11, .09, .07, .18, paint(r.choice(['#d8323a', '#f2c14e', '#2a8aca'])), .008)
            px += .125
    # sachets on strings
    for sx, top in ((-.34, 1.88), (.18, 1.88)):
        tube([(sx - .2, 2.1, top), (sx + .2, 2.1, top)], .006, wood('#3a2010'))
        for c in range(4):
            px = sx - .15 + c * .1
            tube([(px, 2.1, top), (px, 2.1, top - .56)], .002, mat('#c8ccd4', .4))
            for k in range(5):
                box(px, 2.09 + (c % 2) * .008, top - .08 - k * .105, .082, .014, .092, mat(r.choice(['#d8323a', '#2a8aca', '#f2c14e', '#3e9a4a', '#8a4aa8', '#f4eedf']), .18, grain=.25, scale=50), .012, r.uniform(-.2, .2))
    banana(-.62, 1.85, 1.72, 1.15)
    banana(.55, 1.8, 1.74, 1.05)
    # pans on the wall
    tube([(.85, 2.26, 1.6), (1.55, 2.26, 1.6)], .008, metal('#3a3c44'))
    for x, rad in ((.95, .11), (1.22, .14), (1.47, .09)):
        disc(x, 2.24, 1.42 - rad * .4, rad, metal('#2a2c32', .38), .05)
        disc(x, 2.21, 1.42 - rad * .4, rad * .78, metal('#4a4c54', .3), .008)
        box(x, 2.24, 1.53 - rad * .1, .028, .02, .14 + (.14 - rad), mat('#20180f', .4))
    # the display case of cooked food
    box(-.34, 1.76, .42, 1.36, .5, .84, wood_x('#2e6a5c', .4), .014)
    for i in range(9):
        box(-.94 + i * .15, 1.502, .42, .006, .004, .8, mat('#1c4238', .7), 0)
    box(-.34, 1.49, .6, 1.1, .02, .17, paint('#fff4d0'))
    text('LUTONG ULAM • KANIN • SABAW', -.34, 1.475, .6, .065, mat('#b8322a', .5), 1.02)
    box(-.34, 1.74, .86, 1.4, .54, .035, metal('#d8dce4', .2))
    for i, (sauce, bits) in enumerate((('#5a2a10', ['#8a4a18', '#6a3414', '#a86a28']), ('#b8381c', ['#e8701c', '#f2a81e', '#c8401c']), ('#d89a1c', ['#f2c838', '#4e9a3a', '#e8701c']), ('#e8e4d4', ['#f8f6ee', '#f4f0e0']))):
        dish(-.84 + i * .333, 1.72, .878, sauce, bits, i + 3, .3, .3)
    for x in (-1.03, -.68, -.34, 0, .35):
        box(x, 1.51, 1.06, .016, .016, .4, metal('#e0e4ea', .15), .003)
    box(-.34, 1.72, 1.27, 1.4, .5, .02, mat('#eef6f8', .02, trans=1.0), .004)
    box(-.34, 1.5, 1.27, 1.42, .03, .03, metal('#e0e4ea', .15))
    point(-.34, 1.62, 1.22, 5, '#ffe2a8', .12)
    # stove and pots
    box(.92, 1.82, .4, .9, .48, .8, metal('#8d96a0', .45), .02)
    box(.92, 1.57, .4, .8, .014, .66, metal('#a8b0ba', .4))
    for x in (.7, 1.14):
        cyl(x, 1.82, .815, .14, .025, metal('#26201c', .5))
        pot(x, 1.82, .83, .17)
    for x in (.62, .77, .92, 1.07, 1.22):
        cyl(x, 1.555, .74, .025, .03, plastic('#20180f'), rot=(math.pi / 2, 0, 0))
    # a water dispenser and crates of softdrinks
    box(1.75, 1.85, .2, .42, .34, .38, plastic('#c8302a'))
    for i in range(3):
        for j in range(2):
            lathe(1.62 + i * .13, 1.78 + j * .13, .39, [(0, 0), (.04, 0), (.04, .14), (.016, .2), (.016, .24), (0, .24)], mat('#4a2a10', .05, trans=.8))
    monobloc(-1.75, 1.3, '#c8362e', -.4)
    monobloc(1.85, 1.0, '#c8362e', .6)
    table(1.62, 1.1, .68, .42, .42)
    plate_of_food(1.62, 1.05, .685)
    plant(-1.85, 1.9, 0, 1.1, 8)
    for x, y in ((0, .5),):
        tube([(x, y, 2.74), (x, y, 2.38)], .005, mat('#14100c', .8))
        cyl(x, y, 2.06, .035, .06, metal('#3a3c44'))
        ball(x, y, 2.29, .058, mat('#ffe0a0', .3, emit=14.0))

def karinderya_lights():
    point(0, .5, 2.2, 55, '#ffc878', .1)
    area(1.8, 2.05, 1.7, 35, '#ffd9a0', .7, (0, .3, .8))
    area(-2.3, -1.0, 2.3, 55, '#ffb868', 1.0, (0, 1, .7))
    area(1.9, -1.8, 1.8, 9, '#c8d4ff', 1.4, (0, 1, 1))

def street():
    sky('#f6b878', .75)
    box(0, 1.0, -.07, 9, 9, .06, mat('#6a5a4e', .92), 0)
    r = random.Random(6)
    for i in range(34):
        for j in range(30):
            x, y = -3.2 + i * .19 + (j % 2) * .09, -1.7 + j * .15
            box(x, y, -.035 + r.uniform(-.006, .006), .172, .132, .05, mat(r.choice(['#9a8a7a', '#877668', '#a89684', '#8e7e6e']), .5, grain=.3, scale=25, bump=.4), .022, r.uniform(-.06, .06))
    # the shut carinderia
    box(0, 2.75, 1.6, 2.7, .1, 3.3, plaster('#d89a50'), 0)
    for i in range(0 if BUKAS else 26):
        cyl(0, 2.66, .06 + i * .062, .034, 2.16, metal('#8d96a0', .48), 20, (0, math.pi / 2, 0))
    for x in (-1.13, 1.13):
        box(x, 2.64, .82, .09, .1, 1.64, metal('#4a5058', .5))
    box(0, 2.62, 1.66, 2.4, .12, .11, metal('#4a5058', .5))
    box(0, 2.62, .08, .12, .04, .07, metal('#c8a23a', .3))
    if BUKAS:
        box(0, 2.68, .9, 2.2, .02, 1.6, mat('#ffb860', .8, emit=.9), 0)
        for z in (.95, 1.3):
            box(0, 2.62, z, 2.1, .1, .04, wood_x('#6a3c18'))
            for i in range(15):
                jar(-.95 + i * .135, 2.6, z + .02, ['#d8a44a', '#8a3a1a', '#e8d8a0', '#c8582a'][i % 4])
        box(0, 2.5, .34, 2.0, .3, .68, wood_x('#2e6a5c', .4), .014)
        for i in range(4):
            pot(-.66 + i * .44, 2.48, .7, .13)
        point(0, 2.3, 1.5, 30, '#ffc070', .15)
    else:
        box(-.42, 2.56, 1.2, 1.02, .02, .27, paint('#fff4d0'))
        text('SARADO NA', -.42, 2.545, 1.2, .15, mat('#b8322a', .5), .92)
    box(0, 2.58, 1.93, 2.34, .06, .34, wood_x('#7a2a1c'))
    text('KARINDERYA NI LOLA PILAR', 0, 2.545, 1.93, .15, mat('#fff0cc', .5, emit=.6), 2.2)
    for i in range(15):
        box(-1.3 + i * .186, 2.4, 2.22, .18, .52, .02, metal('#a8442e' if i % 2 else '#9a3a28', .55), .006, ry=0).rotation_euler = (.42, 0, 0)
    for x in (-.62, .62):
        capiz(x, 2.66, 2.82, .66, .7, '#3a4a66', .6, '#e8dcc0')
    # neighbours
    for x, c in ((-2.45, '#6a9aa8'), (2.45, '#8aaa6a')):
        box(x, 3.0, 1.6, 2.1, .1, 3.3, plaster(c), 0)
        capiz(x * .82, 2.92, 1.5, .56, .72, '#4a5a76', .5, '#f0e8d4')
        box(x, 2.9, 2.14, 2.2, .3, .08, metal('#5a6a7a', .5))
        box(x * .82, 2.88, .5, .5, .05, 1.0, wood('#5a3212'))
    # post, wires, banderitas, plants, drum
    cyl(-1.42, 2.2, 1.8, .075, 3.6, mat('#8a8478', .9, grain=.3, scale=20, bump=.3))
    box(-1.42, 2.2, 3.2, .62, .07, .07, wood_x('#4a3828'))
    for i, (z, sag) in enumerate(((3.22, .2), (3.1, .26), (2.86, .12))):
        tube([(-3.2, 2.2, z + .1), (-1.42, 2.2, z), (0, 2.2 - i * .1, z - sag), (3.2, 2.2, z + .16)], .0055, mat('#141210', .7))
    banderitas(-1.9, 1.9, 1.9, 2.52, .24, 22)
    cyl(1.5, 2.3, .36, .2, .72, plastic('#2a6a9a'))
    for z in (.2, .52):
        cyl(1.5, 2.3, z, .212, .03, plastic('#1c4a70'))
    plant(1.85, 2.2, 0, 1.25, 4)
    plant(-1.85, 2.35, 0, 1.0, 9)
    plant(1.2, 2.45, 0, .8, 12)

def street_lights():
    sun(3.4, '#ffb060', (.55, .5, -.62), 3)
    area(0, -2.0, 2.0, 16, '#ffd8b0', 2.0, (0, 1, 1))
    area(2.6, .5, 2.4, 20, '#a8c8ff', 1.5, (0, 1, 1))

def room():
    """The room Christian rents, at night."""
    sky('#0e1226', .5)
    r = random.Random(2)
    x = -2.6
    while x < 2.6:
        box(x + .09, .4, -.03, .174, 4.4, .06, mat(r.choice(['#5a4030', '#4e3628', '#644836']), .38, grain=.4, scale=5, bump=.2, stretch=(14, 1, 1)), .006)
        x += .18
    box(0, 2.2, 1.5, 5.2, .1, 3.0, mat('#5c6e58', .9, grain=.5, scale=1.7, bump=.8), 0)
    for sx in (-2.1, 2.1):
        box(sx, 1.0, 1.5, .1, 2.8, 3.0, plaster('#52644e'), 0)
    beams(-.4, 2.0, 2.66, '#2e1a0c')
    # louvred window with the night outside
    wx, wz = -1.05, 1.72
    box(wx, 2.15, wz, .74, .01, .84, mat('#5a78d8', .5, emit=2.2), 0)
    for i in range(10):
        o = box(wx, 2.11, wz - .36 + i * .08, .7, .075, .012, mat('#8a98c8', .08, trans=.6), .002)
        o.rotation_euler = (.6, 0, 0)
    for dx in (-.38, 0, .38):
        box(wx + dx, 2.1, wz, .05, .08, .92, wood('#3a2010'))
    for dz in (-.45, .45):
        box(wx, 2.1, wz + dz, .82, .08, .06, wood_x('#3a2010'))
    # Lola's shelf: photo, candle, bowl of her favourite
    box(.28, 2.02, 1.12, 1.05, .28, .045, wood_x('#7a4a20'))
    for x in (-.14, .7):
        tube([(x, 2.14, .92), (x, 1.98, 1.09)], .014, metal('#3a3c44'), False)
    frame(.14, 2.08, 1.4, .36, .46, '#d8c8a8', False, '#8a5424')
    ball(.14, 2.05, 1.27, .1, paint('#8e78b4'), (1.3, .08, .8))
    disc(.14, 2.035, 1.43, .088, paint('#d8d8e0'), .008)
    disc(.14, 2.028, 1.415, .072, paint('#cfa07a'), .006)
    for dx in (-.028, .028):
        tube([(.14 + dx + math.cos(i / 16 * math.tau) * .022, 2.02, 1.425 + math.sin(i / 16 * math.tau) * .022) for i in range(17)], .003, mat('#5a2a1a', .5))
    tube([(.11, 2.02, 1.378), (.14, 2.02, 1.366), (.17, 2.02, 1.378)], .004, mat('#5a2a1a', .5))
    cyl(.44, 2.0, 1.225, .028, .17, paint('#f4eedf', .5))
    ball(.44, 2.0, 1.34, .016, mat('#ffb030', .4, emit=40.0), (1, 1, 2))
    point(.44, 1.96, 1.37, 9, '#ff9a38', .03)
    plate_of_food(-.14, 2.0, 1.145)
    # bed with a woven mat and pillow
    box(1.5, 1.35, .2, .78, 1.5, .18, wood('#5a3212'))
    box(1.5, 1.35, .34, .74, 1.45, .1, mat('#b8965a', .8, grain=.5, scale=40, bump=.6, stretch=(1, 6, 1)), .03)
    for i in range(7):
        box(1.2 + i * .1, 1.35, .392, .025, 1.44, .004, mat('#7a2a30' if i % 2 else '#2a5a52', .8), 0)
    box(1.5, 1.85, .46, .54, .34, .14, mat('#e8e0d0', .9, grain=.1, scale=30, bump=.25), .07)
    for x in (1.14, 1.86):
        for y in (.65, 2.05):
            box(x, y, .09, .06, .06, .18, wood('#3a2010'))
    fan(1.3, 1.6)
    # washing line with shirts
    tube([(.55, 2.05, 2.16), (1.2, 2.05, 2.1), (1.9, 2.05, 2.16)], .004, mat('#c8ccd4', .5))
    for x, c, w in ((.82, '#9a968a', .28), (1.2, '#8a2a30', .24), (1.55, '#7a8aa0', .26)):
        box(x, 2.04, 1.87, w, .03, .42, mat(c, .92, grain=.2, scale=18, bump=.5), .012)
        for s in (-1, 1):
            box(x + s * w * .58, 2.04, 2.0, .09, .028, .14, mat(c, .92, grain=.2, scale=18, bump=.5), .012, ry=s * .6)
    # stove on a small cupboard
    box(-1.25, 1.88, .3, .6, .42, .6, wood('#6a3c18'))
    box(-1.25, 1.86, .63, .46, .32, .07, metal('#3a3c44', .4))
    pot(-1.25, 1.86, .665, .14)
    frame(1.25, 2.13, 1.4, .26, .34, '#f8f4ea', True, '#b8322a')
    tube([(0, .9, 2.66), (0, .9, 2.36)], .005, mat('#14100c', .8))
    ball(0, .9, 2.3, .055, mat('#ffc870', .3, emit=9.0))

def room_lights():
    point(0, .9, 2.15, 26, '#ffb060', .09)
    area(-1.1, 1.75, 1.8, 22, '#6a86ff', .7, (.3, .2, .8))
    area(2.2, -1.4, 1.9, 12, '#8a9cff', 1.2, (0, .8, .8))
    area(-1.9, -1.5, 1.7, 26, '#ffa860', .8, (0, .6, .8))

# ---------------------------------------------------------------- foreground things
def tin(x, y, z, s=1.0, open_=False):
    """Lola's biscuit tin."""
    lathe(x, y, z, [(0, 0), (.165 * s, 0), (.172 * s, .012 * s), (.168 * s, .022 * s), (.168 * s, .215 * s), (.176 * s, .225 * s), (.16 * s, .228 * s), (.158 * s, .03 * s), (0, .025 * s)],
          mat('#a82820', .34, metal=.65, grain=.4, scale=22, bump=.08))
    for zz in (.03, .2):
        cyl(x, y, z + zz * s, .1705 * s, .018 * s, metal('#d8a83a', .3))
    disc(x, y - .167 * s, z + .115 * s, .092 * s, paint('#fff0d0', .4), .012 * s)
    text('BISKWIT', x, y - .175 * s, z + .132 * s, .055 * s, mat('#3a0a06', .5), .165 * s)
    text('mula pa 1975', x, y - .175 * s, z + .082 * s, .025 * s, mat('#3a0a06', .5), .15 * s)
    if open_:
        cyl(x + .36 * s, y - .02, z + .02 * s, .18 * s, .038 * s, metal('#c8952e', .34))
        cyl(x + .36 * s, y - .02, z + .043 * s, .12 * s, .012 * s, mat('#a82820', .34, metal=.6))
        cyl(x, y, z + .06 * s, .15 * s, .02 * s, mat('#ffd66a', .5, emit=7.0))
        point(x, y, z + .2 * s, 7 * s, '#ffc850', .08)
    else:
        lathe(x, y, z + .222 * s, [(.182 * s, 0), (.184 * s, .03 * s), (.17 * s, .04 * s), (.13 * s, .042 * s), (.12 * s, .052 * s), (0, .054 * s)], metal('#c8952e', .34))
        cyl(x, y, z + .278 * s, .1 * s, .006 * s, mat('#a82820', .34, metal=.6))

def cart(x, y):
    """The turon cart."""
    body = ['#8a5424', '#9a6430', '#7c4a20']
    box(x, y, .56, .82, .46, .26, wood_x('#8a5424', .45), .012)
    for i in range(3):
        box(x, y - .234, .48 + i * .083, .82, .012, .075, wood_x(body[i], .45), .006)
    box(x, y - .247, .56, .66, .012, .17, paint('#fff4d0'))
    text('TURON ₱25', x, y - .256, .56, .12, mat('#b8322a', .5), .6, font='C:/Windows/Fonts/segoeuib.ttf')
    box(x, y, .71, .92, .54, .04, wood_x('#b8823c', .35), .012)
    r = random.Random(5)
    for i in range(14):
        row = 0 if i < 8 else 1
        k = i if row == 0 else i - 8
        cyl(x - .32 + k * .09 + row * .045, y - .03 + row * .02, .755 + row * .055, .033, .17, mat(r.choice(['#c8802a', '#d89a3a', '#b86a1c']), .25, grain=.45, scale=60, bump=.4), 16, (math.pi / 2, 0, r.uniform(-.12, .12)))
    for yy in (-.19, .19):
        tube([(x + .4, y + yy, .66), (x + .62, y + yy, .68), (x + .8, y + yy, .74)], .024, wood('#8a5424'))
    tube([(x + .8, y - .25, .74), (x + .8, y + .25, .74)], .027, wood('#6a3c18'), False)
    box(x + .3, y - .18, .22, .05, .05, .44, wood('#6a3c18'))
    for wx in (-.25, .25):
        for wy in (-.3, .3):
            cx, cy, cz = x + wx, y + wy, .235
            rim = [(cx + math.cos(i / 32 * math.tau) * .2, cy, cz + math.sin(i / 32 * math.tau) * .2) for i in range(33)]
            tube(rim, .03, wood('#9a6430'))
            tube([(cx + math.cos(i / 32 * math.tau) * .229, cy, cz + math.sin(i / 32 * math.tau) * .229) for i in range(33)], .012, metal('#3a2c20', .5))
            for k in range(8):
                a = k / 8 * math.tau
                tube([(cx, cy, cz), (cx + math.cos(a) * .19, cy, cz + math.sin(a) * .19)], .016, wood('#b87c3e'), False)
            cyl(cx, cy, cz, .05, .09, wood('#5a3212'), rot=(math.pi / 2, 0, 0))

# ---------------------------------------------------------------- shots
# Each character: who, x, depth (y), standing height in metres, how far below the floor the feet hang (sitting), extra.
def C(who, x, y, h, lift=0.0, shadow=True):
    return {'who': who, 'x': x, 'y': y, 'h': h, 'lift': lift, 'shadow': shadow}

def at_screen(shot, u, v, y):
    """The point at depth y that the camera shows at (u, v), measured from the top left in frame widths and heights."""
    cx, cy, cz = shot['cam']
    tall = lambda d: 36 / shot['lens'] * d
    horizon = shot['feet'] - cz / tall(-cy)
    d = y - cy
    return (cx + (u - .5) * tall(d) * 9 / 16, y, cz + (horizon - v) * tall(d))

def ceiling(shot, color='#2e1a0c'):
    top = at_screen(shot, .5, .045, 1.5)[2]
    box(0, 1.5, top, 5.0, .16, .17, wood_x(color), .014)
    for u in (.06, .94):
        x, y, z = at_screen(shot, u, .012, 1.3)
        box(x, 1.3, z + .02, .11, 1.3, .14, wood(color), .012)
    for u in (.3, .7):
        x, y, z = at_screen(shot, u, .085, 1.5)
        box(x, 1.5, z, .07, .1, .16, wood(color), .01)

def front_hook():
    # the back of a chair on one side, the corner of a desk with folders on the other
    s = SHOTS['hook']
    x, y, z = at_screen(s, .0, .87, -1.1)
    for dx in (-.09, .09):
        box(x + dx, y, z - .3, .035, .035, .6, wood('#4a2a10'))
    for dz in (0, -.09):
        box(x, y, z + dz, .24, .03, .055, wood_x('#6a3c18', .3), .012)
    x, y, z = at_screen(s, 1.02, .9, -1.0)
    box(x, y, z - .03, .34, .3, .045, wood_x('#6a3c18', .3), .012)
    box(x - .08, y, z - .3, .04, .04, .5, wood('#4a2a10'))
    for i, c in enumerate(['#b8322a', '#2a6a9a', '#e8b83a']):
        box(x - .02, y - .01, z + .012 + i * .03, .2, .17, .028, paint(c), .006, .12 - i * .1)

def front_care():
    table(.0, -.02, .7, .62, .46, '#8a5424', '#b8322a')
    lathe(.02, -.08, .7, [(0, 0), (.06, 0), (.115, .065), (.122, .07), (.11, .072)], paint('#f4eedf', .15))
    cyl(.02, -.08, .755, .098, .008, mat('#e8c868', .25, grain=.35, scale=70))
    r = random.Random(1)
    for i in range(30):
        ball(.02 + r.uniform(-.06, .06), -.08 + r.uniform(-.05, .05), .762, r.uniform(.008, .015), mat(r.choice(['#f6ecc0', '#f2dc90', '#8ab04a']), .4), (1, 1, .5), 8)
    glass(.22, .02, .7)

def front_letter():
    table(0, -.05, .74, 1.15, .5, '#7a4418', '#2e5e48')
    for i, c in enumerate(['#e8d8a8', '#d8c488', '#efe2bc']):
        box(-.34 + i * .012, -.1, .748 + i * .012, .26, .19, .01, paint(c), .002, .1 - i * .07)
    box(.34, -.16, .77, .3, .08, .07, wood_x('#3a2010', .3), .012)
    text('PUNONG BARANGAY', .34, -.204, .77, .033, mat('#e8c86a', .3), .26)
    cyl(.14, -.08, .77, .035, .07, metal('#3a3c44'))
    for i in range(3):
        tube([(.14, -.08, .78), (.11 + i * .03, -.08, .9)], .006, plastic(['#1c4a8a', '#b8322a', '#1c1c1c'][i]), False)

def front_struggle():
    cart(-.15, -.3)

def front_year():
    # a stool with a mug in one corner, the foot of the bed in the other
    s = SHOTS['year']
    x, y, z = at_screen(s, .99, .86, -1.0)
    cyl(x, y, z - .03, .15, .045, wood('#7a4a20', .35))
    for a in range(3):
        tube([(x + math.cos(a * 2.1) * .1, y + math.sin(a * 2.1) * .1, z - .05), (x + math.cos(a * 2.1) * .15, y + math.sin(a * 2.1) * .15, z - .6)], .018, wood('#5a3212'), False)
    cyl(x - .06, y - .04, z + .045, .04, .09, mat('#d8e0e8', .2, metal=.3))
    x, y, z = at_screen(s, .0, .89, -1.0)
    box(x, y, z - .07, .36, .4, .11, mat('#b8965a', .8, grain=.5, scale=40, bump=.6, stretch=(1, 6, 1)), .035)
    box(x + .16, y, z - .2, .05, .05, .6, wood('#3a2010'))
    box(x, y, z - .15, .34, .38, .06, wood('#5a3212'))

def front_open():
    table(0, -.28, .46, 1.3, .62, '#7a4a20')
    tin(0, -.34, .46, 1.15, True)
    box(-.4, -.4, .468, .3, .03, .014, metal('#d8dce4', .18), .006, .5)
    ball(-.27, -.325, .472, .042, metal('#d8dce4', .18), (1.2, .85, .28))
    for i, (x, y, c) in enumerate(((.5, -.12, '#8a2a30'), (.56, -.2, '#2a5a8a'), (.45, -.24, '#e8e0d0'))):
        cyl(x, y, .466, .03, .008, plastic(c))

SHOTS = {
    'hook':     {'set': hall, 'lights': hall_lights, 'front': front_hook, 'cam': (0, -3.9, 1.2), 'lens': 76, 'feet': .965, 'fstop': 1.0, 'focus': 3.9, 'exp': .25,
                 'chars': [C('ben', -.47, .42, 1.5), C('riza', .48, .46, 1.42), C('christian', 0, -.08, 1.46)]},
    'care':     {'set': karinderya, 'lights': karinderya_lights, 'front': front_care, 'cam': (0, -4.2, 1.38), 'lens': 70, 'feet': .99, 'fstop': 1.2, 'focus': 4.2, 'exp': .15,
                 'chars': [C('pilar', -.37, .08, 1.18, -.02), C('christian', .33, .12, 1.46)]},
    'letter':   {'set': hall, 'lights': hall_lights, 'front': front_letter, 'cam': (0, -4.4, 1.42), 'lens': 74, 'feet': 1.04, 'fstop': 1.4, 'focus': 4.75, 'exp': .15,
                 'chars': [C('kapitan', 0, .36, 1.62, -.3)]},
    'struggle': {'set': street, 'lights': street_lights, 'front': front_struggle, 'cam': (0, -4.5, 1.28), 'lens': 62, 'feet': .9, 'fstop': 2.4, 'focus': 4.3, 'exp': -.05,
                 'chars': [C('christian', .36, .05, 1.46)]},
    'year':     {'spots': {'tin': (.64, 1.96, 1.145, .25)}, 'set': room, 'lights': room_lights, 'front': front_year, 'cam': (0, -4.0, 1.4), 'lens': 68, 'feet': .97, 'fstop': 1.2, 'focus': 4.0, 'exp': .35,
                 'chars': [C('christian', -.22, .12, 1.4)]},
    'open':     {'spots': {'glow': (0, -.34, .7, .4)}, 'set': room, 'lights': room_lights, 'front': front_open, 'cam': (0, -3.3, 1.38), 'lens': 68, 'feet': .9, 'fstop': 2.0, 'focus': 3.35, 'exp': .45,
                 'chars': [C('christian', 0, .14, 1.42, -.1, False)]},
}

# ---------------------------------------------------------------- the other angles of the story
def condo():
    """The siblings' world: a high flat with a sofa and the city at dusk."""
    sky('#2a1c30', .4)
    r = random.Random(14)
    x = -3.0
    while x < 3.0:
        box(x + .12, .4, -.03, .232, 4.4, .06, mat(r.choice(['#b07a48', '#a87040', '#bc8654']), .16, grain=.35, scale=4, stretch=(14, 1, 1)), .004)
        x += .24
    for sx in (-1.75, 1.75):
        box(sx, 2.2, 1.6, 1.1, .1, 3.2, plaster('#d8c8b0'), 0)
    box(0, 2.2, .3, 2.5, .1, .6, plaster('#d8c8b0'), 0)
    box(0, 2.2, 2.75, 2.5, .1, .5, plaster('#d8c8b0'), 0)
    for i, c in enumerate(['#ff9a6a', '#f0789a', '#b868b0', '#7858a8', '#48448a']):
        box(0, 3.3, .7 + i * .48, 4.0, .02, .48, mat(c, 1, emit=1.1), 0)
    for i in range(13):
        bx, h = -1.6 + i * .27, r.uniform(.5, 1.5)
        box(bx, 3.1 - r.uniform(0, .15), h / 2 + .3, .22, .08, h, mat('#2a2448', .8), 0)
        for k in range(int(h / .09)):
            for w in (-.06, 0, .06):
                if r.random() < .4:
                    box(bx + w, 2.98, .36 + k * .09, .028, .004, .035, mat('#ffe0a0', .5, emit=4.0), 0)
    for wx in (-1.22, 0, 1.22):
        box(wx, 2.15, 1.55, .045, .06, 1.95, metal('#2a2620', .3))
    for wz in (.6, 2.5):
        box(0, 2.15, wz, 2.5, .08, .06, metal('#2a2620', .3))
    teal = mat('#1e6a68', .85, grain=.15, scale=40, bump=.3)
    box(0, 1.75, .3, 1.9, .6, .3, teal, .09)
    box(0, 2.0, .68, 1.9, .2, .56, teal, .09)
    for sx in (-1.02, 1.02):
        box(sx, 1.75, .48, .2, .62, .44, teal, .09)
    for sx, c in ((-.62, '#e8a02a'), (.66, '#c8486a')):
        box(sx, 1.72, .62, .34, .12, .32, mat(c, .9, grain=.12, scale=30, bump=.2), .07, .3 if sx < 0 else -.3)
    lathe(1.45, 1.9, 0, [(0, 0), (.16, 0), (.02, .06), (.018, 1.5), (0, 1.5)], metal('#c8a24a', .2))
    lathe(1.45, 1.9, 1.45, [(.2, 0), (.13, .26), (.12, .26), (.19, 0)], mat('#fff0c8', .6, emit=2.5))
    point(1.45, 1.85, 1.55, 25, '#ffd090', .12)
    plant(-1.5, 1.8, 0, 1.6, 21)
    frame(-1.55, 2.13, 1.75, .5, .6, '#e8b8a0', False, '#c8a24a')
    disc(-1.55, 2.1, 1.75, .14, paint('#2a6a9a'), .008)

def condo_lights():
    area(-2.0, -.8, 2.3, 75, '#ffc090', 1.0, (0, .8, .7))
    area(0, 2.6, 1.8, 40, '#ff80b0', 2.0, (0, 0, .5))
    area(1.8, -1.6, 1.8, 14, '#a8b0ff', 1.4, (0, 1, 1))

def night_lights():
    point(-.1, .5, 2.0, 16, '#ffa850', .1)
    area(1.8, 2.05, 1.7, 26, '#6a86ff', .7, (0, .3, .8))
    area(-2.3, -1.0, 2.3, 14, '#5a70d8', 1.0, (0, 1, .7))
    point(.62, -.1, .92, 3, '#ff9030', .03)

def nothing():
    pass

def front_wide():
    for x, y in ((-.62, -.42), (.7, -.5)):
        table(x, y, .62, .46, .4, '#7a4a20', '#2e5e48' if x < 0 else '#b8322a')
        plate_of_food(x - .02, y - .02, .625)
        glass(x + .15, y + .05, .62)

def front_cook():
    table(0, -.24, .72, 1.05, .4, '#6a3c18')
    box(0, -.45, .46, 1.0, .02, .5, wood_x('#2e6a5c', .4))
    pot(-.3, -.22, .735, .13, False)
    cyl(-.3, -.22, .86, .115, .01, mat('#f2e2b0', .25, grain=.3, scale=60))
    cyl(.24, -.24, .745, .14, .035, metal('#2a2c32', .35))
    tube([(.37, -.24, .75), (.55, -.3, .76)], .018, mat('#20180f', .4), False)
    for i in range(9):
        r = random.Random(i)
        ball(.24 + r.uniform(-.09, .09), -.24 + r.uniform(-.07, .07), .775, .024, mat(r.choice(['#e8701c', '#4e9a3a', '#c8382a']), .35), (1.3, 1, .6), 10)

def front_night():
    front_care()
    cyl(.62, -.02, .76, .022, .12, paint('#f4eedf', .5))
    ball(.62, -.02, .85, .012, mat('#ffb030', .4, emit=30.0), (1, 1, 2))

def front_condo():
    s = SHOTS['condo']
    x, y, z = at_screen(s, .98, .9, -1.0)
    box(x, y, z, .34, .3, .02, mat('#e8f6fa', .02, trans=.9))
    glass(x - .08, y, z + .01)

def front_pry():
    table(0, -.28, .46, 1.3, .62, '#7a4a20')
    tin(0, -.34, .46, 1.15, False)
    for i, (x, y, c) in enumerate(((.5, -.12, '#8a2a30'), (.45, -.24, '#e8e0d0'))):
        cyl(x, y, .466, .03, .008, plastic(c))

SHOTS.update({
    'solo':  {'set': hall, 'lights': hall_lights, 'front': nothing, 'cam': (0, -3.9, 1.25), 'lens': 84, 'feet': 1.0, 'fstop': .9, 'focus': 4.1, 'exp': .25,
              'chars': [C('christian', 0, .2, 1.46), C('ben', 0, .2, 1.5, 0, False), C('riza', 0, .2, 1.42, 0, False)]},
    'wide':  {'set': karinderya, 'lights': karinderya_lights, 'front': front_wide, 'cam': (0, -5.0, 1.62), 'lens': 54, 'feet': .86, 'fstop': 1.4, 'focus': 4.9, 'exp': .2,
              'chars': [C('pilar', -.18, .2, 1.16, -.02), C('christian', .24, .22, 1.46), C('suki', -.62, -.2, 1.18, -.14), C('ale', .66, -.28, 1.14, -.14)]},
    'cook':  {'set': karinderya, 'lights': karinderya_lights, 'front': front_cook, 'cam': (0, -4.2, 1.42), 'lens': 76, 'feet': 1.02, 'fstop': 1.2, 'focus': 4.25, 'exp': .2,
              'chars': [C('christian', .02, .08, 1.46)]},
    'night': {'set': karinderya, 'lights': night_lights, 'front': front_night, 'cam': (0, -4.2, 1.38), 'lens': 72, 'feet': .99, 'fstop': 1.2, 'focus': 4.2, 'exp': .5,
              'chars': [C('pilar', -.35, .08, 1.18, -.02), C('christian', .33, .12, 1.46)]},
    'condo': {'set': condo, 'lights': condo_lights, 'front': front_condo, 'cam': (0, -4.0, 1.3), 'lens': 72, 'feet': .99, 'fstop': 1.1, 'focus': 4.1, 'exp': .15,
              'chars': [C('riza', 0, .15, 1.45), C('ben', 0, .15, 1.52, 0, False)]},
    'shelf': {'set': room, 'lights': room_lights, 'front': nothing, 'cam': (.5, .25, 1.34), 'lens': 62, 'shift': 0.0, 'fstop': 1.4, 'focus': 1.75, 'exp': .3,
              'chars': [], 'spots': {'tin': (.64, 1.96, 1.145, .25)}},
    'dish':  {'set': room, 'lights': room_lights, 'front': nothing, 'cam': (-.04, .25, 1.34), 'lens': 62, 'shift': 0.0, 'fstop': 1.4, 'focus': 1.75, 'exp': .35, 'chars': []},
    'pry':   {'set': room, 'lights': room_lights, 'front': front_pry, 'cam': (0, -3.3, 1.38), 'lens': 72, 'feet': .92, 'fstop': 2.0, 'focus': 3.0, 'exp': .45,
              'chars': [C('christian', 0, .14, 1.42, -.1, False)]},
})

# ---------------------------------------------------------------- Part 2
BUKAS = False

def candle(x, y, z, h=.3):
    cyl(x, y, z + h / 2, .022, h, paint('#f8f2e0', .5))
    ball(x, y, z + h + .03, .016, mat('#ffb030', .4, emit=35.0), (1, 1, 2.2))
    point(x, y - .05, z + h + .06, 3, '#ff9a38', .03)

def wreath(x, y, z, s=1.0, seed=3):
    r = random.Random(seed)
    for dx in (-.14, .14):
        tube([(x + dx * s, y, 0), (x, y, z)], .012, wood('#3a2010'), False)
    for i in range(70):
        a, d = r.random() * math.tau, r.uniform(.14, .27) * s
        c = r.choice(['#f8f6ee', '#f8f6ee', '#f4e8a0', '#e890a8', '#4e8a3a', '#3e7a32'])
        ball(x + math.cos(a) * d, y - r.random() * .05, z + math.sin(a) * d, r.uniform(.032, .055) * s, mat(c, .8), (1, .6, 1), 10)
    box(x, y - .08, z - .2 * s, .36 * s, .01, .08 * s, paint('#f8f6ee'), 0)
    text('PAKIKIRAMAY', x, y - .09, z - .2 * s, .04 * s, mat('#3a1a40', .6), .33 * s)

def wake():
    """Lola's burol in the front room: the white coffin, candles, flowers and her picture."""
    sky('#1a1420', .35)
    tiles(['#8a6a52', '#a8866a'], .34)
    box(0, 2.3, 1.6, 6.0, .1, 3.2, plaster('#b8a488'), 0)
    for x in (-2.4, 2.4):
        box(x, 1.2, 1.6, .1, 3.4, 3.2, plaster('#a89478'), 0)
    beams(-.6, 2.1, 2.76)
    drape = mat('#f0ead8', .9, grain=.15, scale=30, bump=.3)
    for i in range(17):
        cyl(-1.28 + i * .16, 2.2, 1.45, .09, 1.9, drape, 14)
    box(0, 2.17, 2.42, 2.8, .12, .16, mat('#6a3a6a', .8), .03)
    # coffin on its stand
    for x in (-.55, .55):
        box(x, 1.75, .22, .08, .42, .44, metal('#c8a24a', .25))
    white = mat('#f6f2e8', .18)
    box(0, 1.75, .6, 1.5, .48, .32, white, .08)
    box(0, 1.75, .8, 1.54, .52, .05, metal('#d8b85a', .25), .02)
    o = box(0, 1.98, 1.02, 1.5, .06, .4, white, .03)
    o.rotation_euler = (-.28, 0, 0)
    box(-.36, 1.74, .83, .6, .4, .012, mat('#dceef6', .02, trans=1.0), .004)
    for x in (-.95, .95):
        x *= .86
        lathe(x, 1.68, 0, [(0, 0), (.11, 0), (.02, .06), (.016, .95), (.05, .98), (0, .98)], metal('#c8a24a', .25))
        candle(x, 1.68, .97, .26)
    wreath(-.92, 2.0, 1.55, 1.0, 3)
    wreath(.92, 2.0, 1.55, 1.0, 9)
    text('BUROL NI LOLA PILAR', 0, 2.09, 2.42, .11, mat('#ffe9b0', .5, emit=.6), 1.7)
    frame(0, 2.05, 1.62, .42, .52, '#e8d8c0', False, '#c8a24a')
    ball(0, 2.02, 1.48, .11, paint('#8e78b4'), (1.3, .08, .8))
    for x in (-1.75, 1.75):
        monobloc(x, 1.2, rz=.4 if x < 0 else -.4)
    plant(-1.9, 1.9, 0, 1.0, 5)

def wake_lights():
    point(0, .9, 2.4, 38, '#ffc884', .15)
    area(-1.9, -1.4, 2.2, 45, '#ffb878', 1.0, (0, .8, .8))
    area(1.9, -1.0, 1.9, 14, '#8a9cff', 1.3, (0, 1, 1))

def porch():
    """The front of the room Christian rents, in the morning."""
    sky('#a8c8e8', .7)
    box(0, 1.0, -.07, 8, 8, .06, mat('#8a7a68', .9, grain=.3, scale=8, bump=.3), 0)
    wall = plaster('#6a9a8a')
    for x in (-1.7, 1.7):
        box(x, 2.3, 1.5, 1.9, .12, 3.0, wall, 0)
    box(0, 2.3, 2.55, 1.5, .12, .9, wall, 0)
    for x in (-.77, .77):
        box(x, 2.22, 1.05, .09, .06, 2.1, wood('#5a3212'))
    box(0, 2.22, 2.12, 1.63, .06, .1, wood_x('#5a3212'))
    if BUKAS:
        box(0, 2.9, 1.1, 1.6, .05, 2.3, mat('#3a2a20', .9), 0)
        point(.3, 2.6, 1.8, 14, '#ffb060', .1)
        o = box(-.95, 2.0, 1.02, .08, .72, 2.02, wood('#8a5424'), .012, .5)
    else:
        box(0, 2.27, 1.02, 1.45, .06, 2.04, wood('#8a5424'), .012)
        for dz in (.55, 1.45):
            for dx in (-.35, .35):
                box(dx, 2.23, dz, .5, .02, .68, wood('#7a4820'), .02)
        ball(.56, 2.19, 1.05, .045, metal('#e8c050', .2))
    capiz(-1.7, 2.22, 1.5, .7, .8, '#8ab0c8', .5, '#f0e8d4')
    box(0, 2.05, 2.34, 3.6, .7, .05, metal('#9a5a48', .55), .006)
    box(1.3, 2.22, 1.7, .34, .02, .18, paint('#fff4d0'))
    text('BLK 4 • 12', 1.3, 2.2, 1.7, .07, mat('#2a1608', .6), .3)
    plant(-1.35, 1.95, 0, 1.0, 6)
    plant(1.45, 1.9, 0, 1.2, 14)
    cyl(1.0, 2.0, .2, .15, .4, plastic('#c8582a'))

def porch_lights():
    sun(2.8, '#ffd8a0', (.4, .6, -.6), 3)
    area(-1.8, -1.0, 2.0, 22, '#ffe0c0', 1.6, (0, 1.5, 1))

def night_street_lights():
    sky('#141a34', .5)
    point(0, 1.9, 2.4, 45, '#ffb860', .12)
    point(-1.4, 1.9, 3.0, 30, '#ffc870', .1)
    area(-2.0, -.8, 2.2, 14, '#5a70d8', 1.0, (0, 1, .8))
    area(2.2, -.6, 2.2, 22, '#7a90ff', 1.0, (0, .6, .9))

def front_write():
    table(0, -.06, .72, .86, .46, '#7a4a20')
    box(0, -.12, .724, .3, .22, .004, paint('#fbf3dc', .7), 0, .04)
    candle(.3, -.02, .72, .17)
    glass(-.3, -.04, .72)

def front_coffee():
    table(0, -.3, .66, 1.0, .46, '#8a5424', '#e8e0d0')
    for x in (.06, .2, .34):
        lathe(x, -.36, .66, [(0, 0), (.032, 0), (.045, .085), (.038, .085), (.03, .012), (0, .012)], paint('#f8f4ea', .2))
    for i in range(7):
        r = random.Random(i)
        cyl(-.04 + r.uniform(-.09, .09), -.14 + r.uniform(-.04, .04), .675, .035, .014, mat('#d8a860', .7, grain=.3, scale=80))

def front_cards():
    table(0, -.3, .62, 1.1, .5, '#5a3212', '#2e5e48')
    r = random.Random(8)
    for i in range(11):
        x, y = r.uniform(-.3, .34), r.uniform(-.44, -.18)
        box(x, y, .623 + i * .0006, .07, .1, .001, paint('#fbfaf4', .4), 0, r.uniform(-1.2, 1.2))
        ball(x, y, .625 + i * .0006, .012, mat(r.choice(['#c8202a', '#16161c']), .5), (1, 1.2, .1), 8)
    glass(.44, -.2, .62)

def front_supper():
    table(0, -.14, .66, 1.55, .66, '#7a4a20')
    pot(0, .02, .66, .12, False)
    for x in (-.62, .62):
        glass(x, -.02, .66)

def front_sink():
    box(0, -.24, .32, 1.3, .5, .64, wood_x('#2e6a5c', .4), .014)
    box(0, -.24, .66, 1.36, .56, .04, metal('#c8ccd4', .25))
    lathe(-.08, -.26, .68, [(0, 0), (.2, 0), (.25, .12), (.262, .13), (.235, .13), (.19, .02), (0, .02)], plastic('#2a8aca'))
    for i in range(26):
        r = random.Random(i + 40)
        ball(-.08 + r.uniform(-.16, .16), -.26 + r.uniform(-.14, .14), .79 + r.uniform(0, .02), r.uniform(.02, .045), mat('#f8fcff', .2), (1, 1, .7), 10)
    for i in range(7):
        cyl(.38, -.22, .69 + i * .018, .12, .012, paint('#f8f6ee', .2))

def front_counter():
    box(0, -.24, .34, 1.4, .46, .68, wood_x('#6a3c18', .35), .014)
    box(0, -.24, .7, 1.46, .52, .04, wood_x('#b8823c', .3), .012)
    frame(-.24, -.14, .97, .34, .42, '#e8d8c0', False, '#c8a24a')
    plate_of_food(.5, -.3, .72)
    candle(-.55, -.24, .72, .16)

SHOTS.update({
    'write':   {'set': karinderya, 'lights': night_lights, 'front': front_write, 'cam': (0, -4.2, 1.38), 'lens': 72, 'feet': .99, 'fstop': 1.2, 'focus': 4.2, 'exp': .45,
                'chars': [C('pilar', 0, .14, 1.18, -.02)]},
    'wake':    {'set': wake, 'lights': wake_lights, 'front': nothing, 'cam': (0, -4.6, 1.5), 'lens': 50, 'feet': .84, 'fstop': 2.2, 'focus': 5.4, 'exp': .1, 'spots': {'photo': (0, 2.0, 1.4, .46)},
                'chars': [C('christian', .5, .5, 1.46)]},
    'coffee':  {'set': wake, 'lights': wake_lights, 'front': front_coffee, 'cam': (0, -4.2, 1.42), 'lens': 70, 'feet': .99, 'fstop': 1.3, 'focus': 4.2, 'exp': .15, 'spots': {'photo': (0, 2.0, 1.4, .46)},
                'chars': [C('christian', -.3, .08, 1.46), C('ale', .38, .06, 1.3)]},
    'cards':   {'set': wake, 'lights': wake_lights, 'front': front_cards, 'cam': (0, -4.2, 1.42), 'lens': 70, 'feet': .99, 'fstop': 1.3, 'focus': 4.2, 'exp': .15, 'spots': {'photo': (0, 2.0, 1.4, .46)},
                'chars': [C('ben', -.26, .08, 1.42), C('suki', .38, .08, 1.3)]},
    'wreath':  {'set': wake, 'lights': wake_lights, 'front': nothing, 'cam': (.75, -2.6, 1.35), 'lens': 70, 'feet': 1.0, 'fstop': 1.4, 'focus': 3.3, 'exp': .2,
                'chars': [C('riza', .72, .7, 1.45)]},
    'porchshut': {'set': porch, 'lights': porch_lights, 'front': nothing, 'cam': (0, -4.4, 1.35), 'lens': 66, 'feet': .93, 'fstop': 2.0, 'focus': 5.4, 'exp': -.1,
                'chars': [C('ben', -.34, .9, 1.52), C('riza', .36, .9, 1.45)]},
    'porch':   {'set': porch, 'lights': porch_lights, 'front': nothing, 'cam': (0, -4.4, 1.35), 'lens': 66, 'feet': .93, 'fstop': 2.0, 'focus': 5.4, 'exp': -.1, 'open': True,
                'chars': [C('ben', -.34, .9, 1.52), C('riza', .36, .9, 1.45)]},
    'gossip':  {'set': street, 'lights': street_lights, 'front': nothing, 'cam': (0, -4.5, 1.28), 'lens': 66, 'feet': .92, 'fstop': 2.0, 'focus': 4.4, 'exp': -.05,
                'chars': [C('suki', -.34, -.1, 1.4), C('ale', .34, -.1, 1.36)]},
    'supper':  {'set': room, 'lights': room_lights, 'front': front_supper, 'cam': (0, -4.6, 1.5), 'lens': 50, 'feet': .84, 'fstop': 2.0, 'focus': 4.7, 'exp': .5, 'spots': {'p0': (-.5, -.24, .665, .1), 'p1': (0, -.3, .665, .1), 'p2': (.5, -.24, .665, .1)},
                'chars': [C('ben', -.55, .28, 1.45), C('christian', 0, .32, 1.46), C('riza', .55, .28, 1.4)]},
    'reopen':  {'set': street, 'lights': street_lights, 'front': nothing, 'cam': (0, -4.5, 1.28), 'lens': 62, 'feet': .9, 'fstop': 2.4, 'focus': 4.6, 'exp': -.05, 'open': True,
                'chars': [C('christian', .4, .05, 1.46)]},
    'sink':    {'set': karinderya, 'lights': karinderya_lights, 'front': front_sink, 'cam': (0, -4.2, 1.45), 'lens': 72, 'feet': 1.0, 'fstop': 1.2, 'focus': 4.2, 'exp': .2,
                'chars': [C('ben', 0, .1, 1.46)]},
    'counter': {'spots': {'photo': (-.24, -.17, .78, .34), 'top': (.14, -.3, .72, .25)}, 'set': karinderya, 'lights': karinderya_lights, 'front': front_counter, 'cam': (0, -4.2, 1.42), 'lens': 74, 'feet': 1.0, 'fstop': 1.3, 'focus': 4.0, 'exp': .2,
                'chars': [C('christian', .2, .12, 1.46)]},
    'gabi':    {'set': street, 'lights': night_street_lights, 'front': nothing, 'cam': (0, -4.5, 1.28), 'lens': 66, 'feet': .92, 'fstop': 1.8, 'focus': 4.4, 'exp': .2, 'open': True,
                'chars': [C('christian', -.34, -.05, 1.46), C('apo', .34, -.05, 1.44)]},
})

# ---------------------------------------------------------------- Part 3
def aparador_room():
    """His room in the morning, the cabinet standing open with an empty shelf."""
    room()
    w, dark = wood('#8a5424'), wood('#4a2a10')
    x, y = .36, .62
    box(x, y + .2, .8, .72, .04, 1.6, dark, .008)
    for sx in (-.36, .36):
        box(x + sx, y, .8, .05, .44, 1.6, w, .01)
    for z in (.06, .55, 1.02, 1.58):
        box(x, y, z, .76, .46, .05, w, .01)
    box(x - .52, y - .34, .8, .05, .38, 1.5, w, .012, .55)
    box(x + .52, y - .34, .8, .05, .38, 1.5, w, .012, -.55)
    for i, c in enumerate(['#9a968a', '#7a8aa0']):
        box(x, y, .13 + i * .08, .42, .3, .07, mat(c, .92, grain=.2, scale=18, bump=.5), .02)

def aparador_lights():
    room_lights()
    area(-1.4, -1.6, 2.2, 45, '#ffe0b0', 1.4, (0, .6, .8))

SHOTS.update({
    'aparador': {'set': aparador_room, 'lights': aparador_lights, 'front': nothing, 'cam': (0, -4.3, 1.35), 'lens': 62, 'feet': .92, 'fstop': 2.4, 'focus': 4.7, 'exp': .6,
                 'spots': {'shelf': (.36, .5, 1.05, .4)}, 'chars': [C('christian', -.46, .1, 1.46)]},
    'trio':     {'set': karinderya, 'lights': karinderya_lights, 'front': nothing, 'cam': (0, -4.6, 1.42), 'lens': 56, 'feet': .9, 'fstop': 1.5, 'focus': 4.7, 'exp': .25,
                 'chars': [C('ben', -.52, .08, 1.48), C('apo', 0, .1, 1.42), C('riza', .52, .08, 1.4)]},
    'mesa':     {'set': hall, 'lights': hall_lights, 'front': front_letter, 'cam': (0, -4.6, 1.45), 'lens': 58, 'feet': .93, 'fstop': 1.6, 'focus': 4.9, 'exp': .2,
                 'chars': [C('ben', -.55, .3, 1.55), C('kapitan', .38, .36, 1.62, -.3)]},
})

# ---------------------------------------------------------------- Part 4: 1975
def ulan():
    """A wooden waiting shed by a muddy road at night, in the rain: a bench, and a rice can turned over, empty."""
    sky('#2a3450', .6)
    box(0, 1.0, -.07, 9, 9, .06, mat('#3a3428', .25, grain=.5, scale=6, bump=.5), 0)
    r = random.Random(8)
    for i in range(14):
        cyl(r.uniform(-1.8, 1.8), r.uniform(-1.6, 1.2), -.034, r.uniform(.1, .28), .004, mat('#40506a', .06, metal=.6))
    w = wood('#4a321c')
    for x in (-1.0, 1.0):
        for y in (.55, 1.3):
            box(x, y, 1.05, .1, .1, 2.1, w, .012)
    box(0, .95, 2.2, 2.6, 1.25, .08, metal('#5a5650', .55), .006)
    for i in range(14):
        cyl(-1.22 + i * .188, .95, 2.26, .03, 1.3, metal('#6a645c', .55), 10, (math.pi / 2, 0, 0))
    for k in range(9):
        box(-.96 + k * .24, 1.34, .9, .21, .04, 1.1, wood('#5a3e24'), .006)
    box(.12, 1.1, .42, 1.6, .3, .06, wood_x('#6a4826'), .012)
    for x in (-.55, .8):
        box(x, 1.1, .2, .08, .26, .4, w, .01)
    cyl(.72, .1, .14, .13, .28, metal('#8a7a68', .5))
    cyl(.72, .1, .285, .137, .02, metal('#a89a88', .35))
    for i in range(40):
        ball(.45 + r.uniform(-.08, .08), -.05 + r.uniform(-.06, .06), .004, .005, mat('#f4f0e0', .5))
    for x in (-2.4, -1.7, 1.9, 2.5):
        plant(x, 1.9 + r.uniform(-.3, .3), 0, 1.5, int(abs(x) * 7))
    box(0, 3.6, 1.0, 9, .1, 2.6, mat('#3a4a6a', .95), 0)

def ulan_lights():
    point(-.75, .35, 1.95, 90, '#ffc070', .08)
    point(1.0, -.5, 1.2, 45, '#ffb060', .15)
    area(0, -2.6, 2.0, 45, '#a8b8ff', 2.4, (0, 1, .7))
    area(-2.2, -1.4, 2.6, 30, '#6a82e0', 1.6, (0, .6, .6))
    area(2.4, .2, 2.4, 34, '#8aa8ff', 1.0, (0, .6, .8))

def gate():
    """The front of the family's house: a fence, an iron gate, lit windows; later dark and padlocked."""
    sky('#8aa0c0' if BUKAS else '#232c44', .6)
    box(0, 1.0, -.07, 9, 9, .06, mat('#6a5c4a', .8, grain=.4, scale=8, bump=.4), 0)
    wall = plaster('#c8b48a')
    box(0, 2.9, 1.35, 3.4, .12, 2.7, plaster('#8a9a86'), 0)
    box(0, 2.82, 2.82, 3.8, .7, .1, metal('#7a3a2a', .5), .006)
    for x in (-.95, .95):
        capiz(x, 2.82, 1.45, .66, .82, '#ffd890' if BUKAS else '#1a2236', 2.0 if BUKAS else .15, '#4a2c14')
    box(0, 2.82, .98, .62, .06, 1.96, wood('#6a3c18'), .012)
    for x in (-1.45, 1.45):
        box(x, 1.5, .55, 1.5, .14, 1.1, wall, .014)
        box(x * .5, 1.5, .72, .16, .18, 1.44, wall, .016)
        ball(x * .5, 1.5, 1.52, .09, wall)
    iron = metal('#2a2c30', .45)
    for i in range(11):
        x = -.6 + i * .12
        if BUKAS and x > .02:
            continue
        cyl(x, 1.52, .6, .014, 1.16, iron)
    for z in (.16, 1.08):
        box(-.3 if BUKAS else 0, 1.52, z, .66 if BUKAS else 1.26, .03, .045, iron, .006)
    if BUKAS:
        for i in range(5):
            cyl(.63 + i * .02, 1.45 - i * .12, .6, .014, 1.16, iron)
    else:
        box(.03, 1.47, .72, .13, .06, .11, metal('#c8a23a', .3), .014)
        tube([(-.06, 1.49, .8), (.0, 1.47, .73), (.08, 1.49, .8)], .012, metal('#9a9ea6', .3))
    plant(-1.55, 1.25, 0, 1.0, 5)
    plant(1.6, 1.3, 0, 1.15, 21)

def gate_lights():
    if BUKAS:
        sun(1.6, '#ffc890', (.5, .5, -.6), 4)
        point(0, 2.6, 1.6, 30, '#ffb860', .1)
        area(-1.8, -1.0, 2.0, 18, '#c0d0ff', 1.6, (0, 1.5, 1))
    else:
        area(-2.2, -1.2, 2.4, 40, '#5a70d0', 1.6, (0, 1.5, .8))
        point(1.2, .9, 2.4, 18, '#ffc870', .1)

SHOTS.update({
    'ulan':     {'set': ulan, 'lights': ulan_lights, 'front': nothing, 'cam': (0, -4.5, 1.28), 'lens': 64, 'feet': .9, 'fstop': 2.2, 'focus': 4.6, 'exp': .7,
                 'spots': {'can': (.72, .1, .15, .3)}, 'chars': [C('dalaga', -.1, .15, 1.42)]},
    'gate':     {'set': gate, 'lights': gate_lights, 'front': nothing, 'cam': (0, -4.4, 1.35), 'lens': 62, 'feet': .9, 'fstop': 2.2, 'focus': 4.6, 'exp': .1, 'open': True,
                 'chars': [C('dalaga', -.36, .1, 1.42), C('ale', .4, .9, 1.4)]},
    'gateshut': {'set': gate, 'lights': gate_lights, 'front': nothing, 'cam': (0, -4.4, 1.35), 'lens': 62, 'feet': .9, 'fstop': 2.2, 'focus': 4.6, 'exp': .2,
                 'chars': [C('dalaga', 0, .2, 1.42)]},
})

# ---------------------------------------------------------------- Part 5: the finale, all new things
def treasure_box(x, y, z, open_=True):
    """Lola's wooden box: dark mahogany, brass corners and bands, a brass lock, the lid thrown back, a letter with a red wax seal inside."""
    w, d, h = .5, .32, .22
    wd, brass = wood_x('#4a2210', .38), metal('#d8a83a', .22)
    box(x, y, z + h / 2, w, d, h, wd, .012)
    for dx in (-.17, .17):
        box(x + dx, y, z + h / 2, .035, d + .006, h + .006, brass, .004)
    for sx in (-1, 1):
        for sy in (-1, 1):
            box(x + sx * (w / 2 - .01), y + sy * (d / 2 - .01), z + h / 2, .03, .03, h + .008, brass, .004)
    box(x, y - d / 2 - .006, z + h - .05, .07, .014, .09, brass, .004)
    ball(x, y - d / 2 - .016, z + h - .055, .012, metal('#2a1a08', .4))
    lid = box(x, y, z + h + .015, w + .02, d + .02, .05, wd, .012)
    if open_:
        hinge = (y + d / 2 + .01, z + h)
        a_ = math.radians(-104)
        lid.location = (x, hinge[0] + (-(d + .02) / 2) * math.cos(a_), hinge[1] + (-(d + .02) / 2) * math.sin(a_))
        lid.rotation_euler = (a_, 0, 0)
        box(x, y, z + h - .01, w - .05, d - .05, .01, mat('#6a1a20', .85, grain=.2, scale=40, bump=.3), .002)
        # the letter standing up out of the box, and the baby's photograph in front of it
        box(x - .03, y + .02, z + h + .05, .26, .008, .34, mat('#f0e0b8', .8, grain=.18, scale=24, bump=.15), .002, .0, -.08)
        for i in range(5):
            box(x - .03 - .004, y + .014, z + h + .15 - i * .045, .18, .003, .006, mat('#5a3a1a', .5), .001, 0, -.08)
        ball(x - .02, y + .012, z + h + .09, .034, mat('#b01820', .3), (1, .35, 1))
        box(x + .13, y - .1, z + h + .03, .15, .11, .006, mat('#d8c08c', .7, grain=.3, scale=30), .002, .5)
        point(x, y - .02, z + h + .06, 12, '#ffd078', .08)
        cyl(x, y, z + h + .004, .2, .004, mat('#ffe090', .5, emit=6.0))

def lantern(x, y, z, glow=40.0):
    """A brass hurricane lantern with a real flame."""
    brass, glass_ = metal('#c8952e', .26), mat('#ffe2a8', .05, trans=.9, emit=1.2)
    lathe(x, y, z, [(0, 0), (.06, 0), (.065, .015), (.05, .03), (0, .03)], brass)
    cyl(x, y, z + .13, .045, .2, glass_)
    lathe(x, y, z + .23, [(.05, 0), (.052, .01), (.02, .06), (0, .065)], brass)
    tube([(x - .055, y, z + .22), (x, y, z + .38), (x + .055, y, z + .22)], .006, brass)
    ball(x, y, z + .08, .018, mat('#ffb030', .3, emit=40.0), (1, 1, 1.9))
    point(x, y, z + .1, glow, '#ffb858', .06)

def enamel_plates(x, y, z, n=4):
    for i in range(n):
        lathe(x, y, z + i * .017, [(0, 0), (.1, 0), (.14, .02), (.15, .028), (.145, .03), (.1, .008), (0, .008)], mat('#f4f0e4', .22, grain=.04, scale=20))
        lathe(x, y, z + i * .017 + .001, [(.143, .0285), (.15, .0285), (.15, .0305), (.143, .0305)], mat('#2a5aa0', .3))

def new_sign():
    """The new sign over the old one: both names, hand-painted, two lanterns hanging from it."""
    box(0, 2.18, 2.06, 2.5, .07, .4, wood_x('#2e1608'), .012)
    box(0, 2.14, 2.06, 2.4, .012, .32, paint('#1c5a4a'), 0)
    text('KARINDERYA NINA PILAR AT ROSARIO', 0, 2.128, 2.06, .13, mat('#ffe9a8', .35, emit=.5), 2.3)
    for sx in (-1.1, 1.1):
        tube([(sx, 2.17, 2.26), (sx, 2.17, 2.46)], .004, mat('#2a1a0c', .6))
        ball(sx, 2.17, 1.84, .045, mat('#ffe090', .3, emit=18.0))
        point(sx, 2.1, 1.84, 12, '#ffc060', .08)

def karinderya_new():
    karinderya()
    new_sign()

def finale_lights():
    point(0, .5, 2.2, 70, '#ffd088', .12)
    area(1.8, 2.05, 1.7, 80, '#ffe0b0', .7, (0, .3, .8))
    area(-2.3, -1.0, 2.3, 70, '#ffc078', 1.0, (0, 1, .7))
    area(1.9, -1.8, 1.8, 14, '#d8e4ff', 1.4, (0, 1, 1))

def front_f_boxc():
    table(0, -.3, .5, 1.3, .62, '#6a3c18')
    treasure_box(.05, -.34, .5, False)
    lantern(-.45, -.22, .5)

def front_f_box():
    table(0, -.3, .5, 1.3, .62, '#6a3c18')
    treasure_box(.05, -.34, .5)
    lantern(-.45, -.22, .5)
    for dx, tilt in ((-.18, -.3), (.2, .4)):
        pass
    box(.36, -.18, .515, .2, .06, .014, metal('#d8a83a', .2), .004, .4)
    box(.42, -.15, .515, .16, .05, .014, metal('#d8a83a', .2), .004, -.3)

def front_f_morning():
    table(-.3, -.35, .72, 1.3, .5, '#6a3c18', '#f4eedf')
    enamel_plates(-.75, -.36, .722, 5)
    pot(-.3, -.34, .735, .15, False)
    cyl(-.3, -.34, .86, .135, .01, mat('#f2e2b0', .25, grain=.3, scale=60))
    pot(.14, -.34, .735, .12, False)
    lantern(.52, -.3, .72)
    box(-.28, -.56, .46, 1.3, .02, .5, wood_x('#1c5a4a', .4))

SHOTS.update({
    'f_box':     {'set': karinderya_new, 'lights': finale_lights, 'front': front_f_box, 'cam': (0, -3.3, 1.32), 'lens': 72, 'feet': .92, 'fstop': 2.0, 'focus': 3.1, 'exp': .35, 'chars': []},
    'f_morning': {'set': karinderya_new, 'lights': finale_lights, 'front': front_f_morning, 'cam': (0, -4.2, 1.42), 'lens': 70, 'feet': 1.0, 'fstop': 1.6, 'focus': 4.0, 'exp': .35, 'chars': []},
})

# ---------------------------------------------------------------- Part 5, the other scenes
def street_new():
    """The street, with the new two-name sign hung over the old one (open or shut, by BUKAS)."""
    street()
    box(0, 2.46, 1.93, 2.7, .08, .44, wood_x('#2e1608'), .012)
    box(0, 2.415, 1.93, 2.6, .012, .36, paint('#1c5a4a'), 0)
    text('KARINDERYA NINA PILAR AT ROSARIO', 0, 2.402, 1.93, .14, mat('#ffe9a8', .35, emit=.6), 2.5)
    for sx in (-1.2, 1.2):
        tube([(sx, 2.44, 2.15), (sx, 2.44, 2.34)], .004, mat('#2a1a0c', .6))
        lantern(sx, 2.3, 1.5, 22.0)

def shrine():
    """Lola's corner: her portrait frame on the wall, candles and a lantern on a little table, fresh flowers."""
    karinderya_new()
    frame(-.55, 2.12, 1.28, .5, .62, '#efe4cc', False)
    box(-.55, 2.1, 1.28, .58, .03, .7, wood_x('#3a1c0c'), .01)

def front_shrine():
    table(-.55, -.18, .78, .62, .36, '#6a3c18', '#f4eedf')
    lantern(-.55, -.16, .78, 30.0)
    for dx in (-.2, .2):
        cyl(-.55 + dx, -.2, .85, .022, .14, paint('#f4eedf', .5))
        ball(-.55 + dx, -.2, .935, .012, mat('#ffb030', .4, emit=30.0), (1, 1, 2))
        point(-.55 + dx, -.2, .96, 2, '#ffb858', .02)
    r = random.Random(4)
    for i in range(9):
        a_ = i / 9 * math.tau
        ball(-.55 + math.cos(a_) * .07, -.16 + math.sin(a_) * .04, .86, .026, mat(r.choice(['#f4eedf', '#f2c14e', '#e8486a']), .4), (1, 1, .7), 10)
    cyl(-.55, -.16, .81, .04, .06, mat('#8a5a30', .6))

def title_set():
    """Warm dark backdrop for the end title: bokeh lanterns and big gold letters."""
    sky('#1a0c08', .4)
    box(0, 2.6, 1.4, 8, .1, 6, mat('#3a1a0c', .9, grain=.3, scale=3, bump=.3), 0)
    box(0, 1.0, -.06, 8, 8, .05, mat('#2a140a', .4, grain=.3, scale=6), 0)
    gold = metal('#e8b84a', .2)
    text('THINGIFY', 0, 1.9, 1.55, .5, gold, 1.5, .06)
    text('Bawat Kuwento, May Hiwaga.', 0, 1.9, 1.05, .13, mat('#ffe9b8', .4, emit=.8), 1.5, .02)
    r = random.Random(9)
    for i in range(16):
        ball(r.uniform(-2.2, 2.2), r.uniform(2.0, 2.4), r.uniform(.2, 2.8), r.uniform(.03, .09), mat('#ffd078', .3, emit=16.0))

def title_lights():
    point(0, .6, 1.8, 70, '#ffd088', .3)
    area(0, 0, 3.0, 90, '#ffb860', 3.0, (0, 1, 0))
    area(2.0, -1.0, 1.4, 50, '#ffd8a0', 1.6, (0, 1, 0))

def front_f_table(): 
    table(0, -.42, .72, 2.3, .46, '#6a3c18', '#f4eedf')
    pot(-.8, -.42, .735, .16, False)
    pot(-1.12, -.44, .735, .11, False)
    enamel_plates(-.26, -.42, .722, 2)
    enamel_plates(.26, -.42, .722, 6)
    enamel_plates(.55, -.45, .722, 3)
    lantern(.98, -.38, .72, 30.0)

def key3d(x, z, part):
    """A brass key lying in the picture: a ring, a long shank, teeth. Halves meet on a jagged cut at x + .02."""
    brass = metal('#e0b040', .2)
    full = part == 'whole'
    if part in ('left', 'whole'):
        ring = [(x - .21 + math.cos(i / 24 * math.tau) * .085, 0, z + math.sin(i / 24 * math.tau) * .085) for i in range(25)]
        tube(ring, .022, brass)
        box(x - .02, 0, z, .3, .036, .04, brass, .008)
        ball(x - .21, 0, z, .036, brass, (1, .5, 1))
    if part in ('right', 'whole'):
        x0 = x + (.0 if full else .06)
        box(x0 + .17, 0, z, .3, .036, .04, brass, .008)
        for i, hh in enumerate((.1, .06, .1)):
            box(x0 + .27 + i * .05, 0, z - .02 - hh / 2, .028, .036, hh, brass, .006)
        box(x0 + .02, 0, z, .05, .036, .04, brass, .008)

def prop_scene(name):
    if name in ('key_l', 'key_r', 'key'):
        key3d(0, .14, {'key_l': 'left', 'key_r': 'right', 'key': 'whole'}[name])
    elif name == 'letter':
        box(0, 0, .14, .3, .006, .38, mat('#f0e0b8', .8, grain=.2, scale=24, bump=.2), .002, 0, -.03)
        for i, w_ in enumerate((.22, .24, .2, .24, .16)):
            box(0, -.005, .26 - i * .05, w_, .002, .008, mat('#4a2a10', .5), .001, 0, -.03)
        text('Mahal kong mga apo,', 0, -.008, .3, .02, mat('#3a1c08', .5), .24)
        ball(.07, -.012, .0, .034, mat('#b01820', .25), (1, .3, 1))
    elif name == 'plate':
        enamel_plates(0, 0, .0, 1)
        ball(-.03, -.02, .045, .06, mat('#f8f4e8', .5), (1, 1, .55))
        for dx, dy in ((.06, .03), (.08, -.02), (.03, .06)):
            ball(dx, dy, .04, .028, mat('#7a3410', .45), (1, 1, .6), 12)
        ball(-.09, .05, .036, .02, mat('#4e9a3a', .45), (1, 1, .6), 10)

PROPSHOTS = {'key_l': (1.0, 60), 'key_r': (1.0, 60), 'key': (1.15, 60), 'letter': (.95, 70), 'plate': (.8, 70)}

SHOTS.update({
    'f_box':    {'set': karinderya_new, 'lights': finale_lights, 'front': front_f_box, 'cam': (0, -4.2, 1.38), 'lens': 70, 'feet': .99, 'fstop': 1.4, 'focus': 4.0, 'exp': .35,
                 'chars': [C('apo', -.66, .12, 1.44), C('christian', .66, .12, 1.46)]},
    'f_four':   {'set': karinderya_new, 'lights': finale_lights, 'front': front_f_table, 'cam': (0, -5.0, 1.5), 'lens': 54, 'feet': .88, 'fstop': 1.6, 'focus': 4.7, 'exp': .35,
                 'chars': [C('ben', -.78, .1, 1.52), C('apo', -.26, .1, 1.44), C('riza', .26, .1, 1.45), C('christian', .78, .1, 1.46)]},
    'f_boxc':   {'set': karinderya_new, 'lights': finale_lights, 'front': front_f_boxc, 'cam': (0, -4.2, 1.38), 'lens': 70, 'feet': .99, 'fstop': 1.4, 'focus': 4.0, 'exp': .35,
                 'chars': [C('apo', -.66, .12, 1.44), C('christian', .66, .12, 1.46)]},
    'f_shut':   {'set': street_new, 'lights': street_lights, 'front': nothing, 'cam': (0, -6.4, 1.45), 'lens': 50, 'feet': .8, 'fstop': 2.4, 'focus': 6.4, 'exp': -.05,
                 'chars': [C('ben', -.85, .35, 1.52), C('apo', -.28, .35, 1.44), C('riza', .28, .35, 1.45), C('christian', .85, .35, 1.46)]},
    'f_open':   {'set': street_new, 'lights': street_lights, 'front': nothing, 'cam': (0, -6.4, 1.45), 'lens': 50, 'feet': .8, 'fstop': 2.4, 'focus': 6.4, 'exp': -.05, 'open': True,
                 'chars': [C('suki', -.5, .35, 1.36), C('ben', -.85, .35, 1.52), C('apo', -.28, .35, 1.44), C('riza', .28, .35, 1.45), C('christian', .85, .35, 1.46)]},
    'f_shrine': {'set': shrine, 'lights': finale_lights, 'front': front_shrine, 'cam': (0, -4.2, 1.38), 'lens': 70, 'feet': .99, 'fstop': 1.4, 'focus': 4.0, 'exp': .3,
                 'spots': {'photo': (-.55, 2.12, 1.28, .62)}, 'chars': [C('christian', .5, .12, 1.46)]},
    'f_title':  {'set': title_set, 'lights': title_lights, 'front': nothing, 'cam': (0, -4.2, 1.4), 'lens': 62, 'feet': .9, 'fstop': 1.2, 'focus': 6.0, 'exp': .35, 'chars': []},
})

# ---------------------------------------------------------------- Ang Tahian ni Lola, Part 1
RED = lambda: mat('#c8202c', .5, grain=.15, scale=60, bump=.2)

def text_flat(t, x, y, z, size, m, width=None, rot=0.0):
    cu = bpy.data.curves.new('t', 'FONT')
    cu.body, cu.size, cu.align_x, cu.align_y, cu.extrude = t, size, 'CENTER', 'CENTER', .0015
    cu.font = FONT
    o = bpy.data.objects.new('text', cu)
    cu.materials.append(m)
    o.location, o.rotation_euler = (x, y, z), (0, 0, rot)
    bpy.context.collection.objects.link(o)
    if width:
        bpy.context.view_layer.update()
        if o.dimensions.x > width:
            o.scale = (width / o.dimensions.x,) * 3
    return o

def envelope(x, y, z, name, rot=0.0, w=.2, h=.12, sewn=True):
    """A cream envelope lying flat, its mouth sewn shut with red thread, a name in ink."""
    paper = mat('#efe2c0', .85, grain=.16, scale=40, bump=.18)
    o = box(x, y, z + .003, w, h, .006, paper, .0015, rot)
    c, sn = math.cos(rot), math.sin(rot)
    def at_(dx, dy):
        return (x + dx * c - dy * sn, y + dx * sn + dy * c)
    # the flap: a darker band across the top and the fold line
    fx, fy = at_(0, h * .27)
    box(fx, fy, z + .0065, w * .98, h * .46, .002, mat('#e4d4aa', .85, grain=.14, scale=40), .0005, rot)
    # stitches
    for i in range(9):
        dx = -w * .42 + i * (w * .84 / 8)
        sx, sy = at_(dx, h * .035)
        box(sx, sy, z + .0085, .006, .026, .0035, RED(), .0008, rot + .35)
    px, py = at_(-w * .42, h * .035); qx, qy = at_(w * .42, h * .035)
    tube([(px, py, z + .0085), (qx, qy, z + .0085)], .0015, RED())
    tx, ty = at_(0, -h * .2)
    text_flat(name, tx, ty, z + .0072, h * .22, mat('#2a1a10', .6), w * .8, rot)
    return o

def singer(x, y, drawer_out=0.0, cloth=True):
    """Lola Cely's old treadle sewing machine: iron stand and wheel, a wooden top with a drawer, a black head with gold, red thread."""
    iron, black = metal('#1c1a1c', .38), mat('#14100f', .18, metal=.35)
    gold, wd = metal('#d8a83a', .22), wood_x('#6a3a1c', .4)
    for dx in (-.46, .46):
        box(x + dx, y, .35, .045, .4, .7, iron, .01)
        box(x + dx, y, .03, .09, .46, .05, iron, .01)
    box(x, y, .06, .9, .16, .035, iron, .008)
    cyl(x + .39, y - .02, .4, .15, .03, iron, 40, (0, math.pi / 2, 0))
    cyl(x + .39, y - .02, .4, .11, .036, metal('#6a6a70', .3), 40, (0, math.pi / 2, 0))
    box(x, y, .795, 1.15, .52, .05, wd, .012)
    box(x, y - .26, .73, .48, .02, .12, wood_x('#7a4622', .4), .006)
    ball(x, y - .275, .73, .018, gold)
    if drawer_out:
        cy_ = y - .26 - drawer_out + .22
        box(x, y - .26 - drawer_out, .74, .46, .02, .11, wood_x('#7a4622', .4), .006)
        box(x, cy_, .695, .44, .44, .012, wood_x('#5a3216', .45), .004)
        for sx_ in (-.22, .22):
            box(x + sx_, cy_, .74, .014, .44, .1, wood_x('#7a4622', .4), .004)
        box(x, cy_ + .22, .74, .44, .014, .1, wood_x('#7a4622', .4), .004)
        for i_ in range(10):
            envelope(x - .14 + (i_ % 2) * .15 + .01 * (i_ % 3), cy_ - .17 + (i_ // 2) * .075, .706 + .004 * (i_ % 3), '', (i_ % 3 - 1) * .06, .13, .075)
    # the head
    box(x - .05, y + .02, .865, .5, .17, .09, black, .03)
    box(x + .17, y + .02, .97, .1, .15, .3, black, .03)
    box(x - .05, y + .02, 1.07, .5, .14, .1, black, .04)
    box(x - .05, y - .06, .88, .4, .004, .022, gold, .001)
    box(x - .09, y - .07, 1.07, .22, .004, .026, gold, .001)
    cyl(x - .26, y - .06, .98, .002, .22, metal('#c8ccd4', .12))
    cyl(x - .26, y - .06, .9, .0035, .1, metal('#e0e4ea', .1))
    cyl(x + .24, y - .02, .98, .07, .02, metal('#c0c0c8', .25), 36, (math.pi / 2, 0, 0))
    # the spool of red thread on its pin and the thread down to the needle
    cyl(x + .0, y + .02, 1.145, .03, .06, RED(), 20)
    tube([(x, y + .02, 1.16), (x - .1, y - .04, 1.12), (x - .26, y - .06, 1.04), (x - .26, y - .062, .9)], .0015, RED())
    if cloth:
        box(x - .26, y - .1, .83, .36, .3, .008, mat('#2a58a0', .85, grain=.12, scale=50, bump=.25), .003, .1)
        box(x - .3, y - .26, .79, .3, .14, .006, mat('#2a58a0', .85, grain=.12, scale=50, bump=.25), .003, .1, 0)
        tube([(x - .26, y - .06, .835), (x - .4, y - .05, .835)], .0016, RED())

def door_panel(angle=0.0, y=2.19):
    """Lola Cely's door at x = 1.0: a frame, a panel with a glass pane, a brass knob. `angle` swings it toward the camera; the doorway glows."""
    w_ = .86
    box(1.0, y + .03, 1.05, 1.1, .06, 2.1, wood_x('#4a2810'), .01)
    if angle > 0:
        box(1.0, y - .004, 1.05, w_, .01, 1.94, mat('#ffe8b0', .5, emit=6.0), 0)
        th = -angle
        hx = 1.0 - w_ / 2
        cx, cy = hx + w_ / 2 * math.cos(th), y + w_ / 2 * math.sin(th)
        box(cx, cy, 1.05, w_, .04, 1.94, wood_x('#6a3a1a', .45), .01, th)
        ball(hx + (w_ - .25) * math.cos(th), y + (w_ - .25) * math.sin(th) - .03, 1.0, .028, gold_mat())
    else:
        box(1.0, y, 1.05, w_, .04, 1.94, wood_x('#6a3a1a', .45), .01)
        box(1.0, y - .025, 1.55, .5, .02, .62, mat('#dff0ff', .1, emit=2.6, trans=.6), .004)
        ball(.75, y - .05, 1.0, .028, gold_mat())

def cely_room(machine=True, drawer=0.0, door=True, cloth=True, bags=True, chair=True, door_open=0.0):
    """Lola Cely's front room in a seaside barangay: blue shutters, a capiz window, honey boards, a treadle machine."""
    sky('#243448', .5)
    wall = plaster('#8fb4b0')
    box(0, 2.3, 1.6, 6.4, .1, 3.2, wall, 0)
    for x in (-2.7, 2.7):
        box(x, 1.0, 1.6, .1, 3.6, 3.2, plaster('#86aaa6'), 0)
    box(0, 1.0, 3.2, 6.0, 4.2, .1, wood_x('#3a2010'), 0)
    for i in range(14):
        box(-2.7 + i * .42, 1.0, 3.12, .09, 4.2, .12, wood_x('#2a160a'), .01)
    for i in range(34):
        box(-3.3 + i * .2, 0.6, -.025, .19, 7.2, .05, wood_x(['#a8763a', '#b8843e', '#9a6a32'][i % 3], .5), .004)
    # window with blue shutters, left
    capiz(-1.5, 2.22, 1.6, 1.0, 1.1, '#ffe8b8', 3.4)
    for dx in (-.72, .72):
        box(-1.5 + dx, 2.18, 1.6, .5, .05, 1.2, paint('#2f7aa8'), .01)
        for k in range(6):
            box(-1.5 + dx, 2.15, 1.2 + k * .15, .44, .02, .03, paint('#256890'), .004)
    if door:
        door_panel(door_open)
    box(-.25, 2.22, 1.9, .5, .02, .62, mat('#f3ead6', .7), .003)
    frame(-.25, 2.2, 1.9, .5, .62, '#e8dcc0', False, '#4a2a14')
    ball(-.25, 2.17, 1.88, .1, paint('#8a6a50'), (1, .1, 1.1))
    # calendar, a fishing net and a lamp
    box(.52, 2.22, 1.7, .26, .02, .38, mat('#e8d8b0', .8), .004)
    tube([(2.0, 2.2, 2.6), (2.5, 2.2, 1.7), (2.55, 2.2, 1.0)], .012, mat('#b8a478', .8))
    if machine:
        singer(-.35, .75, drawer, cloth)
        if chair:
            monobloc_wood(-.35, .05)
    if bags:
        box(1.9, .6, .26, .62, .25, .46, mat('#2a3a58', .6, grain=.1, scale=30, bump=.3), .04, .3)
        box(1.9, .6, .26, .64, .02, .1, mat('#8a5a2a', .5), .005, .3)
    for x in (-2.2, 2.3):
        plant(x, 1.9, 0, 1.0, 4 if x < 0 else 7)

def gold_mat():
    return metal('#d8a83a', .25)

def monobloc_wood(x, y):
    wd = wood_x('#7a4a22', .5)
    box(x, y, .45, .4, .4, .04, wd, .008)
    box(x, y + .18, .75, .4, .04, .5, wd, .008)
    for dx in (-.17, .17):
        for dy in (-.17, .17):
            box(x + dx, y + dy, .22, .035, .035, .44, wd, .004)

def cely_lights():
    area(-1.5, 1.9, 1.6, 120, '#ffe0a8', 1.0, (0, -1, 0))
    point(-.35, .5, 2.4, 55, '#ffd090', .2)
    area(1.45, 1.9, 1.6, 60, '#d8ecff', .8, (0, -1, 0))
    area(0, -2.2, 2.6, 18, '#ffe8c8', 3.0, (0, 1, -.4))

def desk_set(fan=False, count=20, rot_jit=True):
    """Dark wood table top seen from above or the side with the 20 sewn envelopes laid out."""
    sky('#1c1814', .4)
    box(0, 0, -.02, 3.2, 3.0, .04, wood_x('#4a2a14', .4), 0)
    cloth_ = mat('#d8c8a8', .9, grain=.12, scale=24, bump=.2)
    box(0, 0, 0, 1.3, .9, .01, cloth_, .004)
    names = ['Ramon', 'Aling Pasing', 'Kapitan', 'Nanay', 'Mila', 'Tonyo', 'Aling Cora', 'Padre Lito', 'Nene', 'Berto', 'Ising', 'Doc Ben', 'Tiya Luz', 'Mang Pepe', 'Ka Ric', 'Lolo Gus', 'Ate Liza', 'Dan', 'Mario', 'Ibang Tao']
    r = random.Random(5)
    for i in range(count):
        if fan:
            a_ = -.9 + i * .1
            envelope(-.1 + i * .02 + math.sin(a_) * .0, .0 + i * .004, .006 * i, names[i], a_, .2, .12)
        else:
            col, row = i % 5, i // 5
            envelope(-.3 + col * .15, .17 - row * .115, .003, names[i], r.uniform(-.06, .06), .13, .085)

def desk_lights():
    area(-.5, -.3, 1.2, 80, '#ffd8a0', .8, (0, 0, 0))
    point(.6, .4, .7, 8, '#ffc070', .1)
    area(.4, .8, 1.0, 22, '#9ac0ff', 1.0, (0, 0, 0))

def front_boundary():
    pass

def front_phone_fg():
    # blurred spools and a hank of red thread in the lower foreground
    for i, (dx, dz) in enumerate(((-.28, -.15), (-.2, -.2), (-.34, -.25))):
        cyl(dx, -.35, .62 + dz, .05, .08, mat(['#c8202c', '#2a58a0', '#e8c83a'][i], .5))
    tube([(-.42, -.34, .42), (-.25, -.36, .5), (-.1, -.34, .44)], .01, RED())

def front_machine_fg():
    box(-.5, -.15, .16, .9, .35, .03, metal('#1c1a1c', .38), .01)
    cyl(-.1, -.15, .26, .22, .03, metal('#26242a', .4), 40, (0, math.pi / 2, 0))
    box(-1.0, -.15, .12, .06, .06, .24, metal('#1c1a1c', .38), .01)

def front_thread_across():
    pass

def thread_floor():
    """A red thread from Dino's feet to Mang Ramon's, lying across the boards."""
    tube([(-.55, -.25, .006), (-.2, -.12, .012), (.2, .2, .006), (.6, .55, .012), (1.0, 1.0, .006)], .005, RED())

def desk_thread():
    # a single red thread, taut, from an envelope toward the back (the door)
    tube([(-.3, .17, .012), (-.3, .6, .03), (-.3, 1.6, .06)], .003, RED())

def palm(x, y, lean=.1, h=3.6, seed=1):
    r = random.Random(seed)
    trunk = wood('#6a4a2a', .6)
    pts = [(x, y, 0), (x + lean * h * .4, y, h * .5), (x + lean * h, y, h)]
    tube(pts, .09, trunk, True, [1.3, 1.0, .7])
    for i in range(9):
        a_ = i / 9 * math.tau + r.uniform(-.2, .2)
        tip = (x + lean * h + math.cos(a_) * 1.5, y + math.sin(a_) * 1.5, h - .5 + r.uniform(-.2, .15))
        tube([(x + lean * h, y, h), (x + lean * h + math.cos(a_) * .8, y + math.sin(a_) * .8, h + .25), tip], .05, mat('#3d8a3a', .6, grain=.3, scale=8), True, [1.4, 1.0, .1])

def cely_front(door_open=0.0):
    """The front of Lola Cely's house by day: blue-green walls, blue shutters, a roof, a concrete path, palms, a low fence."""
    sky('#9ccaf0', 1.1)
    wall = plaster('#8fb4b0')
    box(0, 2.3, 1.6, 6.4, .1, 3.2, wall, 0)
    box(0, 2.3, 3.3, 6.4, .1, .5, plaster('#a8c4be'), 0)
    box(0, -1.0, -.08, 16, 14, .1, mat('#5a8a3a', .9, grain=.35, scale=14, bump=.4), 0)
    box(1.0, .4, -.02, 1.1, 4.2, .04, mat('#c8c4b8', .8, grain=.2, scale=10, bump=.3), .004)
    box(1.0, 2.0, .06, 1.5, .5, .12, mat('#b8b4a8', .8, grain=.2, scale=10), .01)
    capiz(-1.5, 2.22, 1.6, 1.0, 1.1, '#ffe8b8', 2.4)
    for dx in (-.72, .72):
        box(-1.5 + dx, 2.18, 1.6, .5, .05, 1.2, paint('#2f7aa8'), .01)
        for k in range(6):
            box(-1.5 + dx, 2.15, 1.2 + k * .15, .44, .02, .03, paint('#256890'), .004)
    door_panel(door_open)
    # the roof, its eave over the front wall
    r_ = box(0, 1.9, 3.75, 7.0, 2.8, .07, metal('#8a3a2a', .5), .01)
    r_.rotation_euler = (.5, 0, 0)
    for i in range(14):
        box(-3.3 + i * .5, 1.9, 3.78, .02, 2.8, .05, metal('#6a2a1c', .5), 0).rotation_euler = (.5, 0, 0)
    # a fence of bamboo posts and rails
    for i in range(15):
        x_ = -3.6 + i * .5
        if abs(x_ - 1.0) < .75:
            continue
        box(x_, -.2, .35, .05, .05, .7, wood('#b8924a'), .004)
    for z_ in (.28, .55):
        box(-1.35, -.2, z_, 4.4, .035, .035, wood('#b8924a'), .004)
        box(2.8, -.2, z_, 1.6, .035, .035, wood('#b8924a'), .004)
    palm(-2.9, 1.3, .12, 3.8, 3)
    palm(3.0, 1.6, -.1, 3.4, 8)
    for x, y in ((-2.0, 1.5), (2.2, 1.4), (-.6, 1.6)):
        plant(x, y, 0, 1.2, int(abs(x) * 5))
    # a hanging lantern at the door
    lantern(.25, 2.1, 1.7, 18.0)

def front_lights():
    area(-2.5, -4.0, 6.0, 1100, '#fff0d4', 6.0, (0, 2, 1))
    area(3.0, -3.0, 4.0, 300, '#cfe4ff', 4.0, (0, 2, 1))
    point(1.0, 2.0, 1.4, 25, '#ffc880', .2)

SHOTS.update({
    # from above: Mang Ramon on the path toward the door
    'e_aerial':   {'set': cely_front, 'lights': front_lights, 'front': nothing, 'cam': (.5, -4.6, 5.0), 'lens': 30, 'feet': .8, 'fstop': 5.6, 'focus': 7.0, 'exp': .15, 'shift': 0, 'tilt': .6,
                   'chars': [C('ramon', 1.0, 0.0, 1.56)]},
    # at the door, the hand about to push it
    'e_front':    {'set': cely_front, 'lights': front_lights, 'front': nothing, 'cam': (.4, -4.6, 1.45), 'lens': 50, 'feet': .86, 'fstop': 4.0, 'focus': 5.6, 'exp': .15,
                   'chars': [C('ramon', 1.0, 1.75, 1.56)]},
    'e_front_open': {'set': lambda: cely_front(1.1), 'lights': front_lights, 'front': nothing, 'cam': (.4, -4.6, 1.45), 'lens': 50, 'feet': .86, 'fstop': 4.0, 'focus': 5.6, 'exp': .15,
                   'chars': [C('ramon', .75, 1.55, 1.56)]},
    # inside, the door thrown open and the light behind Ramon
    't_two_open': {'set': lambda: cely_room(True, 0, True, False, True, True, 1.25), 'lights': cely_lights, 'front': nothing, 'cam': (0, -4.6, 1.38), 'lens': 54, 'feet': .9, 'fstop': 2.6, 'focus': 4.6, 'exp': .25,
                   'chars': [C('dino', -.55, .1, 1.62), C('ramon', .95, 1.95, 1.56)]},
    # the slam, low: the door half shut
    't_slam':     {'set': lambda: cely_room(False, 0, True, False, True, True, .3), 'lights': cely_lights, 'front': nothing, 'cam': (.45, -2.4, .18), 'lens': 28, 'feet': .85, 'fstop': 5.6, 'focus': 3.5, 'exp': .15, 'shift': 0, 'tilt': -.06, 'chars': []},
    # the opening macro: the stitched mouth fills the frame
    't_stitch':  {'set': lambda: (desk_set(False, 20), ), 'lights': desk_lights, 'front': nothing, 'cam': (-.31, .02, .34), 'lens': 90, 'feet': .9, 'fstop': 4.0, 'focus': .34, 'exp': -.35, 'shift': 0, 'tilt': 1.2, 'chars': []},
    # high from the rafters: Dino is tiny in the big empty room
    't_high':    {'set': cely_room, 'lights': cely_lights, 'front': nothing, 'cam': (0, -2.6, 2.95), 'lens': 24, 'feet': .8, 'fstop': 4.0, 'focus': 4.0, 'exp': .35, 'shift': 0, 'tilt': .52,
                  'chars': [C('dino', .1, .3, .75)]},
    # over a phone: Dino on one side, spools in the foreground
    't_phone':   {'set': lambda: cely_room(True, 0, True, True, True), 'lights': cely_lights, 'front': front_phone_fg, 'cam': (0, -3.2, 1.3), 'lens': 80, 'feet': 1.0, 'fstop': 1.6, 'focus': 3.2, 'exp': .3,
                  'chars': [C('dino', .3, 1.3, 1.62)]},
    # low from the floor: the machine looms over a treadle
    't_low':     {'set': lambda: cely_room(True, 0, False, True, False, False), 'lights': cely_lights, 'front': front_machine_fg, 'cam': (-.3, -1.5, .22), 'lens': 34, 'feet': .8, 'fstop': 3.2, 'focus': 2.2, 'exp': .3, 'shift': .08, 'tilt': -.2, 'chars': []},
    # the needle still down in the half-sewn blue dress
    't_needle':  {'set': lambda: cely_room(True, 0, False, True, False, False), 'lights': cely_lights, 'front': nothing, 'cam': (-.6, .0, 1.0), 'lens': 70, 'feet': .8, 'fstop': 2.0, 'focus': .72, 'exp': .45, 'shift': 0, 'tilt': .2, 'chars': []},
    # top-down on the drawer sliding open
    't_drawer':  {'set': lambda: cely_room(True, .42, False, True, False, False), 'lights': cely_lights, 'front': nothing, 'cam': (-.35, .15, 1.9), 'lens': 36, 'feet': .8, 'fstop': 4.0, 'focus': 1.4, 'exp': .35, 'shift': 0, 'tilt': 1.4, 'chars': []},
    # flat lay of the twenty sewn envelopes
    't_flat':    {'set': lambda: desk_set(False, 20), 'lights': desk_lights, 'front': nothing, 'cam': (0, 0, 1.12), 'lens': 36, 'feet': .8, 'fstop': 5.6, 'focus': 1.1, 'exp': .35, 'shift': 0, 'tilt': math.pi / 2, 'chars': []},
    # one envelope very close, the next ones soft behind it
    't_name':    {'set': lambda: desk_set(False, 20), 'lights': desk_lights, 'front': nothing, 'cam': (-.3, -.1, .38), 'lens': 70, 'feet': .8, 'fstop': 1.4, 'focus': .46, 'exp': .35, 'shift': 0, 'tilt': .95, 'chars': []},
    't_name2':   {'set': lambda: desk_set(False, 20), 'lights': desk_lights, 'front': nothing, 'cam': (-.15, -.1, .38), 'lens': 70, 'feet': .8, 'fstop': 1.4, 'focus': .46, 'exp': .35, 'shift': 0, 'tilt': .95, 'chars': []},
    't_name3':   {'set': lambda: desk_set(False, 20), 'lights': desk_lights, 'front': nothing, 'cam': (0, -.1, .38), 'lens': 70, 'feet': .8, 'fstop': 1.4, 'focus': .46, 'exp': .35, 'shift': 0, 'tilt': .95, 'chars': []},
    # rack focus pair: the Nanay envelope soft, then sharp
    't_nanay_blur': {'set': lambda: desk_set(False, 20), 'lights': desk_lights, 'front': nothing, 'cam': (.15, -.1, .4), 'lens': 70, 'feet': .8, 'fstop': 1.1, 'focus': .66, 'exp': .35, 'shift': 0, 'tilt': .95, 'chars': []},
    't_nanay':   {'set': lambda: desk_set(False, 20), 'lights': desk_lights, 'front': nothing, 'cam': (.15, -.1, .4), 'lens': 70, 'feet': .8, 'fstop': .9, 'focus': .49, 'exp': .35, 'shift': 0, 'tilt': .95, 'chars': []},
    # a fan of envelopes seen from above, no stamps
    't_fan':     {'set': lambda: desk_set(True, 14), 'lights': desk_lights, 'front': nothing, 'cam': (-.02, -.04, .85), 'lens': 36, 'feet': .8, 'fstop': 5.6, 'focus': .85, 'exp': .35, 'shift': 0, 'tilt': math.pi / 2, 'chars': []},
    # the thread across a single envelope, a bright doorway far behind
    't_thread':  {'set': lambda: (desk_set(False, 6), desk_thread()), 'lights': desk_lights, 'front': nothing, 'cam': (-.3, -.3, .35), 'lens': 85, 'feet': .8, 'fstop': 2.0, 'focus': .45, 'exp': .35, 'shift': 0, 'tilt': .6, 'chars': []},
    # the knock: a wide from the floor, the door far away
    't_door':    {'set': lambda: cely_room(False, 0, True, False, True), 'lights': cely_lights, 'front': nothing, 'cam': (.45, -2.4, .18), 'lens': 28, 'feet': .85, 'fstop': 5.6, 'focus': 3.5, 'exp': .15, 'shift': 0, 'tilt': -.06, 'chars': [], 'spots': {'glass': (1.0, 2.1, 1.3, .5)}},
    # Dino with the envelope, Mang Ramon in the doorway
    't_two':     {'set': lambda: cely_room(True, 0, True, False, True), 'lights': cely_lights, 'front': nothing, 'cam': (0, -4.6, 1.38), 'lens': 54, 'feet': .9, 'fstop': 2.6, 'focus': 4.6, 'exp': .25,
                  'chars': [C('dino', -.55, .1, 1.62), C('ramon', 1.0, 2.0, 1.56)]},
    # the finale wide: a red thread taut between them
    't_wide':    {'set': lambda: (cely_room(True, 0, True, False, True), thread_floor()), 'lights': cely_lights, 'front': nothing, 'cam': (0, -5.2, 1.5), 'lens': 40, 'feet': .85, 'fstop': 4.0, 'focus': 5.0, 'exp': .15,
                  'chars': [C('dino', -.55, .25, 1.62), C('ramon', 1.0, 1.25, 1.56)]},
})
for _k, _v in SHOTS.items():
    if _k.startswith(('t_', 'e_')):
        _v['noceil'] = True

# ---------------------------------------------------------------- rendering
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    MATS.clear()
    global FONT
    FONT = bpy.data.fonts.load('C:/Windows/Fonts/ariblk.ttf')
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.samples = SAMPLES
    sc.cycles.use_adaptive_sampling = True
    sc.cycles.adaptive_threshold = .02
    sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 8
    sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = 1080, 1920, PERCENT
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    sc.view_settings.view_transform = 'AgX'
    sc.view_settings.look = 'AgX - Medium High Contrast'
    return sc

def camera(sc, shot):
    cam = bpy.data.cameras.new('cam')
    cam.lens, cam.sensor_fit, cam.sensor_height = shot['lens'], 'VERTICAL', 36
    cam.dof.use_dof = True
    cam.dof.focus_distance = shot['focus']
    cam.dof.aperture_fstop = shot['fstop']
    o = bpy.data.objects.new('cam', cam)
    o.location = shot['cam']
    o.rotation_euler = (math.pi / 2 - shot.get('tilt', 0.0), 0, 0)
    sc.collection.objects.link(o)
    sc.camera = o
    # shift the lens, not tilt it, so that walls stay upright and the floor under the feet lands where wanted
    def feet_y():
        bpy.context.view_layer.update()
        return 1 - world_to_camera_view(sc, o, Vector((0, 0, 0))).y
    if 'shift' in shot:
        cam.shift_y = shot['shift']
        bpy.context.view_layer.update()
        return o
    a = feet_y()
    cam.shift_y = .1
    b = feet_y()
    cam.shift_y = .1 * (shot['feet'] - a) / (b - a)
    bpy.context.view_layer.update()
    return o

def screen(sc, cam, p):
    v = world_to_camera_view(sc, cam, Vector(p))
    return [v.x * 1080, (1 - v.y) * 1920]

def render(sc, path):
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)

def lens_blur(sc, cam, shot, y):
    """How many pixels something at depth y is smeared by the lens, for people drawn over the plate."""
    f = shot['lens'] / 1000
    s, d = shot['focus'], y - shot['cam'][1]
    coc = f * f / (shot['fstop'] * .5 + 0) * abs(d - s) / (d * (s - f))
    return coc / (.036) * 1920

os.makedirs(OUT, exist_ok=True)
path = os.path.join(OUT, 'layout.json')
layout = json.load(open(path)) if os.path.exists(path) else {}
for name, shot in SHOTS.items():
    if ONLY and name not in ONLY.split(','):
        continue
    sc = reset()
    BUKAS = shot.get('open', False)
    shot['set']()
    shot['lights']()
    if shot['set'] not in (street, condo, porch, ulan, gate, street_new, title_set, cely_room) and not shot.get('noceil') and 'shift' not in shot:
        ceiling(shot)
    sc.view_settings.exposure = shot['exp']
    before = set(sc.collection.objects) | set(bpy.context.collection.objects)
    shot['front']()
    front = [o for o in bpy.context.collection.objects if o not in before]
    cam = camera(sc, shot)
    people, proxies = {}, []
    for c in shot['chars']:
        card = c['h'] * 600 / 535
        floor = -c['lift']
        foot = screen(sc, cam, (c['x'], c['y'], floor))
        top = screen(sc, cam, (c['x'], c['y'], floor + card * 565 / 600))
        h = (foot[1] - top[1]) * 600 / 565
        people[c['who']] = {'left': foot[0] - h / 3, 'top': foot[1] - h * 565 / 600, 'width': h * 2 / 3, 'height': h, 'blur': round(lens_blur(sc, cam, shot, c['y']) * .25, 2)}
        if c['shadow']:
            # stand-ins the camera cannot see: they put real shadows and contact darkening under each person
            z = c['h']
            soft = mat('#000000', 1.0)
            for o in (cyl(c['x'], c['y'] + .03, z * .38, .13, z * .46, soft), ball(c['x'], c['y'] + .03, z * .74, z * .17, soft, (1, .5, 1)),
                      cyl(c['x'] - .1, c['y'], z * .09, .025, z * .18, soft), cyl(c['x'] + .1, c['y'], z * .09, .025, z * .18, soft)):
                o.visible_camera = o.visible_glossy = o.visible_transmission = False
                proxies.append(o)
    # the room behind the people
    sc.render.film_transparent = False
    for o in front:
        if o.type != 'LIGHT':
            o.visible_camera = False
    render(sc, os.path.join(OUT, name + '-bg.png'))
    # what stands in front of them
    solid = [o for o in front if o.type != 'LIGHT']
    if solid:
        for o in bpy.context.collection.objects:
            if o.type != 'LIGHT' and o.type != 'CAMERA':
                o.visible_camera = o in front
        sc.render.film_transparent = True
        render(sc, os.path.join(OUT, name + '-fg.png'))
    spots = {}
    for key, (x, y, z, size) in shot.get('spots', {}).items():
        a, b = screen(sc, cam, (x, y, z)), screen(sc, cam, (x, y, z + size))
        spots[key] = {'x': a[0], 'y': a[1], 'size': a[1] - b[1]}
    layout[name] = {'people': people, 'front': bool(solid), 'spots': spots}
    json.dump(layout, open(path, 'w'), indent=1)
    print('SHOT DONE', name, flush=True)

# a plate of her ulam on its own, to be set down one at a time
if 'ulam' in ONLY.split(','):
    sc = reset()
    sc.render.film_transparent = True
    sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = 700, 700, 100
    sky('#4a3020', .9)
    plate_of_food(0, 0, 0)
    area(-.8, -.8, .9, 16, '#ffc888', .6, (0, 0, 0))
    area(.9, -.2, .5, 6, '#c8d4ff', .6, (0, 0, 0))
    cam = bpy.data.cameras.new('cam')
    cam.lens = 90
    o = bpy.data.objects.new('cam', cam)
    o.location = (0, -.82, .48)
    o.rotation_euler = (Vector((0, 0, .02)) - Vector((0, -.82, .48))).to_track_quat('-Z', 'Y').to_euler()
    sc.collection.objects.link(o)
    sc.camera = o
    sc.view_settings.look = 'AgX - Medium High Contrast'
    render(sc, os.path.join(OUT, 'ulam.png'))
    print('SHOT DONE ulam', flush=True)

# the tin on its own, to be placed in his hands or on the shelf
if not ONLY or 'tin' in ONLY.split(','):
    sc = reset()
    sc.render.film_transparent = True
    sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = 700, 700, 100
    sky('#4a3020', .6)
    tin(0, 0, 0)
    area(-1.2, -1.0, 1.0, 28, '#ffc888', .7, (0, 0, .15))
    area(1.3, -.4, .6, 12, '#c8d4ff', .8, (0, 0, .15))
    cam = bpy.data.cameras.new('cam')
    cam.lens = 90
    o = bpy.data.objects.new('cam', cam)
    o.location = (0, -1.15, .5)
    o.rotation_euler = (Vector((0, 0, .14)) - Vector((0, -1.15, .5))).to_track_quat('-Z', 'Y').to_euler()
    sc.collection.objects.link(o)
    sc.camera = o
    sc.view_settings.look = 'AgX - Medium High Contrast'
    render(sc, os.path.join(OUT, 'tin.png'))
    print('SHOT DONE tin', flush=True)

# Part 5's new props, each rendered on its own to be held or set down
for pname in (['key_l', 'key_r', 'key', 'letter', 'plate'] if 'props' in ONLY.split(',') else []):
    sc = reset()
    sc.render.film_transparent = True
    sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = 700, 700, 100
    sky('#4a3020', .7)
    prop_scene(pname)
    area(-1.2, -1.0, 1.0, 40, '#ffc888', .8, (0, 0, .15))
    area(1.3, -.6, .6, 18, '#c8d4ff', .8, (0, 0, .15))
    dist, lens = PROPSHOTS[pname]
    cam = bpy.data.cameras.new('cam')
    cam.lens = lens
    o = bpy.data.objects.new('cam', cam)
    top = pname == 'plate'
    o.location = (0, -dist, .5 if top else .16)
    tgt = Vector((0, 0, .03 if top else .14))
    o.rotation_euler = (tgt - Vector(o.location)).to_track_quat('-Z', 'Y').to_euler()
    sc.collection.objects.link(o)
    sc.camera = o
    sc.view_settings.look = 'AgX - Medium High Contrast'
    render(sc, os.path.join(OUT, pname + '.png'))
    print('SHOT DONE ' + pname, flush=True)
