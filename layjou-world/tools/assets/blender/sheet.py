import math
import sys
from pathlib import Path
import bpy
from mathutils import Vector
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from common import *

bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete()
scene=bpy.context.scene
scene.render.engine='CYCLES'
scene.cycles.samples=16
scene.cycles.use_denoising=False
scene.cycles.seed=SEED
scene.render.resolution_x=1500
scene.render.resolution_y=1380
scene.render.resolution_percentage=100
scene.view_settings.view_transform='Standard'
scene.world.use_nodes=True
scene.world.node_tree.nodes.get('Background').inputs[0].default_value=(.82,.82,.82,1)
scene.world.node_tree.nodes.get('Background').inputs[1].default_value=.65
eye=Vector((.35,-1,.42)).normalized()
rot=(-eye).to_track_quat('-Z','Y')
right=rot@Vector((1,0,0)); up=rot@Vector((0,1,0))
def point(x,y,d=0): return right*x+up*y+eye*d
bpy.ops.object.camera_add(location=eye*25)
cam=bpy.context.object; cam.rotation_euler=rot.to_euler(); cam.data.type='ORTHO'; cam.data.ortho_scale=15
scene.camera=cam

def flat(key):
    name='paper-'+key
    if name in bpy.data.materials: return bpy.data.materials[name]
    mat=bpy.data.materials.new(name); mat.use_nodes=True
    nodes=mat.node_tree.nodes; emission=nodes.new('ShaderNodeEmission')
    emission.inputs[0].default_value=tuple(((v/255+.055)/1.055)**2.4 if v>10 else v/3294.6 for v in RGB[key])+(1,)
    mat.node_tree.links.new(emission.outputs[0],nodes.get('Material Output').inputs[0])
    return mat

def card(x,y,w,h,key,d=-4,r=.14):
    pts=[]
    for cx,cy,a in [(w/2-r,h/2-r,0),(-w/2+r,h/2-r,90),(-w/2+r,-h/2+r,180),(w/2-r,-h/2+r,270)]:
        for i in range(7):
            t=math.radians(a+i*15); pts.append(point(x+cx+r*math.cos(t),y+cy+r*math.sin(t),d))
    mesh=bpy.data.meshes.new('Paper'); mesh.from_pydata(pts,[],[list(range(len(pts)))])
    obj=bpy.data.objects.new('Card',mesh); scene.collection.objects.link(obj); mesh.materials.append(flat(key))

def label(x,y,string,size,color='ink',align='LEFT'):
    bpy.ops.object.text_add(location=point(x,y,2.9))
    obj=bpy.context.object; obj.rotation_euler=rot.to_euler()
    obj.data.body=string; obj.data.size=size; obj.data.align_x=align; obj.data.materials.append(flat(color))

def show(key,x,y,w,h):
    before=set(scene.objects)
    bpy.ops.import_scene.gltf(filepath=str(ASSETS/'models'/(key+'.glb')))
    objs=set(scene.objects)-before
    for obj in objs:
        if obj.animation_data: obj.animation_data_clear()
    bpy.context.view_layer.update()
    coords=[obj.matrix_world@v.co for obj in objs if obj.type=='MESH' for v in obj.data.vertices]
    xs=[v.dot(right) for v in coords]; ys=[v.dot(up) for v in coords]
    scale=min(w/(max(xs)-min(xs)),h/(max(ys)-min(ys)))
    pivot=point(x-(max(xs)+min(xs))*scale/2,y-(max(ys)+min(ys))*scale/2)
    for obj in objs:
        if obj.parent is None: obj.location=obj.location*scale+pivot; obj.scale*=scale

card(0,0,16,15,'porcelain',-5)
label(-7.12,6.12,'Layjou World',.72)
label(7.10,6.21,'ATELIER  /  COLLECTION 01',.20,'pine','RIGHT')
label(-7.1,5.67,'La plage aux coquillages',.34,'pine')
card(-2.20,3.55,9.82,3.66,'sky')
card(5.00,3.55,4.24,3.66,'cream')
show('shell-cabin',-.62,3.56,4.25,3.12)
label(-6.73,4.73,'HABITAT  /  01',.18,'pine')
label(-6.73,4.06,'La cabane',.52)
label(-6.73,3.56,'aux voiles',.52)
label(-6.73,2.27,'Emprise au sol   4 × 4 m',.20)
show('melo',5.51,3.60,2.34,2.97)
label(3.20,4.73,'GARDIEN',.18,'pine')
label(3.20,2.11,'Mélo',.39)
labels=['Palmier','Corail','Coquillage','Étoile de mer','Herbe des dunes','Bouée','Panneau','Seau','Tabouret','Banc du quai','Parasol','Lanterne','Caisse','Galets','Couronne de flottaison']
props=json.loads((ROOT/'design/beach-models.json').read_text())[:15]
for i,(entry,title) in enumerate(zip(props,labels)):
    x=-5.78+(i%5)*2.89; y=.45-(i//5)*2.53
    card(x,y,2.70,2.34,'foam' if i%2==0 else 'cream')
    show(entry['id'],x,y+.20,1.94,1.52)
    label(x,y-.91,title,.192,'ink','CENTER')
label(-7.1,-6.37,'LAYJOU WORLD    /    ÉTUDE DE SILHOUETTES',.19,'pine')
label(7.10,-6.37,'PLAGE     •     17 MODÈLES',.19,'pine','RIGHT')
for pos,power,size in [((-6,-9,12),1200,8),((7,-3,6),520,6)]:
    bpy.ops.object.light_add(type='AREA',location=pos)
    obj=bpy.context.object; obj.rotation_euler=(-obj.location).to_track_quat('-Z','Y').to_euler()
    obj.data.energy=power; obj.data.shape='DISK'; obj.data.size=size
def render_sheet(name):
    scene.render.filepath=str(ROOT/name)
    bpy.ops.render.render(write_still=True)
    # Emit the composited pixels without machine-specific PNG text metadata.
    import struct
    sheet=ROOT/name
    raw=sheet.read_bytes(); clean=bytearray(raw[:8]); i=8
    while i<len(raw):
        length=struct.unpack_from('>I',raw,i)[0]
        end=i+12+length
        if raw[i+4:i+8] in (b'IHDR',b'IDAT',b'IEND',b'sRGB',b'gAMA',b'cHRM'): clean.extend(raw[i:end])
        i=end
    sheet.write_bytes(clean)

render_sheet('contact-sheet.png')
for obj in list(scene.objects):
    if obj.type not in ('LIGHT','CAMERA'): bpy.data.objects.remove(obj,do_unlink=True)
card(0,0,16,15,'porcelain',-5)
label(-7.12,6.12,'Layjou World',.72)
label(-7.1,5.63,'Les quatre biomes',.34,'pine')
label(7.10,6.17,'ATLAS DU MONDE',.22,'pine','RIGHT')
sections=[
    ('La plage aux coquillages','sky',[('melo','Mélo'),('shell-cabin','Cabane'),('ribbon-fin','Poisson ruban')]),
    ('La forêt champignon','mint',[('sivelle','Sivelle'),('mushroom-4','Champignon géant'),('orlune','Orlune')]),
    ('La montagne nuage','lavender',[('nuvin','Nuvin'),('cloud-finch','Pinson des nuages'),('rock-6','Rochers')]),
    ('Le parc en ruines','peach',[('pibou','Pibou'),('park-wheel-ruin','Grande roue en ruine'),('park-wheel-restored','Roue restaurée')])]
for i,(title,color,models) in enumerate(sections):
    x=(-3.63,3.63)[i%2]; y=(2.76,-2.82)[i//2]
    card(x,y,7.04,5.22,color)
    label(x-3.20,y+1.93,title,.405)
    for k,(model,caption) in enumerate(models):
        cx=x+(k-1)*2.22
        show(model,cx,y-.05,2.03,2.98)
        label(cx,y-1.94,caption,.18,'ink','CENTER')
label(-7.1,-6.29,'MODÈLES DU JEU  /  RENDU BLENDER',.18,'pine')
scene.cycles.samples=32
scene.cycles.use_denoising=True
render_sheet('world-contact-sheet.png')
