# The impeachment court seen from the front: twenty chairs, four rows of five. Each row is rendered as a chair layer and a desk layer, so
# a senator can sit between them; judges.json says where each desk top is in the picture.
#   blender -b --python judges.py -- <out folder> [--percent 100] [--samples 48]
import json, math, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(HERE, 'sets.py'), encoding='utf-8').read()
exec(src.split('\nos.makedirs')[0])
from bpy_extras.object_utils import world_to_camera_view

AT, LOOK, LENS = (0, -5.2, 3.3), (0, .15, .95), 45
ROWS = [(1.45, .84), (.75, .56), (.05, .28), (-.65, 0.0)]      # back to front: (depth, floor height)
SEATS = [(i - 2) * .47 for i in range(5)]

def room_():
    box(0, 0, -.06, 14, 14, .1, mat('#3a1420', .8, grain=.25, scale=12, bump=.2), 0)
    box(0, 2.6, 1.9, 8, .12, 4.2, plaster('#4a2a30'))
    for i in range(17):
        box(-2.8 + i * .35, 2.5, 1.9, .07, .08, 4.2, wood('#5a3018', .45), .008)
    for y, z in ROWS:
        if z:
            box(0, y + .06, z / 2 - .006, 4.0, .7, z, wood('#2a1408', .5), .006)
    for x in (-1.5, 1.5):
        philippine_flag(x, 2.25, 2.0, .5)

def chairs(y, z):
    for x in SEATS:
        chair(x, y + .14, z + .06, '#7a1420', math.pi)

def desks(y, z):
    for x in SEATS:
        box(x, y - .15, z + .23, .43, .04, .46, wood('#3a1c0c', .35), .008)
        box(x, y - .11, z + .475, .45, .2, .035, wood_x('#5a2e12', .22), .008)
        cyl(x + .14, y - .13, z + .53, .006, .08, metal('#c9a24a'))
        ball(x + .14, y - .13, z + .58, .018, mat('#111111', .4))

def lights():
    sky('#1e1420', .6)
    area(-1.4, -2.6, 3.6, 110, '#fff0da', 2.0, (0, .3, .6))
    area(2.2, -.6, 2.6, 40, '#8aa6ff', 1.0, (0, .5, .6))
    area(0, 1.0, 3.4, 60, '#ffdca8', 2.0, (0, 2.4, 1.5))

def camera(sc):
    cam = bpy.data.cameras.new('cam')
    cam.lens, cam.sensor_fit, cam.sensor_height = LENS, 'VERTICAL', 36
    o = bpy.data.objects.new('cam', cam)
    o.location = AT
    o.rotation_euler = (Vector(LOOK) - Vector(AT)).to_track_quat('-Z', 'Y').to_euler()
    sc.collection.objects.link(o)
    sc.camera = o
    return o

layers = [('judges', room_, False)]
for n, (y, z) in enumerate(ROWS):
    layers += [('judges-%d-chair' % n, lambda y=y, z=z: chairs(y, z), True), ('judges-%d-desk' % n, lambda y=y, z=z: desks(y, z), True)]
os.makedirs(OUT, exist_ok=True)
for name, make, front in layers:
    MATS.clear()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.samples, sc.cycles.use_adaptive_sampling, sc.cycles.adaptive_threshold, sc.cycles.use_denoising = SAMPLES, True, .02, True
    sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = 1080, 1920, PERCENT
    sc.view_settings.view_transform, sc.view_settings.look = 'AgX', 'AgX - Medium High Contrast'
    sc.render.film_transparent = front
    sc.render.image_settings.color_mode = 'RGBA' if front else 'RGB'
    make()
    lights()
    cam = camera(sc)
    sc.render.filepath = os.path.join(OUT, name + '.png')
    bpy.ops.render.render(write_still=True)
    print('SHOT DONE', name, flush=True)

bpy.context.view_layer.update()
def screen(p):
    c = world_to_camera_view(bpy.context.scene, bpy.context.scene.camera, Vector(p))
    return (c.x * 1080, (1 - c.y) * 1920)
seats = []
for y, z in ROWS:
    row = []
    for x in SEATS:
        cx, top = screen((x, y - .11, z + .49))
        row.append([round(cx, 1), round(top, 1), round(screen((x + .235, y, z + .49))[0] - screen((x - .235, y, z + .49))[0], 1)])
    seats.append(row)
json.dump(seats, open(os.path.join(OUT, 'judges.json'), 'w'))
print(seats)
