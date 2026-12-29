# Ang Presyo ng Isang Boto? Part 1: every picture is a 3D set path-traced in Blender. Illustrations only: no people, no likenesses.
#   blender -b --python sets.py -- <out folder> [--shots envelope,checks] [--percent 100] [--samples 40]
import math, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
# materials, geometry, lights and the flag are the ones already built for the Lata series (only its definitions are run)
src = open(os.path.join(HERE, '..', '..', 'lata', 'blender', 'sets.py'), encoding='utf-8').read()
exec(src.split('\ndef hall():')[0])

WOOD = '#3a1f0e'

def desk_top(color=WOOD):
    box(0, .2, -.05, 4.0, 3.0, .1, wood_x(color, .32), .01)

def envelope_set():
    desk_top()
    z = .012
    body = mat('#c8a06a', .75, grain=.18, scale=30, bump=.15)
    box(0, 0, z, .62, .42, .022, body, .006, -.10)
    flap = mesh('flap', [(-.305, .208, 0), (.305, .208, 0), (0, -.04, .004)], [(0, 2, 1)], mat('#b68c58', .75, grain=.18, scale=30), 0, False)
    flap.location, flap.rotation_euler = (0, 0, z + .014), (0, 0, -.10)
    seal = mat('#9c1f1a', .28)
    cyl(.004, -.045, z + .024, .062, .016, seal)
    cyl(.004, -.045, z + .034, .034, .008, mat('#7d150f', .3))
    philippine_flag(.14, .86, .62, .34)
    box(0, 1.55, .8, 5, .08, 2.2, plaster('#1b1410'))

def envelope_lights():
    sky('#0a0806', .35)
    area(-.35, -.25, 1.35, 30, '#ffd9a0', .35, (0, 0, 0))
    area(1.4, .5, .7, 7, '#7f9cff', .8, (0, 0, 0))
    area(-.9, .9, 1.2, 9, '#ffb060', .5, (.3, .86, .5))

def senate_set():
    box(0, 0, -.06, 30, 30, .1, mat('#56504a', .8, grain=.2, scale=2, bump=.2), 0)
    stone, dark = mat('#d9cfba', .8, grain=.18, scale=3, bump=.3), mat('#16202c', .15, metal=.4)
    for i in range(3):
        box(0, 3.4 + i * .28, .07 + i * .12, 9.6 - i * .5, .34, .12, stone, .01)
    box(0, 5.2, 1.75, 9.0, 1.2, 2.6, dark, .01)
    for i in range(19):
        box(-4.32 + i * .48, 4.5, 1.75, .15, .28, 2.6, stone, .02)
    box(0, 4.75, 3.25, 9.5, 1.7, .42, stone, .03)
    box(0, 4.9, 3.62, 8.2, 1.2, .3, stone, .03)
    text('SENADO NG PILIPINAS', 0, 3.88, 3.25, .26, mat('#3a2a10', .4, metal=.6), 4.6)
    for x in (-1.45, -.95, .95, 1.45):
        philippine_flag(x, 1.9 + abs(x) * .2, 1.55, .42)
    leaf, trunk = mat('#1f5a2c', .7, grain=.4, scale=12), wood('#5a3a1e', .8)
    for x in (-2.3, 2.3):
        cyl(x, 2.4, .7, .07, 1.4, trunk)
        for i in range(9):
            a = i * math.tau / 9
            tube([(x, 2.4, 1.4), (x + math.cos(a) * .35, 2.4 + math.sin(a) * .35, 1.62), (x + math.cos(a) * .72, 2.4 + math.sin(a) * .72, 1.25)], .035, leaf, True, [1.2, .9, .1])

def senate_lights():
    sky('#2a3c6a', .75)
    sun(2.6, '#ffb26a', (.55, .65, -.42), 3)
    for x in (-3.0, -1.0, 1.0, 3.0):
        area(x, 3.3, .45, 14, '#ffd090', .4, (x, 4.6, 2.2))

def chair(x, y, z=0.0, color='#7a1420', rz=0.0):
    red, frame_ = mat(color, .45, grain=.15, scale=40, bump=.1), wood('#2a1408', .35)
    c, s = math.cos(rz), math.sin(rz)
    at = lambda dx, dy: (x + dx * c - dy * s, y + dx * s + dy * c)
    box(*at(0, 0), z + .27, .3, .28, .07, red, .025, rz)
    box(*at(0, .13), z + .56, .3, .07, .52, red, .03, rz)
    box(*at(0, .15), z + .84, .34, .08, .07, frame_, .02, rz)
    for dx in (-.165, .165):
        box(*at(dx, 0), z + .39, .045, .3, .045, frame_, .012, rz)
        box(*at(dx, -.1), z + .2, .04, .04, .36, frame_, .008, rz)
    cyl(*at(0, 0), z + .12, .03, .24, metal('#2a2a2e'))

def chamber_set():
    box(0, 2, -.06, 14, 14, .1, mat('#241a3a', .9, grain=.25, scale=14, bump=.2), 0)
    top, side = wood_x('#4a2510', .25), wood('#3a1c0c', .4)
    # 24 seats in three curved rows, facing the rostrum
    for row, (n, r, z) in enumerate([(6, 1.55, 0.0), (8, 2.2, .14), (10, 2.85, .28)]):
        for i in range(n):
            a = math.radians(-62 + 124 * i / (n - 1))
            x, y = math.sin(a) * r, 3.4 - math.cos(a) * r
            rz = a
            if z:
                box(x, y, z / 2 - .01, .52, .62, z, side, .008, rz)
            chair(x - math.sin(a) * .2, y - math.cos(a) * -.2 - .4, z, rz=rz + math.pi)
            box(x, y, z + .5, .48, .24, .045, top, .012, rz)
            box(x + math.sin(a) * -.02, y + .11, z + .25, .46, .035, .46, side, .008, rz)
            cyl(x - .08, y, z + .57, .006, .1, metal('#c9a24a'))
            ball(x - .08, y, z + .63, .016, mat('#111111', .4))
    box(0, 3.85, .34, 2.3, .6, .68, side, .02)
    box(0, 3.75, .71, 2.45, .72, .08, top, .02)
    chair(0, 4.15, .3, '#5a0f18')
    box(-.45, 3.6, .775, .2, .11, .05, wood('#1c0d05', .3), .01)
    cyl(-.45, 3.6, .84, .04, .14, wood('#6a3a16', .25), rot=(0, math.pi / 2, 0))
    box(0, 4.75, 1.5, 7.0, .12, 3.2, plaster('#3a2630'))
    for i in range(13):
        box(-3.0 + i * .5, 4.66, 1.5, .09, .08, 3.2, wood('#4a2a14', .5), .01)
    disc(0, 4.6, 1.75, .42, metal('#d8b04a', .3), .05)
    disc(0, 4.56, 1.75, .3, mat('#1a3a8a', .5), .02)
    ball(0, 4.53, 1.75, .09, mat('#fcd116', .35, emit=.4), (1, .25, 1))
    for x in (-1.25, 1.25):
        philippine_flag(x, 4.3, 1.9, .5)

def chamber_lights():
    sky('#140f1e', .5)
    area(0, 1.2, 3.4, 95, '#ffd9a8', 2.2, (0, 2.2, 0))
    area(-2.6, 3.0, 2.4, 30, '#8aa6ff', 1.0, (0, 2.8, 0))
    area(0, 3.4, 2.7, 26, '#ffcf8a', .7, (0, 4.6, 1.6))

def folder(x, y, z, color, label, rz, stamp=''):
    m = paint(color, .7)
    c, s = math.cos(rz), math.sin(rz)
    box(x, y, z, .5, .66, .022, m, .006, rz)
    box(x - .12 * c - .345 * s, y - .12 * s + .345 * c, z, .18, .06, .022, m, .006, rz)
    white = mat('#f4efe2', .8)
    box(x, y, z + .013, .4, .2, .004, white, .002, rz)
    t = text(label, x, y, z + .017, .062, mat('#14101c', .6), .36, .001)
    t.rotation_euler = (0, 0, rz)
    if stamp:
        t = text(stamp, x + .16 * s, y - .16 * c, z + .017, .09, mat('#b0201c', .6), .4, .001)
        t.rotation_euler = (0, 0, rz + .12)

def folders_set():
    desk_top('#2c170a')
    folder(-.34, .66, .012, '#7a7266', 'ARTICLE I', .28, 'BINAWI')
    folder(.05, .84, .012, '#736b60', 'ARTICLE III', -.08, 'BINAWI')
    folder(.38, .6, .012, '#7d756a', 'ARTICLE IV', -.3, 'BINAWI')
    folder(0, -.06, .03, '#d9a02a', 'ARTICLE II', -.05)

def folders_lights():
    sky('#0c0a10', .4)
    area(-.3, -.5, 1.5, 30, '#ffdca8', .5, (0, -.05, 0))
    area(.2, 1.3, 1.3, 9, '#8aa6ff', 1.0, (0, .7, 0))

def check(x, y, z, rz):
    c, s = math.cos(rz), math.sin(rz)
    at = lambda dx, dy: (x + dx * c - dy * s, y + dx * s + dy * c)
    box(x, y, z, .78, .34, .006, mat('#dfeee6', .65, grain=.06, scale=60), .002, rz)
    ink, line = mat('#1c3a5a', .6), mat('#6a8aa0', .6)
    for dx, dy, w, h in ((0, .158, .75, .008), (0, -.158, .75, .008), (-.12, .045, .42, .004), (-.06, -.03, .54, .004), (.2, -.11, .24, .004)):
        box(*at(dx, dy), z + .005, w, h, .002, line, 0, rz)
    for label, dx, dy, size, wide in (('TSEKE', -.24, .11, .05, .2), ('ILUSTRASYON', .2, .11, .028, .24), ('P2,500,000', .22, .045, .046, .27), ('DALAWA AT KALAHATING MILYONG PISO', -.06, -.012, .022, .5)):
        t = text(label, *at(dx, dy), z + .006, size, ink, wide, .0005)
        t.rotation_euler = (0, 0, rz)

def checks_set():
    desk_top('#1f2a24')
    check(-.04, .2, .012, .13)
    check(.05, -.2, .022, -.09)
    cyl(.34, -.5, .03, .018, .36, metal('#1a1a20', .2), rot=(0, math.pi / 2, .5))
    cyl(.5, -.41, .03, .02, .05, metal('#d8b04a'), rot=(0, math.pi / 2, .5))

def checks_lights():
    sky('#06100c', .4)
    area(-.6, -.2, 1.1, 24, '#ffe0b0', .35, (0, 0, 0))
    area(1.2, .8, .8, 8, '#70d0c0', .7, (0, 0, 0))

def mic_set():
    box(0, .3, -.05, 4, 3, .1, wood_x('#241610', .35), .01)
    steel, black = metal('#b8bcc4', .25), mat('#101014', .45)
    cyl(0, 0, .02, .17, .04, black)
    cyl(0, 0, .26, .018, .46, steel)
    lathe(0, 0, .48, [(0, 0), (.075, .01), (.085, .08), (.085, .3), (.06, .37), (0, .39)], metal('#2a2c34', .3))
    for i in range(9):
        lathe(0, 0, .6 + i * .024, [(.087, 0), (.092, .005), (.087, .01)], steel)
    lathe(0, 0, .53, [(.09, 0), (.098, .012), (.09, .024)], metal('#d8b04a', .25))
    box(0, 1.1, 1.18, .74, .08, .24, black, .02)
    text('ON AIR', 0, 1.052, 1.18, .12, mat('#ff2a1a', .4, emit=5), .62)
    foam = mat('#1c1a26', .95, grain=.5, scale=30, bump=.8)
    for i in range(-5, 6):
        for j in range(0, 9):
            box(i * .27, 1.42, .12 + j * .27, .25, .1, .25, foam, .05)

def mic_lights():
    sky('#0a0810', .35)
    area(-.9, -.6, 1.3, 22, '#ffd0a0', .4, (0, 0, .6))
    area(1.0, .2, .8, 16, '#6a5aff', .5, (0, 0, .6))
    area(0, .8, 1.2, 4, '#ff4030', .5, (0, 1.4, .6))

def seat_set():
    chamber_set()

def board_set():
    box(0, 0, -.06, 12, 12, .1, mat('#1a1424', .5, grain=.2, scale=8), 0)
    box(0, 2.2, 1.6, 8, .1, 3.6, plaster('#241a30'))
    frame_, face = metal('#8a6a2a', .35), mat('#0b0d14', .25)
    box(0, 2.0, 1.55, 1.62, .1, 1.95, frame_, .03)
    box(0, 1.94, 1.55, 1.5, .04, 1.83, face, .01)
    white, dim = mat('#f4f1e6', .5, emit=.9), mat('#2a3040', .4)
    text('BOTOHAN', 0, 1.91, 2.29, .17, white, 1.2)
    text('GUILTY', -.37, 1.91, 2.03, .1, mat('#ff6a4a', .5, emit=1.2), .6)
    text('NOT GUILTY', .37, 1.91, 2.03, .1, mat('#5ab0ff', .5, emit=1.2), .66)
    box(0, 1.915, 1.4, .012, .01, 1.45, white, 0)
    for x in (-.37, .37):
        for i in range(3):
            for j in range(6):
                disc(x - .17 + i * .17, 1.915, 1.83 - j * .19, .055, dim, .014)
    box(0, 1.7, .2, 1.1, .5, .4, wood('#3a1c0c', .35), .03)
    box(0, 1.66, .42, 1.2, .56, .06, wood_x('#4a2510', .25), .015)

def board_lights():
    sky('#0e0a18', .5)
    area(0, -.3, 2.9, 45, '#ffd9a8', 1.2, (0, 1.9, 1.3))
    area(-2.0, .8, 1.2, 18, '#7f9cff', .8, (0, 2.0, 1.4))

# name: (set, lights, lens mm, camera, look at, focus point, f-stop)
SHOTS = {
    'envelope': (envelope_set, envelope_lights, 52, (0, -1.45, 1.5), (0, .14, .12), (0, 0, .03), 2.2),
    'senate': (senate_set, senate_lights, 30, (0, -3.6, .75), (0, 3.6, 1.75), (0, 4.4, 2.0), 8),
    'chamber': (chamber_set, chamber_lights, 31, (0, -1.7, 2.75), (0, 2.6, .5), (0, 2.0, .6), 7),
    'folders': (folders_set, folders_lights, 40, (0, -1.3, 1.9), (0, .25, 0), (0, 0, .04), 3.5),
    'checks': (checks_set, checks_lights, 46, (0, -1.15, 1.8), (0, -.02, 0), (0, -.1, .02), 3.5),
    'mic': (mic_set, mic_lights, 52, (-.3, -2.3, .95), (0, .3, .72), (0, 0, .65), 2.0),
    'seat': (seat_set, chamber_lights, 70, (1.25, 3.2, 1.95), (-.15, 1.75, .5), (.2, 1.75, .7), 1.6),
    'board': (board_set, board_lights, 46, (0, -2.6, 1.35), (0, 1.9, 1.4), (0, 1.9, 1.5), 4),
}

os.makedirs(OUT, exist_ok=True)
for name, (make, lights, lens, at, look, focus, fstop) in SHOTS.items():
    if ONLY and name not in ONLY.split(','):
        continue
    MATS.clear()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    FONT = bpy.data.fonts.load('C:/Windows/Fonts/ariblk.ttf')
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.samples, sc.cycles.use_adaptive_sampling, sc.cycles.adaptive_threshold, sc.cycles.use_denoising = SAMPLES, True, .02, True
    sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = 1080, 1920, PERCENT
    sc.view_settings.view_transform, sc.view_settings.look = 'AgX', 'AgX - Medium High Contrast'
    make()
    lights()
    cam = bpy.data.cameras.new('cam')
    cam.lens, cam.sensor_fit, cam.sensor_height = lens, 'VERTICAL', 36
    cam.dof.use_dof = True
    cam.dof.focus_distance = (Vector(focus) - Vector(at)).length
    cam.dof.aperture_fstop = fstop
    o = bpy.data.objects.new('cam', cam)
    o.location = at
    o.rotation_euler = (Vector(look) - Vector(at)).to_track_quat('-Z', 'Y').to_euler()
    sc.collection.objects.link(o)
    sc.camera = o
    sc.render.filepath = os.path.join(OUT, name + '.png')
    bpy.ops.render.render(write_still=True)
    print('SHOT DONE', name, flush=True)
