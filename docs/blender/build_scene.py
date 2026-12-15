"""Blender 5.3: blender -b --factory-startup -P docs/blender/build_scene.py
Pass -- --preview for a quick Cycles proof or -- --model-only to skip the poster.
The dog faces -Y in Blender (+Z in the GLB). All colours are scene-linear.
"""
from math import sin, cos, pi, tau, sqrt, exp, asin
from pathlib import Path
from shutil import copyfile
import sys
from tempfile import TemporaryDirectory
import bpy
import bmesh
from mathutils import Vector as V, Matrix, Euler
from mathutils import noise as math_noise
import numpy as np

OUT = Path(__file__).resolve().parents[1] / 'assets'
OUT.mkdir(exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
preview = '--preview' in sys.argv


def material(name, color, metal=0, rough=.42):
    mat = bpy.data.materials.new(name)
    bs = mat.node_tree.nodes.get('Principled BSDF')
    bs.inputs['Base Color'].default_value = (*color, 1)
    bs.inputs['Metallic'].default_value = metal
    bs.inputs['Roughness'].default_value = rough
    return mat


honey = material('Ochre',(.589,.322,.153))
cream = material('Cream',(.864,.73,.544))
ink = material('Umber',(.022,.016,.012))
eye = material('Eyes',(.006,.005,.005))
gold = material('Brass',(.612,.412,.218))
steel = material('Pewter',(.205,.196,.18))
edge = material('Edge',(.408,.391,.371))
slate = material('Slate',(.108,.086,.068))
bronze = material('Bronze',(.305,.186,.07))
black = material('Charcoal',(.057,.047,.043))
palette = {m.name:V(m.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value[:3])
           for m in bpy.data.materials if m.node_tree and m.node_tree.nodes.get('Principled BSDF')}
Y, Z = V((0,1,0)), V((0,0,1))
frame = Matrix.Identity(4)


def transform(center, angle=(0,0,0)):
    return Matrix.Translation(center) @ Euler(angle).to_matrix().to_4x4()


def mesh(name, vertices, faces, mat, bevel=0):
    data = bpy.data.meshes.new(name)
    data.from_pydata([frame @ V(p) for p in vertices], [], faces)
    data.materials.append(mat)
    bm = bmesh.new()
    bm.from_mesh(data)
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    bm.to_mesh(data)
    bm.free()
    obj = bpy.data.objects.new(name, data)
    scene.collection.objects.link(obj)
    if bevel:
        bpy.context.view_layer.objects.active = obj
        modifier = obj.modifiers.new('Soft toy edges','BEVEL')
        modifier.width = bevel
        modifier.segments = 4
        modifier.harden_normals = True
        bpy.ops.object.modifier_apply(modifier=modifier.name)
    for face in data.polygons:
        face.use_smooth = not bevel or len(face.vertices) <= 4
    data.update()
    return obj


def loft(name, rows, mat, bevel=0):
    n = len(rows[0])
    vertices = [p for row in rows for p in row]
    faces = [tuple(reversed(range(n))), tuple(range(len(vertices)-n,len(vertices)))]
    for j in range(len(rows)-1):
        for i in range(n):
            p, q = n*j+i, n*j+(i+1)%n
            faces.append((p,q,q+n,p+n))
    return mesh(name, vertices, faces, mat, bevel)


def oval(name, center, size, mat, angle=(0,0,0), n=24, warp=None):
    local = transform(center, angle)
    rows = []
    for j in range(n//2+1):
        lat = (pi-.002)*(j/(n//2)-.5)
        row = []
        for i in range(n):
            t = tau*i/n
            p = V((size[0]*cos(lat)*sin(t),-size[1]*cos(lat)*cos(t),size[2]*sin(lat)))
            row.append(local @ (warp(p) if warp else p))
        rows.append(row)
    return loft(name, rows, mat)


def line(name, points, radius, mat, n=10):
    pts = [V(p) for p in points]
    rows = []
    side = None
    for j, p in enumerate(pts):
        tangent = (pts[min(j+1,len(pts)-1)]-pts[max(j-1,0)]).normalized()
        if side is None:
            side = tangent.orthogonal()
        up = tangent.cross(side).normalized()
        side = up.cross(tangent)
        r = radius(j/(len(pts)-1)) if callable(radius) else radius
        rows.append([p + r*(cos(tau*i/n)*side+sin(tau*i/n)*up) for i in range(n)])
    return loft(name, rows, mat)


def disc(name, center, radius, thickness, mat, bevel=.02, n=64, axis=Y):
    a = axis.orthogonal().normalized()
    b = axis.cross(a)
    rows = [[V(center)+u*axis + radius*(cos(tau*i/n)*a+sin(tau*i/n)*b)
             for i in range(n)] for u in (-thickness/2,thickness/2)]
    return loft(name, rows, mat, bevel)


# The dumpling is a single rounded volume. Flatten the lower contour and
# push out a little muzzle, keeping the pigment continuous across the face.
frame = transform((0,0,0), (0,.018,-.49))
face_space = frame.inverted()


def shape(t,lat):
    s = sin(lat)
    radius = cos(lat)*(1-.14*s)
    x = 1.756*radius*sin(t)
    z = -.315 + 1.305*s
    if z < -1.28:
        z = -1.28 + (z+1.28)*.49
    y = -1.32*radius*cos(t)
    if y < 0:
        y -= .205*exp(-((x+.07)/.53)**2-((z+.44)/.37)**2)
    return V((x,y,z))


def front(x,z):
    lat = asin((z+.315)/1.305)
    angle = asin(x/(1.756*cos(lat)*(1-.14*sin(lat))))
    return shape(angle,lat).y


body = loft('Doudou',[[shape(tau*i/160,(j/104-.5)*(pi-.002)) for i in range(160)]
                      for j in range(105)],honey)

for s in (-1,1):
    x = s*.315-.061
    z = .088-s*.02
    oval('Eye',(x,front(x,z)-.02,z),(.124,.065,.09),eye,
         (-.15,s*.09,s*.18),n=24)
    # Two short, uneven eyebrow strokes.
    brow = []
    for j in range(13):
        t = j/6-1
        a,b = x+.086*t, z+.141+.031*(1-t*t)+s*.016*t
        brow.append((a,front(a,b)-.017,b))
    line('Brow',brow,lambda t:.007+.007*sin(pi*t),ink,8)

oval('Nose',(-.052,front(-.052,-.307)-.015,-.307),(.223,.117,.126),black,
     (.045,.07,0),n=32,warp=lambda p: V((p.x*(1-p.z*1.45),p.y,p.z)))
smile = []
for j in range(45):
    t = j/22-1
    x = .388*t+.068
    z = -.595+.139*t*t+.017*t+.033*t**5
    smile.append((x,front(x,z)-.019,z))
line('Smirk',smile,lambda t:.019+.007*sin(t*pi),ink)
oval('Dimple',smile[-1],(.033,.034,.034),ink,n=12)
cheek = []
for j in range(47):
    a = (100+209*j/46)*pi/180
    x = -.039+.469*cos(a)
    z = -.403+.333*sin(a)
    cheek.append((x,front(x,z)-.012,z))
line('Cheek',cheek,lambda t:.005+.007*sin(pi*t),ink,7)

frame = Matrix.Identity(4)
# Paw tips spread as in the drawing, with a curled tail visible from behind.
tail = []
for i in range(45):
    t = -pi/2+i*1.72*pi/44
    r = .55-i*.0065
    tail.append((r*cos(t),1.23+.005*i,-.37+r*sin(t)))
line('Curl',tail[:34],.2,honey,16)
line('Tip',tail[32:],lambda t:.2-.13*t*t,cream,16)
oval('Tuft',tail[-1],(.074,.078,.078),cream,n=16)

for s in (-1,1):
    oval('Haunch',(s*1.497,.14,-1.158),(.39,.446,.264),cream,(0,s*.42,0),32)
    for j in range(3):
        x = s*(1.587+.153*j)
        z = -1.336+.041*j
        oval('Toe',(x,-.125-j*.045,z),(.059,.132,.152),cream,
             (.32,-s*(.22+.41*j),0),n=18)
    oval('Arm',(s*1.882,.009,-.233),(.507,.236,.17),cream,(0,-s*.044,-s*.26),n=32)
oval('Paw R',(2.216,-.14,-.152),(.183,.254,.216),cream,n=22)

# A flat silver-grey cartoon prop with a dry-brush highlight down one side.
frame = transform((-2.249,-.214,-.187),(.02,-.133,.05))
disc('Grip',(0,0,-.018),.101,.677,black,.02,24,Z)
disc('Cap',(0,0,-.323),.113,.06,black,.015,24,Z)
disc('Collar',(0,0,.279),.14,.062,gold,.009,24,Z)
oval('Paw L',(.03,.069,.005),(.202,.147,.148),cream,n=24)
for j in (-1,0,1):
    oval('Finger',(-.072,-.071,.088*j),(.128,.089,.059),cream,
         (0,.098,0),n=18)
oval('Thumb',(.109,-.1,.052),(.109,.096,.072),cream,(0,-.8,0),n=18)
outline = [(-.38,.326),(.134,.301),(.143,.818),(.122,1.251),(.091,1.57),
           (.023,1.857),(-.043,2.031),(-.086,2.062),(-.138,2.022),(-.209,1.887),
           (-.293,1.65),(-.356,1.33),(-.39,.913)]
loft('Silver', [[(x,y,z) for x,z in outline] for y in (-.042,.042)],steel,.022)
stripe = [(-.352,.344),(-.366,.913),(-.331,1.33),(-.269,1.65),
          (-.187,1.887),(-.121,2.009),(-.082,2.039)]
ribbon = stripe+[(x+w,z) for (x,z),w in zip(stripe[::-1],[.006,.022,.039,.07,.089,.097,.104])]
loft('Highlight',[[(x,y,z) for x,z in ribbon] for y in (-.041,-.046)],edge)

# A little heraldic shield with a hand-drawn ochre border and a bronze boss.
frame = transform((2.491,-.354,-.294),(-.012,-.087,.51))
profile = [(0,1.073),(.216,.911),(.409,.838),(.565,.803),(.588,.624),
           (.586,.17),(.53,-.245),(.428,-.528),(.249,-.808),(0,-1.077)]
profile += [(-x,z) for x,z in profile[1:-1][::-1]]
for name, scale, y, mat in [('Border',1,0,gold),('Inset',.829,-.109,slate)]:
    loft(name,[[(x*scale,d,z*scale) for x,z in profile]
               for d in (y+.097,y-.079)],mat,.025)
for i,(x,z) in enumerate(profile):
    b,c = profile[(i+1)%len(profile)]
    line('Nib',[(x*.829,-.193,z*.829),(b*.829,-.193,c*.829)],.012,ink,6)
for name, half_x, half_z in [('Horizontal',.477,.047),('Vertical',.042,.837)]:
    loft(name,[[(x*half_x,d,z*half_z) for x,z in [(-1,-1),(1,-1),(1,1),(-1,1)]]
               for d in (-.19,-.211)],gold,.006)
disc('Boss',(0,-.233,.033),.235,.085,gold,.025,40)
oval('Cabochon',(0,-.259,.033),(.143,.119,.169),bronze,n=32)


# The washes are vertex colours, so the larger stains turn with the object.
# Fine paper fibres sit on the picture plane, just like a page.
def noise(p):
    return math_noise.noise(p,noise_basis='PERLIN_NEW')


def mix(a,b,t):
    t = max(0,min(t,1))
    return a*(1-t)+b*t


def paint(obj):
    mesh = obj.data
    name = obj.name.split('.')[0]
    colors = mesh.color_attributes.new(name='Pigment',type='FLOAT_COLOR',domain='POINT')
    base = palette[mesh.materials[0].name]
    is_body = name == 'Doudou'
    weight = widths.get(name,.014)
    normals = [v.normal.copy() for v in mesh.vertices]
    for v,n in zip(mesh.vertices,normals):
        p = v.co
        coarse = noise(p*3.7)
        medium = noise(p*13.1)
        grain = noise(p*31.7)
        speckle = coarse*.12+medium*.085+grain*.065
        v.co += n*(coarse*.012+medium*.007+grain*.003)*min(1,weight/.018)
        col = base
        if is_body:
            x,y,z = face_space @ p
            wash = .168*coarse+.103*medium+.087*grain
            cheek = exp(-((x+.085)/.86)**2-((z+.51)/.57)**2) if y < 0 else 0
            bib = -.872-z-.146*sin(4*x)-.123*x
            strength = max(cheek*1.63-.24,bib*1.89+.35)+wash*1.35
            col = mix(base,palette['Cream'],strength)
            if y < 0:
                shadow = exp(-((x+.033)/.55)**2-((z+.399)/.296)**2)
                col = mix(col,V((.362,.26,.175)),shadow*.68+wash*.15)
        elif name in ('Arm','Haunch','Toe'):
            col = mix(col,palette['Ochre'],.26+speckle+.15*n.z)
        density = .945+.062*n.z-.048*n.x+speckle
        colors.data[v.index].color = (*[max(0,c*density) for c in col],1)
    mesh.color_attributes.active_color = colors
    mesh.materials[0] = pigment
    mesh.update()
    # A slightly irregular, reversed shell is the pen contour. It is geometry,
    # not a screen-space effect, and survives export and camera movement.
    if weight:
        start = len(ink_vertices)
        for v in mesh.vertices:
            p = v.co
            k = 1+.24*noise(9*p)+.21*noise(27*p)
            ink_vertices.append(p+v.normal*(weight*k))
        for poly in mesh.polygons:
            ink_faces.append(tuple(start+i for i in reversed(poly.vertices)))


widths = {'Doudou':.023,'Border':.031,'Inset':.023,'Silver':.028,
          'Highlight':0,'Eye':.007,'Brow':0,'Smirk':0,'Dimple':0,'Cheek':0,
          'Nib':0,'Toe':.015,'Finger':.011,'Horizontal':.006,'Vertical':.006,'Cabochon':.012}
pigment = material('Watercolour',(1,1,1))
pigment.use_backface_culling = True
stroke = material('Pen',(.013,.009,.007))
stroke.use_backface_culling = True
ink_vertices, ink_faces = [], []
for obj in list(scene.objects):
    paint(obj)
# The two joined meshes give the real-time view just two draw calls.
bpy.ops.object.select_all(action='SELECT')
bpy.context.view_layer.objects.active = body
bpy.ops.object.join()
data = bpy.data.meshes.new('Dry pen')
data.from_pydata(ink_vertices,[],ink_faces)
data.materials.append(stroke)
outline = bpy.data.objects.new('Outlines',data)
scene.collection.objects.link(outline)

if not preview:
    # A colour wired directly to Surface exports as KHR_materials_unlit.
    for mat in (pigment,stroke):
        nt = mat.node_tree
        rgb = nt.nodes.new('ShaderNodeRGB')
        rgb.outputs[0].default_value = nt.nodes.get('Principled BSDF').inputs['Base Color'].default_value
        nt.links.new(rgb.outputs[0],nt.nodes.get('Material Output').inputs[0])
    bpy.ops.export_scene.gltf(filepath=str(OUT/'model.glb'),export_format='GLB',
                              export_texcoords=False,export_animations=False,export_yup=True,
                              export_vertex_color='ACTIVE',export_normals=False)
    print('GLB bytes:', (OUT/'model.glb').stat().st_size)
if '--model-only' in sys.argv:
    sys.exit()

# Use the same ink and paint in Cycles as on the site. Back-facing ink is
# transparent so only the silhouette of the expanded hull shows through.
def unlit(mat,color=None):
    tree = mat.node_tree
    nodes, link = tree.nodes,tree.links.new
    emit = nodes.new('ShaderNodeEmission')
    if color:
        emit.inputs['Color'].default_value = (*color,1)
    else:
        attr = nodes.new('ShaderNodeVertexColor')
        attr.layer_name = 'Pigment'
        link(attr.outputs['Color'],emit.inputs['Color'])
    mix = nodes.new('ShaderNodeMixShader')
    link(nodes.new('ShaderNodeNewGeometry').outputs['Backfacing'],mix.inputs[0])
    link(emit.outputs[0],mix.inputs[1])
    link(nodes.new('ShaderNodeBsdfTransparent').outputs[0],mix.inputs[2])
    link(mix.outputs[0],nodes.get('Material Output').inputs[0])


unlit(pigment)
unlit(stroke,(.013,.009,.007))
scene.render.engine = 'CYCLES'
scene.cycles.samples = 4 if preview else 16
scene.cycles.max_bounces = 1
scene.cycles.transparent_max_bounces = 24
scene.cycles.use_denoising = False
scene.render.resolution_x = 800 if preview else 1600
scene.render.resolution_y = 400 if preview else 800
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGB'
scene.view_settings.view_transform = 'Standard'
scene.world = bpy.data.worlds.new('Paper')
scene.world.node_tree.nodes.get('Background').inputs['Color'].default_value = (.861,.805,.709,1)
bpy.ops.object.camera_add(location=(.046,-14,.16),rotation=(pi/2,0,0))
scene.camera = bpy.context.object
scene.camera.data.type = 'ORTHO'
scene.camera.data.ortho_scale = 9.22


def paper_tile(size=512):
    # A repeatable, seamless mix of mottling, fine tooth and short fibres.
    rng = np.random.default_rng(29)
    def field(sx,sy):
        source = rng.normal(size=(size,size))
        freq = np.fft.fftfreq(size)*tau
        blur = np.exp(-.5*((freq*sx)[None,:]**2+(freq*sy)[:,None]**2))
        f = np.fft.ifft2(np.fft.fft2(source)*blur).real
        return (f-f.mean())/f.std()
    paper = .15*field(14,13)+.245*field(4,3)+.36*field(1.1,.82)+.35*field(.3,.23)
    for _ in range(1650):
        length = rng.integers(3,17)
        a = rng.uniform(0,tau)
        t = np.arange(length)
        x = (rng.integers(size)+t*cos(a)).astype(int)%size
        y = (rng.integers(size)+t*sin(a)).astype(int)%size
        paper[y,x] += rng.uniform(-1.3,1.2)*np.sin(pi*t/length)
    return np.clip(.5+.212*paper,.02,.98)


def save_image(name, pixels, path):
    height,width = pixels.shape[:2]
    image = bpy.data.images.new(name,width=width,height=height,alpha=True,float_buffer=True)
    image.pixels.foreach_set(np.ascontiguousarray(pixels,dtype=np.float32).ravel())
    image.save_render(str(path),scene=scene)


paper = paper_tile()
if not preview:
    tile = np.ones((512,512,4))
    tile[:,:,:3] = np.where(paper<.04045,paper/12.92,((paper+.055)/1.055)**2.4)[:,:,None]
    scene.render.image_settings.color_mode = 'BW'
    save_image('Grain',tile,OUT/'paper.png')
    scene.render.image_settings.color_mode = 'RGB'

# Render the actual 3D figure, then apply the paper tooth in linear colour.
with TemporaryDirectory() as tmp:
    scene.render.filepath = str(Path(tmp)/'colour.png')
    bpy.ops.render.render(write_still=True)
    result = bpy.data.images.load(scene.render.filepath)
    w,h = result.size
    rgba = np.array(result.pixels[:],dtype=np.float32).reshape(h,w,4)
rgba[:,:,:3] = np.where(rgba[:,:,:3]<.04045,rgba[:,:,:3]/12.92,((rgba[:,:,:3]+.055)/1.055)**2.4)
texture = np.tile(paper,(h//512+1,w//512+1))[:h,:w]
rgba[:,:,:3] *= (1+(texture-.5)*.395)[:,:,None]
save_image('Poster',rgba,'/tmp/dao-proof.png' if preview else OUT/'hero-blender.png')

# GitHub resolves the profile README's relative image at the repository root.
if not preview and (OUT.parents[1]/'README.md').is_file():
    mirror = OUT.parents[1]/'assets'
    mirror.mkdir(exist_ok=True)
    copyfile(OUT/'hero-blender.png',mirror/'hero-blender.png')
