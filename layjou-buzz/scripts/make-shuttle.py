import hashlib
import json
import math
import struct
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "public/assets"
MANIFEST = ASSETS / "buzz/manifest.json"


def pack(fmt, rows):
    return b"".join(struct.pack("<" + fmt, *row) for row in rows)


def shuttle(active):
    colors = {
        "enamel": ("18bdc2" if active else "79a5a4", .17, .31),
        "ivory": ("ffebc5" if active else "d5c9b2", .1, .41),
        "brass": ("efb563" if active else "a88b67", .44, .33),
        "gasket": ("243f55", .08, .51),
        "seat": ("d68b53", .03, .57),
        "lamp": ("fff1c1" if active else "819296", .04, .26),
        "glass": ("91e4f5" if active else "a3b8c2", .06, .16),
    }
    groups = {name: ([], [], []) for name in colors}
    materials = []
    for name, (hexcolor, metal, rough) in colors.items():
        rgb = [(int(hexcolor[i:i+2], 16) / 255) ** 2.2 for i in (0, 2, 4)]
        mat = dict(name=name, pbrMetallicRoughness=dict(baseColorFactor=rgb + [.27 if name == "glass" else 1],
                   metallicFactor=metal, roughnessFactor=rough))
        if name == "glass":
            mat.update(alphaMode="BLEND", doubleSided=False)
        if name == "lamp" and active:
            mat["emissiveFactor"] = [.8, .46, .13]
        materials.append(mat)

    # A horizontal ellipse per profile station. Profiles progress from bottom to top.
    def shell(center, radii, profile, bands, sides=18, pitch=0):
        cx, cy, cz = center
        rx, ry, rz = radii
        cs, sn = math.cos(pitch), math.sin(pitch)
        for k, ((a, h), (b, j)) in enumerate(zip(profile, profile[1:])):
            pos, normals, triangles = groups[bands[k]]
            base = len(pos)
            for level, scale, height in ((k,a,h),(k+1,b,j)):
                prev = profile[max(0,level-1)]
                nxt = profile[min(len(profile)-1,level+1)]
                dr, dy = nxt[0]-prev[0], nxt[1]-prev[1]
                for i in range(sides):
                    u = 2*math.pi*i/sides
                    x,y,z = rx*scale*math.cos(u), ry*height, rz*scale*math.sin(u)
                    pos.append((cx+x,cy+cs*y-sn*z,cz+sn*y+cs*z))
                    nx,ny,nz = dy*math.cos(u)/rx,-dr/ry,dy*math.sin(u)/rz
                    length = math.hypot(nx,ny,nz) or 1
                    normals.append((nx/length,(cs*ny-sn*nz)/length,(sn*ny+cs*nz)/length))
            for i in range(sides):
                v,w = base+i,base+(i+1)%sides
                if a: triangles.append((v,v+sides,w))
                if b: triangles.append((w,v+sides,w+sides))

    hull = [(0,0),(.54,.06),(.87,.25),(1,.57),(1,.65),(.98,.70),(.88,.9),(.71,1),(0,1.01)]
    shell((0,.12,0),(1.58,1.37,1.84),hull,
          ["ivory","ivory","ivory","brass","ivory","enamel","enamel","gasket"],24)
    dome = [(1,0),(.97,.22),(.87,.49),(.69,.73),(.39,.92),(0,1)]
    shell((0,1.48,-.10),(1.12,1.30,1.20),dome,["glass"]*5,24)
    rim = [(.94,0),(1,.25),(1,.70),(.94,1)]
    shell((0,1.43,-.10),(1.17,.12,1.25),rim,["brass","ivory","gasket"],24)
    capsule = [(0,-1),(.72,-.72),(1,-.12),(.96,.32),(.68,.76),(0,1)]
    shell((0,1.71,-.54),(.55,.53,.20),capsule,["seat"]*5,12,-.16)
    shell((0,1.50,-.13),(.55,.14,.53),capsule,["seat"]*5,12)
    shell((0,1.54,.69),(.64,.17,.19),capsule,["gasket"]*5,12)
    # Forward-facing lamp housings and two side nacelles with rear exhausts.
    lamp = [(0,-.8),(.86,-.55),(1,0),(.89,.38),(.73,.40),(.63,.77),(0,1)]
    for x in (-.69,.69):
        shell((x,.99,1.52),(.27,.21,.27),lamp,
              ["gasket","brass","brass","gasket","lamp","lamp"],12,.5*math.pi)
    for sign in (-1,1):
        shell((sign*1.65,.91,-.22),(.80,.13,.64),capsule,["enamel"]*5,10)
        pod = [(0,-1),(.9,-.85),(1,-.56),(1,-.45),(.85,.48),(.70,.71),(0,1)]
        shell((sign*2.08,.88,-.14),(.40,1.13,.37),pod,
              ["lamp","brass","ivory","enamel","ivory","ivory"],12,.5*math.pi)
        for z in (-.66,.62):
            shell((sign*.79,.155,z),(.30,.155,.31),capsule,["gasket"]*5,8)

    binary = bytearray()
    accessors, views, primitives = [], [], []
    def accessor(rows, fmt, typ, ctype, bounds=False):
        while len(binary)%4: binary.append(0)
        data = pack(fmt, rows)
        views.append(dict(buffer=0,byteOffset=len(binary),byteLength=len(data)))
        binary.extend(data)
        entry = dict(bufferView=len(views)-1,componentType=ctype,count=len(rows),type=typ)
        if bounds:
            entry.update(min=list(map(min,zip(*rows))),max=list(map(max,zip(*rows))))
        accessors.append(entry)
        return len(accessors)-1
    count = 0
    for i,(pos,normals,tris) in enumerate(groups.values()):
        count += len(tris)
        attrs = dict(POSITION=accessor(pos,"3f","VEC3",5126,True),NORMAL=accessor(normals,"3f","VEC3",5126))
        indices = accessor([(v,) for tri in tris for v in tri],"H","SCALAR",5123)
        primitives.append(dict(attributes=attrs,indices=indices,material=i))
    assert count <= 2000, count
    while len(binary)%4: binary.append(0)
    doc = dict(asset=dict(version="2.0"),scene=0,scenes=[dict(nodes=[0])],nodes=[dict(mesh=0,name="Cloud shuttle")],
               meshes=[dict(primitives=primitives)],materials=materials,buffers=[dict(byteLength=len(binary))],
               bufferViews=views,accessors=accessors)
    meta = json.dumps(doc,separators=(",",":")).encode()
    meta += b" "*(-len(meta)%4)
    return struct.pack("<4sIIII",b"glTF",2,28+len(meta)+len(binary),len(meta),0x4e4f534a)+meta+struct.pack("<II",len(binary),0x004e4942)+binary


if __name__ == "__main__":
    manifest = json.loads(MANIFEST.read_bytes())
    for item in manifest["assets"]:
        if item["id"] in ("ship_dormant","ship_restored"):
            data = shuttle(item["id"] == "ship_restored")
            (ASSETS/item["path"]).write_bytes(data)
            item.update(sha256=hashlib.sha256(data).hexdigest(),bytes=len(data),dependencies=[])
    MANIFEST.write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+"\n",encoding="utf-8",newline="\n")

    def write_json(path, obj):
        path.write_text(json.dumps(obj, ensure_ascii=False, indent=2)+"\n", encoding="utf-8", newline="\n")

    def refresh(record):
        payload = (ASSETS / record["path"]).read_bytes()
        record.update(bytes=len(payload), sha256=hashlib.sha256(payload).hexdigest())

    prairie = ASSETS / "buzz/prairie/manifest.json"
    pack = json.loads(prairie.read_bytes())
    for item in pack["assets"]:
        if item["id"] in ("icon_prairie_ship_dormant", "icon_prairie_ship_restored"):
            refresh(item)
    write_json(prairie, pack)
    for path in (ASSETS / "buzz/universe.json", ROOT / "src/data/buzz/universe.json"):
        universe = json.loads(path.read_bytes())
        for name in ("buzz", "prairie"):
            refresh(universe["manifests"][name])
        write_json(path, universe)
    main = ASSETS / "manifest.json"
    catalog = json.loads(main.read_bytes())
    for name in ("buzz", "prairie"):
        refresh(catalog["packs"][name])
    refresh(catalog["buzzUniverse"])
    write_json(main, catalog)
