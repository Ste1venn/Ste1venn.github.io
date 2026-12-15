"""Regenerate with Blender 5.3: blender -b --factory-startup -P docs/blender/build_scene.py
Pass -- --preview for a small Cycles proof, or -- --model-only for just the GLB.
"""
from math import sin, cos, pi, tau, radians
from pathlib import Path
import sys
import bpy
from mathutils import Vector as V

OUT = Path(__file__).resolve().parents[1] / 'assets'
OUT.mkdir(exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
preview = '--preview' in sys.argv


def material(name, rgb, metal, roughness):
    mat = bpy.data.materials.new(name)
    bs = mat.node_tree.nodes.get('Principled BSDF')
    bs.inputs['Base Color'].default_value = (*rgb, 1)
    bs.inputs['Metallic'].default_value = metal
    bs.inputs['Roughness'].default_value = roughness
    return mat


ivory = material('Porcelain', (.68, .79, .89), .32, .29)
chrome = material('Platinum', (.7, .82, .93), .97, .15)
blue = material('Azure', (.008, .32, .71), .64, .2)
orange = material('Tangerine', (1, .27, .044), .27, .22)


def bezier(a, b, c, d, t):
    s = 1-t
    return a*s**3 + b*3*t*s*s + c*3*t*t*s + d*t**3


def path(t):
    # Follow a handwritten j through the descender and back over the stem.
    if t < .35:
        return bezier(V((.71,.03,.93)),V((.47,.23,.03)),
                      V((.02,.39,-1.64)),V((-.97,.18,-1.64)),t/.35)
    if t < .62:
        return bezier(V((-.97,.18,-1.64)),V((-1.87,-.04,-1.64)),
                      V((-1.79,-.32,-.42)),V((-.94,-.42,-.42)),(t-.35)/.27)
    return bezier(V((-.94,-.42,-.42)),V((-.15,-.52,-.42)),
                  V((.67,-.40,-.75)),V((1.76,-.16,.49)),(t-.62)/.38)


def frame(t):
    tangent = (path(t+.0001)-path(t-.0001)).normalized()
    side = tangent.cross(V((0,-1,0))).normalized()
    front = side.cross(tangent)
    twist = radians(48*cos(t*tau-.52)-19)
    return (side*cos(twist)+front*sin(twist), front*cos(twist)-side*sin(twist), tangent)


def sweep(name, width, height, offset, bevel, mat, *, dot=False):
    # Sweep a rounded rectangle with separate fillets on both open ends.
    verts, faces = [], []
    steps = 4 if dot else 180
    corner_steps = 5
    count = (corner_steps+1)*4
    end = .045 if dot else min(bevel*.68, .047)
    slices = [(i/steps,0,0) for i in range(steps+1)]
    for k in range(1,6):
        a = k*pi/10
        shrink = end*(1-cos(a))
        slices.insert(0,(0,-end*sin(a),shrink))
        slices.append((1,end*sin(a),shrink))
    for i, (t, dz, shrink) in enumerate(slices):
        at = 0 if dot else t
        u, v, tangent = frame(at)
        center = path(at) + tangent*dz + offset*v
        if dot:
            center += tangent*(-.98 + t*.55)
        r = bevel-shrink
        for j, (x, y) in enumerate(((1,1),(-1,1),(-1,-1),(1,-1))):
            for k in range(corner_steps+1):
                a = (j+k/corner_steps)*pi/2
                taper = 1 if dot else 1.07 - .39*t**4
                verts.append(center + u*taper*(x*(width/2-bevel)+r*cos(a))
                             + v*(y*(height/2-bevel)+r*sin(a)))
        if i:
            p = (i-1)*count
            q = i*count
            for j in range(count):
                k = (j+1)%count
                faces.append((p+j,q+j,q+k,p+k))
    faces.append(tuple(range(count)))
    faces.append(tuple(range(len(verts)-1,len(verts)-count-1,-1)))
    data = bpy.data.meshes.new(name)
    data.from_pydata(verts, [], faces)
    data.materials.append(mat)
    data.polygons.foreach_set('use_smooth', [True]*len(faces))
    data.update()
    # Bake a restrained contact shadow into the vertex colours on the rear
    # stroke. Cycles calculates its own occlusion in the studio.
    if not preview and not dot:
        ao = data.color_attributes.new(name='Contact',type='FLOAT_COLOR',domain='POINT')
        for i, p in enumerate(verts):
            t = slices[i//count][0]
            if t < .35:
                weight = max(0, 1-abs(p.z+.45)/.85)
                shade = 1 - .78*weight*weight
            else:
                shade = 1
            ao.data[i].color = (shade,shade,shade,1)
        data.color_attributes.active_color = ao
    obj = bpy.data.objects.new(name,data)
    scene.collection.objects.link(obj)


sweep('Face',.635,.18,.128,.072,ivory)
sweep('Seam',.616,.055,-.011,.024,chrome)
sweep('Spine',.65,.16,-.156,.063,blue)
sweep('Accent',.627,.44,.034,.114,orange,dot=True)

if not preview:
    bpy.ops.export_scene.gltf(filepath=str(OUT / 'model.glb'),export_format='GLB',
                              export_texcoords=False,export_animations=False,export_yup=True,
                              export_vertex_color='ACTIVE')
    print('GLB bytes:', (OUT / 'model.glb').stat().st_size)
if '--model-only' in sys.argv:
    sys.exit()

scene.render.engine = 'CYCLES'
scene.cycles.samples = 5 if preview else 40
scene.cycles.max_bounces = 6
scene.cycles.use_denoising = True
scene.cycles.sample_clamp_indirect = 3
scene.render.resolution_x = 1600
scene.render.resolution_y = 800
scene.render.resolution_percentage = 50 if preview else 100
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGB'
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Medium High Contrast'
scene.world = bpy.data.worlds.new('Night')
scene.world.color = (.055,.085,.16)

bpy.ops.object.camera_add(location=(0,-14,0),rotation=(pi/2,0,0))
scene.camera = bpy.context.object
scene.camera.data.type = 'ORTHO'
scene.camera.data.ortho_scale = 10.35


def softbox(name, position, power, color, width, height):
    bpy.ops.object.light_add(type='AREA', location=position)
    lamp = bpy.context.object
    lamp.name = name
    lamp.rotation_euler = (-V(position)).to_track_quat('-Z', 'Y').to_euler()
    lamp.data.shape = 'RECTANGLE'
    lamp.data.size = width
    lamp.data.size_y = height
    lamp.data.energy = power
    lamp.data.color = color


softbox('Key',(-3,-4,5),630,(.84,.93,1),5,3)
softbox('Rim',(-3,2,1.6),790,(.09,.57,1),3,4)
softbox('Amber',(4,1,-.4),410,(1,.57,.29),1.4,5)
softbox('Bounce',(1,-.5,-5),290,(.16,.48,1),4,.9)
softbox('Strip',(5,-3,2),180,(.86,.96,1),.4,5)

# Studio sweep with a pool of blue light behind the object.
bpy.ops.mesh.primitive_plane_add(size=24, location=(0, 4, 0), rotation=(pi/2, 0, 0))
back = bpy.context.object
back.visible_shadow = back.visible_diffuse = back.visible_glossy = False
sky = bpy.data.materials.new('Twilight')
back.data.materials.append(sky)
nt = sky.node_tree
coord = nt.nodes.new('ShaderNodeTexCoord')
dist = nt.nodes.new('ShaderNodeVectorMath')
dist.operation = 'DISTANCE'
dist.inputs[1].default_value = (-.65,.48,0)
nt.links.new(coord.outputs['Object'],dist.inputs[0])
divide = nt.nodes.new('ShaderNodeMath')
divide.operation = 'MULTIPLY'
divide.inputs[1].default_value = .18
nt.links.new(dist.outputs['Value'],divide.inputs[0])
ramp = nt.nodes.new('ShaderNodeValToRGB')
ramp.color_ramp.elements[0].color = (.022,.072,.16,1)
ramp.color_ramp.elements[1].color = (.002,.004,.011,1)
ramp.color_ramp.interpolation = 'EASE'
nt.links.new(divide.outputs[0],ramp.inputs[0])
emit = nt.nodes.new('ShaderNodeEmission')
nt.links.new(ramp.outputs[0],emit.inputs[0])
nt.links.new(emit.outputs[0],nt.nodes.get('Material Output').inputs[0])
scene.render.filepath = '/tmp/javen-proof.png' if preview else str(OUT / 'hero-blender.png')
bpy.ops.render.render(write_still=True)
