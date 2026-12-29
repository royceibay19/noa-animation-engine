# Each person's own place: <name>.png is the room behind them, <name>-fg.png (transparent) is the furniture in front of them.
# One camera for every place, so feet, furniture tops and headlines line up the same way in each.
#   blender -b --python places.py -- <out folder> [--shots court,house] [--percent 100] [--samples 48]
import math, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(HERE, 'sets.py'), encoding='utf-8').read()
exec(src.split('\nos.makedirs')[0])

def mike(x, y, z, h=.2):
    black = mat('#101014', .4)
    cyl(x, y, z + .01, .045, .02, black)
    tube([(x, y, z), (x, y, z + h * .7), (x - .05, y - .02, z + h)], .008, metal('#8a8c94', .3))
    ball(x - .055, y - .022, z + h + .015, .028, black, (1, 1, 1.3))

def room(wall, floor, panel=None):
    box(0, 1.5, -.06, 14, 14, .1, mat(floor, .7, grain=.25, scale=10, bump=.2), 0)
    box(0, 2.3, 1.5, 8, .12, 3.2, plaster(wall))
    if panel:
        for i in range(17):
            box(-2.8 + i * .35, 2.2, 1.5, .07, .08, 3.2, wood(panel, .45), .008)

def rows(color, y0=1.1):
    """Seats and desks of a session hall behind the speaker."""
    for row in range(2):
        z, y = row * .16, y0 + row * .5
        for i in range(-4, 5):
            x = i * .42
            chair(x, y + .12, z, color, math.pi)
            box(x, y - .06, z + .3, .38, .16, .03, wood_x('#4a2510', .25), .008)
            box(x, y - .13, z + .16, .38, .02, .3, wood('#3a1c0c', .4), .005)
        if z:
            box(0, y, z / 2, 4.2, .5, z, wood('#2a1408', .5), .005)

def seal(z, y=2.1, r=.24):
    disc(0, y, z, r, metal('#d8b04a', .3), .05)
    disc(0, y - .04, z, r * .72, mat('#1a3a8a', .5), .02)
    ball(0, y - .07, z, r * .22, mat('#fcd116', .35, emit=.5), (1, .25, 1))

def flags(x=.95, y=1.75):
    for side in (-x, x):
        philippine_flag(side, y, 1.45, .46)

def podium(x=0.0, w=.78, color='#4a2510', plate=''):
    top, side = wood_x(color, .22), wood('#3a1c0c', .35)
    box(x, -.28, .15, w * .88, .26, .3, side, .015)
    box(x, -.3, .325, w, .36, .05, top, .012)
    box(x, -.415, .16, w * .7, .012, .19, wood_x('#5a2e12', .25), .006)
    if plate:
        text(plate, x, -.428, .16, .055, mat('#f2d27a', .3, metal=.7), w * .6)

def court_bg():
    room('#4a2c30', '#3a1420', '#5a3018')
    box(0, 1.75, .33, 2.6, .4, .66, wood('#3a1c0c', .35), .02)
    box(0, 1.72, .69, 2.75, .52, .06, wood_x('#4a2510', .22), .015)
    seal(1.2)
    flags()
    text('IMPEACHMENT COURT', 0, 1.52, .5, .12, mat('#f2d27a', .3, metal=.7), 1.9)

def court_fg():
    podium(0, .8)
    mike(.33, -.34, .35, .17)

def bench_bg():
    room('#3a2630', '#241a3a', '#4a2a14')
    seal(1.2)
    flags(1.15)
    text('SENATOR-JUDGES', 0, 2.15, 1.55, .13, mat('#f2d27a', .3, metal=.7), 1.8)

def bench_fg():
    podium(0, 2.3)
    for x in (-.55, 0, .55):
        mike(x + .2, -.34, .35, .14)

def house_bg():
    room('#2a3458', '#1a2440', '#6a4a24')
    rows('#1f3f8a')
    seal(1.2)
    flags(1.05)
    text('KAPULUNGAN NG MGA KINATAWAN', 0, 2.1, 1.55, .1, mat('#f4f1e6', .4, emit=.6), 2.0)

def house_fg():
    podium(0, .8, '#6a3a16')
    mike(.33, -.34, .35, .18)

def studio_bg():
    room('#1c1a30', '#141020')
    foam = mat('#2a2640', .95, grain=.5, scale=30, bump=.8)
    for i in range(-7, 8):
        for j in range(0, 9):
            box(i * .25, 2.2, .14 + j * .25, .23, .1, .23, foam, .045)
    box(0, 2.05, 1.2, .66, .08, .24, mat('#101014', .45), .02)
    text('ON AIR', 0, 2.0, 1.2, .12, mat('#ff2a1a', .4, emit=5), .56)
    for x in (-.85, .85):
        box(x, 1.9, .9, .06, .06, .7, mat('#40e0ff', .4, emit=2.5), .02)

def studio_fg():
    podium(0, 1.7, '#241610')
    steel = metal('#b8bcc4', .25)
    cyl(.42, -.34, .38, .05, .03, mat('#101014', .45))
    cyl(.42, -.34, .47, .01, .18, steel)
    lathe(.42, -.34, .55, [(0, 0), (.04, .008), (.046, .05), (.046, .15), (.03, .18), (0, .19)], metal('#2a2c34', .3))
    for i in range(5):
        lathe(.42, -.34, .6 + i * .022, [(.047, 0), (.051, .004), (.047, .008)], steel)

def senado_bg():
    room('#4a1c24', '#2a0e14', '#4a2a14')
    rows('#7a1420')
    seal(1.2)
    flags(1.05)
    text('SENADO NG PILIPINAS', 0, 2.1, 1.55, .13, mat('#f2d27a', .3, metal=.7), 1.9)

def senado_fg():
    podium(0, .86)
    mike(.34, -.34, .35, .18)

def lights(tint, back):
    def make():
        sky(tint, .65)
        area(-1.0, -2.0, 2.4, 70, '#fff0da', 1.6, (0, 0, .5))
        area(1.6, -.8, 1.4, 22, back, .8, (0, .2, .5))
        area(0, .8, 2.6, 60, '#ffdca8', 1.6, (0, 2.0, .8))
    return make

PLACES = {
    'court': (court_bg, court_fg, lights('#2a1a20', '#8aa6ff')),
    'bench': (bench_bg, bench_fg, lights('#1e1830', '#8aa6ff')),
    'house': (house_bg, house_fg, lights('#1a2244', '#ffcf8a')),
    'studio': (studio_bg, studio_fg, lights('#141030', '#6a5aff')),
    'senado': (senado_bg, senado_fg, lights('#2a1016', '#ffcf8a')),
}

os.makedirs(OUT, exist_ok=True)
for name, (bg, fg, light) in PLACES.items():
    if ONLY and name not in ONLY.split(','):
        continue
    for front in (False, True):
        MATS.clear()
        bpy.ops.wm.read_factory_settings(use_empty=True)
        FONT = bpy.data.fonts.load('C:/Windows/Fonts/ariblk.ttf')
        sc = bpy.context.scene
        sc.render.engine = 'CYCLES'
        sc.cycles.samples, sc.cycles.use_adaptive_sampling, sc.cycles.adaptive_threshold, sc.cycles.use_denoising = SAMPLES, True, .02, True
        sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = 1080, 1920, PERCENT
        sc.view_settings.view_transform, sc.view_settings.look = 'AgX', 'AgX - Medium High Contrast'
        sc.render.film_transparent = front
        sc.render.image_settings.color_mode = 'RGBA' if front else 'RGB'
        (fg if front else bg)()
        light()
        cam = bpy.data.cameras.new('cam')
        cam.lens, cam.sensor_fit, cam.sensor_height = 50, 'VERTICAL', 36
        cam.dof.use_dof = not front
        cam.dof.focus_distance, cam.dof.aperture_fstop = 4.0, 2.2
        o = bpy.data.objects.new('cam', cam)
        o.location = (0, -4, 1.2)
        o.rotation_euler = (Vector((0, 0, .55)) - Vector((0, -4, 1.2))).to_track_quat('-Z', 'Y').to_euler()
        sc.collection.objects.link(o)
        sc.camera = o
        sc.render.filepath = os.path.join(OUT, name + ('-fg' if front else '') + '.png')
        bpy.ops.render.render(write_still=True)
        print('SHOT DONE', name, 'fg' if front else 'bg', flush=True)
