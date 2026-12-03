"""Project the authored GLBs into original vector icons, then rasterize their polygons."""
import sys
from pathlib import Path
import bpy
from mathutils import Vector
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from common import *

dest=ASSETS/'ui'
dest.mkdir(exist_ok=True)
source=ROOT/'design/icons'
source.mkdir(exist_ok=True)
eye=Vector((.42,-1,.5)).normalized()
rot=(-eye).to_track_quat('-Z','Y')
right=rot@Vector((1,0,0)); up=rot@Vector((0,1,0))
for path in sorted((ASSETS/'models').glob('*.glb')):
    bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete()
    bpy.ops.import_scene.gltf(filepath=str(path))
    faces=[]
    for obj in bpy.context.scene.objects:
        if obj.type!='MESH': continue
        mesh=obj.data; uv=mesh.uv_layers.active.data
        for face in mesh.polygons:
            pts=[obj.matrix_world@mesh.vertices[v].co for v in face.vertices]
            normal=(pts[1]-pts[0]).cross(pts[2]-pts[0]).normalized()
            if normal.dot(eye)<-.001: continue
            u,v=uv[face.loop_start].uv
            index=min(len(TILES)-1,int(u*8)+int((1-v)*8)*8)
            key=TILES[index]; key={'timber':'wood'}.get(key,key)
            shade=.82+.17*max(0,normal.dot(Vector((-.3,-.6,.7))))
            color=tuple(round(c*shade) for c in RGB[key])
            faces.append((sum(p.dot(eye) for p in pts)/len(pts),[(p.dot(right),-p.dot(up)) for p in pts],color))
    coords=np.array([p for _,points,_ in faces for p in points])
    center=(coords.min(axis=0)+coords.max(axis=0))/2; scale=110/np.ptp(coords,axis=0).max()
    svg=['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="128" height="128">']
    raster=np.zeros((256,256,4),np.uint8)
    for _,points,color in sorted(faces):
        pts=np.round((np.array(points)-center)*scale+64,2)
        xy=' '.join(f'{x:.2f},{y:.2f}' for x,y in pts)
        svg.append(f'<polygon points="{xy}" fill="#{bytes(color).hex()}"/>')
    svg.append('</svg>'); file=source/(path.stem+'.svg'); file.write_text('\n'.join(svg),encoding='utf-8')
    import xml.etree.ElementTree as ET
    for poly in ET.parse(file).getroot():
        pts=np.array([p.split(',') for p in poly.attrib['points'].split()],float)*2
        x0,y0=np.floor(pts.min(axis=0)).astype(int); x1,y1=np.ceil(pts.max(axis=0)).astype(int)+1
        y,x=np.mgrid[y0:y1,x0:x1]+.5; mask=np.zeros(x.shape,bool)
        for (ax,ay),(bx,by) in zip(pts,np.roll(pts,1,axis=0)):
            if by!=ay: mask^=((ay>y)!=(by>y)) & (x<(bx-ax)*(y-ay)/(by-ay)+ax)
        raster[y0:y1,x0:x1][mask]=[*bytes.fromhex(poly.attrib['fill'][1:]),255]
    blocks=raster.reshape(128,2,128,2,4).astype(float)
    alpha=blocks[:,:,:,:,3:4]/255
    rgb=(blocks[:,:,:,:,:3]*alpha).sum(axis=(1,3))/np.maximum(alpha.sum(axis=(1,3)),1)
    png(dest/(path.stem+'.png'),np.concatenate((rgb,alpha.mean(axis=(1,3))*255),axis=2).round().astype(np.uint8))
