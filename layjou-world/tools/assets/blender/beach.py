import math
import sys
from pathlib import Path
import bpy
from mathutils import Vector
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from common import *

# The exporter may enumerate identical triangles in a different order between
# processes. Canonicalize index triples before the bundled encoder sees them.
from io_scene_gltf2.io.exp import draco
from io_scene_gltf2.io.exp.binary_data import BinaryData

original_encode = draco.__encode_primitive

def encode_sorted(primitive, *args):
    accessor = primitive.indices
    if accessor and accessor.buffer_view:
        scalar = {5121: "u1", 5123: "<u2", 5125: "<u4"}[accessor.component_type]
        triangles = np.frombuffer(accessor.buffer_view.data, dtype=scalar).reshape(-1, 3)
        order = np.lexsort((triangles[:, 2], triangles[:, 1], triangles[:, 0]))
        accessor.buffer_view = BinaryData(triangles[order].tobytes(), accessor.buffer_view.bufferViewTarget)
    return original_encode(primitive, *args)

draco.__encode_primitive = encode_sorted

MODELS=ASSETS/'models'
MODELS.mkdir(parents=True,exist_ok=True)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete()
material=bpy.data.materials.new('beach-atlas')
material.use_nodes=True
shader=material.node_tree.nodes.get('Principled BSDF')
shader.inputs['Roughness'].default_value=.82
image=material.node_tree.nodes.new('ShaderNodeTexImage')
image.image=bpy.data.images.load(str(ASSETS/'textures/beach-atlas.png'))
material.node_tree.links.new(image.outputs['Color'],shader.inputs['Base Color'])
parts=[]
groups=[]
catalog=[]
pi=math.pi

def paint(obj,color):
    obj.data.materials.append(material)
    uv=obj.data.uv_layers.active or obj.data.uv_layers.new()
    i=TILES.index(color)
    for loop in obj.data.loops:
        p=obj.data.vertices[loop.vertex_index].co
        u,v=(.5+.45*math.sin(p.x*3+p.y),.5+.45*math.sin(p.z*3+p.y))
        uv.data[loop.index].uv=((i%8+u)/8,1-(i//8+v)/8)
    parts.append(obj)
    return obj

def box(pos,size,color,bevel=.06,angle=0,segments=2):
    bpy.ops.mesh.primitive_cube_add(size=1,location=pos)
    obj=bpy.context.object
    obj.dimensions=size
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    mod=obj.modifiers.new('Soft edges','BEVEL')
    mod.width=min(bevel,min(size)*.27)
    mod.segments=segments
    bpy.ops.object.modifier_apply(modifier=mod.name)
    obj.rotation_euler.y=angle
    return paint(obj,color)

def oval(pos,size,color,segments=10,rings=6):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segments,ring_count=rings,location=pos)
    obj=bpy.context.object
    obj.scale=size
    for face in obj.data.polygons: face.use_smooth=True
    return paint(obj,color)

def rod(start,end,r1,r2,color,n=8):
    a,b=Vector(start),Vector(end)
    bpy.ops.mesh.primitive_cone_add(vertices=n,radius1=r1,radius2=r2,depth=(b-a).length,location=(a+b)/2)
    obj=bpy.context.object
    obj.rotation_euler=(b-a).to_track_quat('Z','Y').to_euler()
    return paint(obj,color)

def ring(pos,major,minor,color,vertical=False):
    bpy.ops.mesh.primitive_torus_add(location=pos,major_segments=16,minor_segments=6,major_radius=major,minor_radius=minor)
    obj=bpy.context.object
    if vertical: obj.rotation_euler.x=pi/2
    return paint(obj,color)

def palm():
    rod((0,0,0),(.18,0,2.25),.22,.13,'timber')
    for i in range(7):
        a=i*2*pi/7
        tip=(1.03*math.cos(a)+.18,1.03*math.sin(a),1.98)
        leaf=oval(((tip[0]+.18)/2,tip[1]/2,2.22),(.7,.19,.09),'mint' if i%2 else 'sage',8,4)
        leaf.rotation_euler=(0,.2,a)
    for x in [-.06,.21]: oval((x,-.12,2.12),(.13,)*3,'bark',8,4)

def coral():
    for x,z in [(0,.76),(-.32,.53),(.31,.6)]:
        rod((0,0,0),(x,0,z*.64),.1,.08,'coral')
        rod((x,0,z*.64),(x,.02,z),.08,.06,'coral')
        oval((x,.02,z),(.062,)*3,'peach',8,4)
    rod((0,0,.42),(.16,0,.55),.07,.05,'coral')

def shells():
    for i in range(-2,3):
        a=i*.26
        rib=oval((math.sin(a)*.17,math.cos(a)*.18,.08),(.072,.22,.077),'rose' if i%2 else 'peach',8,4)
        rib.rotation_euler.z=-a
    oval((0,0,.06),(.12,.08,.06),'cream',8,4)

def star():
    oval((0,0,.065),(.14,.14,.065),'butter',8,4)
    for i in range(5):
        a=i*2*pi/5
        rod((.07*math.cos(a),.07*math.sin(a),.06),(.33*math.cos(a),.33*math.sin(a),.045),.092,.018,'peach',6)

def grass():
    for i in range(7):
        a=i*2.4
        rod((.12*math.cos(a),.12*math.sin(a),0),(.22*math.cos(a),.22*math.sin(a),.32+.14*(i%3)),.043,.005,'sage' if i%2 else 'mint',5)

def buoy():
    oval((0,0,.28),(.29,.29,.28),'coral')
    ring((0,0,.28),.275,.035,'foam')
    rod((0,0,.49),(0,0,.72),.075,.07,'lagoon')
    oval((0,0,.75),(.10,)*3,'butter',8,4)

def sign():
    rod((0,0,0),(0,0,1.05),.09,.075,'wood')
    box((0,0,.88),(.85,.13,.32),'timber')
    for x in [-.15,0,.15]: oval((x,-.075,.88),(.045,.016,.045),'foam',8,4)

def bucket():
    rod((0,0,0),(0,0,.32),.14,.2,'lagoon',12)
    ring((0,0,.32),.19,.018,'foam')
    ring((0,0,.32),.175,.017,'wood',True)

def stool():
    for x in [-.19,.19]:
        for y in [-.15,.15]: rod((x,y,0),(x*.8,y*.8,.37),.038,.047,'wood')
    box((0,0,.39),(.55,.44,.10),'mint')

def bench():
    for x in [-.55,.55]:
        box((x,0,.22),(.12,.45,.44),'bark')
        box((x,.17,.58),(.08,.09,.55),'wood')
    box((0,0,.46),(1.45,.49,.11),'timber')
    box((0,.18,.77),(1.45,.09,.22),'aqua')

def shade():
    rod((0,0,0),(0,0,1.92),.045,.04,'wood')
    for i in range(8):
        a=i*pi/4
        pts=[(0,0,2.05),(.87*math.cos(a),.87*math.sin(a),1.72),(.87*math.cos(a+pi/4),.87*math.sin(a+pi/4),1.72)]
        mesh=bpy.data.meshes.new('Canopy'); mesh.from_pydata(pts,[],[(0,1,2)])
        obj=bpy.data.objects.new('Panel',mesh); bpy.context.collection.objects.link(obj)
        paint(obj,'peach' if i%2 else 'cream')

def lantern():
    box((0,0,.06),(.30,.30,.12),'pine')
    box((0,0,.28),(.23,.23,.35),'butter')
    rod((0,0,.47),(0,0,.57),.22,.1,'lagoon')
    ring((0,0,.60),.075,.018,'wood',True)

def crate():
    box((0,0,.26),(.64,.53,.52),'timber')
    for x in [-.26,.26]: box((x,-.27,.26),(.08,.04,.5),'drift')
    box((0,-.28,.26),(.55,.04,.07),'drift',angle=-.52)

def rocks():
    for x,y,r in [(0,0,.35),(.34,.06,.18),(-.27,-.06,.13)]:
        oval((x,y,r*.54),(r,r*.75,r*.54),'stone' if r>.2 else 'lavender',8,4)

def life_ring():
    ring((0,0,.075),.245,.075,'coral')
    obj=parts[-1]
    uv=obj.data.uv_layers.active.data
    for face in obj.data.polygons:
        if math.cos(4*math.atan2(face.center.y,face.center.x))>.46:
            i=TILES.index('cream')
            for index in face.loop_indices: uv[index].uv=((i%8+.5)/8,1-(i//8+.5)/8)

def hut():
    box((0,0,.12),(4,4,.24),'drift')
    box((0,.1,1.25),(3.36,3.2,2.08),'cream')
    for x in [-1.6,1.6]:
        box((x,-1.53,1.24),(.15,.16,2.16),'timber')
    box((-.49,-1.53,1.04),(.89,.14,1.65),'lagoon')
    oval((-.21,-1.62,1.05),(.06,.035,.06),'butter',8,4)
    box((.84,-1.54,1.36),(.88,.16,.78),'wood')
    box((.84,-1.64,1.36),(.69,.06,.6),'sky')
    box((.84,-1.685,1.36),(.056,.05,.6),'cream',segments=1)
    box((.84,-1.685,1.36),(.69,.05,.055),'cream',segments=1)
    verts=[(x,y,z) for y in [-1.50,1.7] for x,z in [(-1.68,2.24),(1.68,2.24),(0,3.04)]]
    mesh=bpy.data.meshes.new('Gable'); mesh.from_pydata(verts,[],[(0,1,2),(5,4,3),(0,2,5,3),(1,4,5,2)])
    obj=bpy.data.objects.new('Gable',mesh); bpy.context.collection.objects.link(obj); paint(obj,'cream')
    for i in range(6):
        y=-1.63+i*.65
        for sign in [-1,1]:
            box((sign*.94,y,2.70),(2.14,.66,.16),'coral' if i%2 else 'peach',angle=sign*.41,segments=1)
    box((0,-1.78,.24),(1.3,.44,.18),'wood')

def group(name,pivot=(0,0,0)):
    # Blender join traverses internal object pointers. Preserve authored order for Draco.
    bpy.context.view_layer.update()
    coords=[]; faces=[]; uvs=[]; smooth=[]
    for part in parts:
        base=len(coords)
        mesh=part.data
        coords.extend(part.matrix_world@v.co-Vector(pivot) for v in mesh.vertices)
        for face in mesh.polygons:
            faces.append(tuple(base+i for i in face.vertices))
            smooth.append(face.use_smooth)
            uvs.extend(tuple(mesh.uv_layers.active.data[i].uv) for i in face.loop_indices)
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(coords,[],faces)
    layer=mesh.uv_layers.new()
    for entry,uv in zip(layer.data,uvs): entry.uv=uv
    for face,flag in zip(mesh.polygons,smooth): face.use_smooth=flag
    mesh.materials.append(material)
    active=bpy.data.objects.new(name,mesh)
    bpy.context.collection.objects.link(active)
    active.location=pivot
    for part in parts: bpy.data.objects.remove(part,do_unlink=True)
    groups.append(active); parts.clear()
    return active

def keeper(key='melo', coat='wood', suit='lagoon', species='otter'):
    oval((0,0,.63),(.30,.22,.34),suit,16,10)
    oval((0,-.19,.65),(.20,.057,.21),'cream')
    for s in [-1,1]:
        oval((s*.115,0,.32),(.125,.14,.12),suit)
        oval((s*.035,-.25,.735),(.045,.024,.044),'candy')
    rod((0,-.253,.663),(0,-.253,.736),.008,.065,'candy')
    oval((0,.17,.43),(.12,.29,.12),coat)
    torso=group(key+'-body',(0,0,.38))
    oval((0,0,1.17),(.43,.33,.40),coat,20,12)
    for x in ([-.34,.34] if species in ('otter','base') else []):
        oval((x,0,1.43),(.12,.082,.14),coat)
        oval((x,-.057,1.44),(.074,.042,.087),'peach')
    oval((0,-.25,1.18),(.355,.135,.247),'ink',16,8)
    for s in [-1,1]:
        oval((s*.134,-.37,1.22),(.059,.026,.076),'aqua')
        oval((s*.134,-.390,1.217),(.034,.012,.049),'ocean')
        oval((s*.139,-.400,1.245),(.018,.009,.023),'porcelain',8,4)
        if species not in ('owl','puffin'): oval((s*.059,-.376,1.105),(.081,.036,.059),'cream')
    if species not in ('owl','puffin'): oval((0,-.411,1.135),(.048,.023,.034),'bark')
    rod((0,0,1.52),(0,0,1.63),.028,.024,suit)
    oval((0,0,1.66),(.065,)*3,'candy')
    if species=='hare':
        for side in (-1,1): oval((side*.19,.01,1.58),(.088,.08,.23),'cream')
    elif species=='owl':
        rod((0,-.38,1.15),(0,-.45,1.08),.067,.01,'butter')
    elif species=='fox':
        for side in (-1,1): rod((side*.28,0,1.42),(side*.34,0,1.69),.14,.014,coat,4)
    elif species=='puffin':
        for side in (-1,1):
            oval((side*.14,-.348,1.188),(.098,.032,.113),'foam')
            oval((side*.14,-.381,1.205),(.050,.021,.063),'ocean')
            oval((side*.145,-.399,1.222),(.016,.01,.018),'porcelain',8,4)
        oval((0,-.39,1.13),(.085,.146,.069),'peach')
        oval((0,-.477,1.14),(.058,.071,.047),'coral')
    if species!='otter':
        ring((0,0,.91),.225,.038,suit)
        if species=='owl': ring((.136,-.39,1.21),.091,.011,'butter',True)
    head=group(key+'-head',(0,0,.89))
    limbs=[]
    for s,side in [(-1,'left'),(1,'right')]:
        oval((s*.302,0,.68),(.11,.12,.19),coat)
        limbs.append(group(key+'-arm-'+side,(s*.28,0,.82)))
        oval((s*.155,-.045,.16),(.13,.185,.16),coat)
        limbs.append(group(key+'-leg-'+side,(s*.15,0,.30)))
    for obj in [head,*limbs]:
        pos=obj.location.copy()
        obj.parent=torso
        obj.location=pos-torso.location
    for clip,amp in [('idle',.06),('walk',.45),('run',.78),('jump',.65),('glide',1.18),('swim',.70),('fish',.5),('cook',.35)]:
        for i,obj in enumerate([head,*limbs]):
            axis=1 if clip=='glide' else 0
            strength=amp*(.2 if i==0 else 1)
            for frame,phase in [(1,0),(9,1),(17,0),(25,-1),(33,0)]:
                value=phase*strength*(1 if i in (0,1,4) else -1)
                if clip=='glide' and i in (1,3): value=(1 if i==1 else -1)*(1.1+.09*phase)
                if clip=='jump': value=abs(phase)*strength
                if clip=='fish' and i==1: value=-.72+phase*.18
                if clip=='cook' and i in (1,3): value-=.62
                if clip=='swim': value+=.32
                obj.rotation_euler[axis]=value
                obj.keyframe_insert(data_path='rotation_euler',frame=frame)
            action=obj.animation_data.action
            track=obj.animation_data.nla_tracks.new(); track.name=clip
            track.strips.new(clip,1,action)
            obj.animation_data.action=None
            obj.rotation_euler=(0,0,0)

props={'palm':palm,'coral':coral,'shell':shells,'starfish':star,'dune-grass':grass,'buoy':buoy,'trail-sign':sign,'bucket':bucket,'stool':stool,'bench':bench,'parasol':shade,'lantern':lantern,'crate':crate,'pebbles':rocks,'life-ring':life_ring}
def export_asset(key,make,category,biome='beach',kind='prop',**metadata):
    make()
    if parts:
        obj=group(key+'-mesh')
        verts=obj.data.vertices
        bounds=[(min(v.co[i] for v in verts),max(v.co[i] for v in verts)) for i in range(3)]
        offset=Vector(((bounds[0][0]+bounds[0][1])/2,(bounds[1][0]+bounds[1][1])/2,bounds[2][0]))
        for vertex in verts: vertex.co-=offset
        if kind=='clothes':
            colors=obj.data.color_attributes.new(name='Dye',type='BYTE_COLOR',domain='POINT')
            for entry in colors.data: entry.color=(1,1,1,1)
        if category=='fauna':
            for frame,phase in ((1,0),(9,1),(17,0),(25,-1),(33,0)):
                obj.rotation_euler.z=.12*phase
                obj.location.z=.025*abs(phase)
                obj.keyframe_insert(data_path='rotation_euler',frame=frame)
                obj.keyframe_insert(data_path='location',frame=frame)
            action=obj.animation_data.action
            track=obj.animation_data.nla_tracks.new()
            track.name='swim' if kind=='fish' else 'idle'
            track.strips.new(track.name,1,action)
            obj.animation_data.action=None
    root=bpy.data.objects.new(key+'-root',None); bpy.context.collection.objects.link(root)
    for obj in groups:
        if not obj.parent: obj.parent=root
    bpy.ops.object.select_all(action='DESELECT')
    for obj in [root,*groups]: obj.select_set(True)
    bpy.ops.export_scene.gltf(filepath=str(MODELS/(key+'.glb')),use_selection=True,export_yup=True,export_draco_mesh_compression_enable=True,export_draco_mesh_compression_level=6,export_draco_position_quantization=14,export_animation_mode='NLA_TRACKS',export_animations=category in ('character','fauna'),export_vertex_color='ACTIVE',export_force_sampling=True)
    for obj in [*groups,root]: bpy.data.objects.remove(obj,do_unlink=True)
    groups.clear()
    catalog.append(dict(id=key,category=category,biome=biome,kind=kind,**metadata))

for key,make in {**props,'shell-cabin':hut,'melo':keeper}.items():
    export_asset(key,make,'character' if key=='melo' else 'building' if key=='shell-cabin' else 'prop')
save_json(ROOT/'design/beach-models.json',catalog[:])
sys.path.insert(0,str(Path(__file__).resolve().parent))
import world
world.generate(sys.modules[__name__])
save_json(ROOT/'design/world-models.json',catalog)
