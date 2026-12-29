# Ytorna till byggnaderna: varje ruta byggs av riktiga block i Blender och renderas rakt uppifrån, så att de går att upprepa.
# Kör: python tools/textures.py <utmapp>
import bpy, math, random, sys, os, numpy as np
from PIL import Image
OUT = sys.argv[-1]; os.makedirs(OUT, exist_ok=True); N, U = 512, 4.0; rnd = random.Random(4)
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = 40; s.cycles.use_denoising = False
    s.render.resolution_x = s.render.resolution_y = N; s.view_settings.view_transform = 'Standard'; s.render.image_settings.file_format = 'PNG'
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.82, .88, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .75
    c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = U; o = bpy.data.objects.new('c', c); o.location = (0, 0, 10); s.collection.objects.link(o); s.camera = o
    l = bpy.data.lights.new('l', 'SUN'); l.energy = 2.6; l.angle = .25; l.color = (1, .94, .84); o = bpy.data.objects.new('l', l); o.rotation_euler = (-.75, -.45, 0); s.collection.objects.link(o)
def mat(grain=(3, 3, 3), amount=.35, bump=.25, name='m'):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; n, L = t.nodes, t.links; b = n['Principled BSDF']; b.inputs['Roughness'].default_value = .9; b.inputs['Specular IOR Level'].default_value = .1
    a = n.new('ShaderNodeVertexColor'); a.layer_name = 'c'; co = n.new('ShaderNodeTexCoord'); mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = grain; L.new(co.outputs['Object'], mp.inputs[0])
    z = n.new('ShaderNodeTexNoise'); z.inputs['Scale'].default_value = 1; z.inputs['Detail'].default_value = 6; z.inputs['Roughness'].default_value = .62; L.new(mp.outputs[0], z.inputs[0])
    r = n.new('ShaderNodeMapRange'); r.inputs[1].default_value = .3; r.inputs[2].default_value = .7; r.inputs[3].default_value = 1 - amount; r.inputs[4].default_value = 1 + amount * .5; L.new(z.outputs[0], r.inputs[0])
    x = n.new('ShaderNodeVectorMath'); x.operation = 'MULTIPLY'; L.new(a.outputs[0], x.inputs[0]); L.new(r.outputs[0], x.inputs[1]); L.new(x.outputs[0], b.inputs['Base Color'])
    p = n.new('ShaderNodeBump'); p.inputs['Strength'].default_value = bump; p.inputs['Distance'].default_value = .08; L.new(z.outputs[0], p.inputs['Height']); L.new(p.outputs[0], b.inputs['Normal']); return m
V, F, C = [], [], []
def slab(x, y, z, sx, sy, sz, col, rx=0, rz=0, jit=0, slope=0):
    i = len(V); ca, sa, cb, sb = math.cos(rz), math.sin(rz), math.cos(rx), math.sin(rx)
    for a in (-1, 1):
        for b in (-1, 1):
            for c in (-1, 1):
                px, py, pz = a * sx / 2 + rnd.uniform(-jit, jit), b * sy / 2 + rnd.uniform(-jit, jit), c * sz / 2; py, pz = py * cb - pz * sb, py * sb + pz * cb; px, py = px * ca - py * sa, px * sa + py * ca; V.append((x + px, y + py, z + pz)); C.append(col)
    F.extend([[i + k for k in f] for f in ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3))])
def bake(name, m, bevel=0, back=(.1, .1, .1)):
    me = bpy.data.meshes.new(name); me.from_pydata(V, [], F); me.validate(); at = me.color_attributes.new('c', 'FLOAT_COLOR', 'POINT')
    for i, c in enumerate(C): at.data[i].color = (*c, 1)
    me.materials.append(m)
    for i in (-1, 0, 1):
        for j in (-1, 0, 1):
            o = bpy.data.objects.new(name, me); o.location = (i * U, j * U, 0); bpy.context.scene.collection.objects.link(o)
            if bevel: b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 3; b.limit_method = 'ANGLE'
    p = bpy.data.meshes.new('p'); p.from_pydata([(-9, -9, 0), (9, -9, 0), (9, 9, 0), (-9, 9, 0)], [], [(0, 1, 2, 3)]); k = bpy.data.materials.new('k'); k.use_nodes = True; k.node_tree.nodes['Principled BSDF'].inputs[0].default_value = (*back, 1); p.materials.append(k); bpy.context.scene.collection.objects.link(bpy.data.objects.new('p', p))
    bpy.context.scene.render.filepath = f'{OUT}/{name}.png'; bpy.ops.render.render(write_still=True); V.clear(); F.clear(); C.clear()
def grey(a, b, warm=0): g = rnd.uniform(a, b); h = rnd.uniform(-.03, .05) + warm; return (g * (1 + h), g, g * (1 - h))
# murade block
reset(); rows = 8; h = U / rows
for r in range(rows):
    ws = [];
    while sum(ws) < U - .5: ws.append(rnd.uniform(.5, 1.05))
    k = U / sum(ws); x = -U / 2 + (r % 2) * .4 + rnd.uniform(0, .2)
    for w in ws: w *= k; slab(x + w / 2, -U / 2 + (r + .5) * h, .1, w - .035, h - .035, .3 + rnd.uniform(0, .09), grey(.36, .62), rnd.uniform(-.03, .03), rnd.uniform(-.015, .015), .018); x += w
bake('stone', mat((2.2, 2.2, 2.2), .32, .5), .05, (.13, .125, .12))
# takpannor: varje rad ligger ovanpå den nedanför
reset(); rows, cols = 7, 8; h = U / rows; w = U / cols
for r in range(rows):
    for c in range(cols): slab(-U / 2 + (c + .5 * (r % 2) + .25) * w, -U / 2 + (r + .5) * h + rnd.uniform(-.045, .02), .16, w - .025, h * 1.35, .1, grey(.42, .74), -.16, rnd.uniform(-.035, .035), .012)
bake('tiles', mat((3, 1.6, 3), .3, .35), .03, (.08, .08, .08))
# plank med ådring på längden
reset(); n = 8; w = U / n
for c in range(n):
    y = rnd.uniform(-2, 0)
    for q in range(2): L = U / 2; t = grey(.36, .6, .07); slab(-U / 2 + (c + .5) * w, y + L * q - .0, .1, w - .03, L - .025, .16 + rnd.uniform(0, .05), t, 0, rnd.uniform(-.006, .006), .008); [slab(-U / 2 + (c + .5) * w, y + L * q + s * (L / 2 - .12), .2, .055, .055, .08, (.09, .09, .1)) for s in (-1, 1)]
bake('planks', mat((9, .8, 9), .5, .6), .02, (.05, .045, .04))
# halm i lager
reset(); rows = 5; h = U / rows
for r in range(rows - 1, -1, -1):
    for i in range(520): L = h * rnd.uniform(1.15, 1.75); g = rnd.uniform(.32, .8); slab(rnd.uniform(-U / 2, U / 2), -U / 2 + (r + .55) * h + rnd.uniform(-.1, .12), .12 + rnd.uniform(0, .16), rnd.uniform(.022, .05), L, .03, (g, g * .97, g * .9), .2, rnd.uniform(-.13, .13))
bake('thatch', mat((8, 2, 8), .25, .2), 0, (.12, .11, .09))
# slät yta med fläckar och sprickor: putsad vägg och huggna stenblock
def per(b, s): f = np.fft.fftfreq(N) * N; r = np.hypot(*np.meshgrid(f, f)); a = np.fft.ifft2(np.fft.fft2(np.random.default_rng(s).normal(size=(N, N))) * np.where(r > 0, 1 / np.maximum(r, 1) ** b, 0)).real; return (a - a.mean()) / a.std()
a, b, c = per(1.7, 1), per(1.1, 2), per(1.8, 3); g = .62 + a * .055 + b * .022; crack = np.exp(-(np.abs(c) / .022) ** 1) * (per(2, 5) > .5); g = g * (1 - .45 * crack); dx = (np.roll(b, 1, 0) - np.roll(b, -1, 0)) * .035; g = np.clip(g + dx, .05, 1)
Image.fromarray((np.stack([g, g * .99, g * .97], -1) * 255).astype('uint8')).save(f'{OUT}/plain.png')
# en remsa med alla lager, samma ljushet i varje
ims = []
for n in ('plain', 'stone', 'tiles', 'thatch', 'planks'):
    a = np.asarray(Image.open(f'{OUT}/{n}.png').convert('RGB')).astype(float) / 255; l = (a ** 2.2); l = l * (.42 / l.mean()); ims.append((np.clip(l, 0, 1) ** (1 / 2.2) * 255).astype('uint8'))
Image.fromarray(np.concatenate(ims)).save('docs/models/surfaces.webp', quality=82, method=6); print('klart', os.path.getsize('docs/models/surfaces.webp'))
