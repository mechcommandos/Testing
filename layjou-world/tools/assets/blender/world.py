"""Parametric world collections. Coordinates use Blender's meter-based Z-up frame."""
import math
from functools import partial

def generate(b):
    def slab(x,y,z,w,d,h,color,angle=0):
        return b.box((x,y,z),(w,d,h),color,angle=angle,segments=1)
    def egg(x,y,z,w,d,h,color):
        return b.oval((x,y,z),(w,d,h),color,8,4)
    def post(x,y,z,h,r,color,top=None):
        return b.rod((x,y,z),(x,y,z+h),r,r if top is None else top,color,8)
    def hoop(x,y,z,r,color,vertical=False):
        return b.ring((x,y,z),r,r*.13,color,vertical)
    def stick(a,e,r,color):
        return b.rod(a,e,r,r*.75,color,6)
    def active(zone):
        b.material.name=zone+'-atlas'
        b.image.image=b.bpy.data.images.load(str(b.ASSETS/'textures'/(zone+'-atlas.png')),check_existing=True)
    def emit(name,fn,kind='nature',category='prop',**extra):
        b.export_asset(name,fn,category,zone,kind,**extra)
    shades=['mint','butter','rose','lavender','aqua','peach','cream','coral']
    def nature(f,i):
        c=shades[i%8]
        if f=='tree':
            h=1.3+i*.14
            post(0,0,0,h,.18,'wood',.12)
            for k in range(3+i%2):
                a=k*2.4+i
                egg(.38*math.cos(a),.38*math.sin(a),h+.22*k,.65,.56,.52+.05*i,['sage','pine','mint'][k%3])
        elif f=='flower':
            post(0,0,0,.32,.022,'pine')
            for k in range(4+i%4):
                a=k*math.tau/(4+i%4)
                egg(.10*math.cos(a),.10*math.sin(a),.34,.083,.073,.047,c)
            egg(0,0,.37,.065,.065,.052,'butter')
        elif f=='mushroom':
            h=1+i*.36
            post(0,0,0,h,.23,'cream',.17)
            egg(0,0,h,.58+.1*i,.59+.08*i,.30+.05*i,c)
            for k in range(5):
                a=k*1.257
                egg(.36*math.cos(a),.36*math.sin(a),h+.23+.04*i,.091,.086,.055,'porcelain')
        elif f=='rock':
            for k in range(2+i%3):
                a=i+k*2.3;r=.15+.05*(k+i)
                egg(.31*math.cos(a),.22*math.sin(a),r*.64,r,r*.79,r*.64,['stone','plum','lavender'][k%3])
        elif f=='sea':
            for k in range(3+i%3):
                a=k*2.4; x=.16*math.cos(a);y=.14*math.sin(a)
                stick((0,0,0),(x,y,.23),.045,'sage' if i%2 else 'coral')
                leaf=egg(x,y,.28+.018*i,.075,.05,.22+.016*k,'mint' if i%2 else 'peach')
                leaf.rotation_euler.y=math.sin(a)*.38
        elif f=='bush':
            for k in range(4): egg(.26*math.cos(k*2),.2*math.sin(k*2),.2,.30,.28,.24,'sage')
            for k in range(3): egg(.24*math.cos(k*2),-.21,.34,.046,.046,.045,c)
        else:
            egg(0,0,.03,.35,.30,.025,'mint')
            nature('flower',i)
    for zone,f,n in [('forest','tree',5),('forest','flower',8),('forest','mushroom',4),('mountain','rock',6),('beach','sea',8),('forest','bush',2),('forest','lily',1)]:
        active(zone)
        for i in range(n): emit(f'{f}-{i+1}',partial(nature,f,i))
    def furnishing(shape,c,i):
        w=.62+.10*(i%4); d=.50+.07*(i%3)
        if shape in ('table','chair','bed','counter','shelf','sofa'):
            h={'table':.7,'chair':.4,'bed':.33,'counter':.8,'shelf':.16,'sofa':.32}[shape]
            if shape in ('bed','sofa'): w*=1.8
            for x in [-w*.38,w*.38]:
                for y in [-d*.37,d*.37]: post(x,y,0,h,.045,'wood')
            slab(0,0,h,w,d,.09,c)
            if shape in ('bed','sofa'):
                slab(0,0,h+.10,w*.96,d,.13,'cream')
                slab(-w*.32,0,h+.21,w*.23,d*.82,.10,c)
            if shape in ('chair','sofa','bed'): slab(0,d*.43,h+.19,w,.07,.37,c)
            if shape=='counter':
                slab(0,0,h/2,w*.93,d*.9,h-.08,'drift')
                slab(0,-d*.47,h*.58,w*.8,.04,.20,c)
            if shape=='shelf':
                for x in [-w*.46,w*.46]: slab(x,0,.53,.06,d,.9,'wood')
                for k in range(2): slab(0,0,.56+k*.45,w,d,.07,c)
        elif shape=='lamp':
            post(0,0,0,.09,.19,'wood');post(0,0,.08,.54+.05*i,.035,'bark')
            post(0,0,.60+.05*i,.26,.23,c,.11)
        elif shape=='plant':
            post(0,0,0,.27,.15,c,.21)
            for k in range(4):
                a=k*2.4;egg(.11*math.cos(a),.11*math.sin(a),.4+.035*k,.08,.08,.18,'sage' if k%2 else 'mint')
        elif shape=='rug':
            slab(0,0,.025,w*1.7,d*1.55,.05,c)
            for x in [-.36,0,.36]: slab(x,0,.056,.046,d*1.30,.009,'cream')
        elif shape=='toy':
            egg(0,0,.21,.23,.17,.19,c);egg(-.15,0,.40,.14,.12,.13,'cream')
            for x in [-.13,.14]:
                for y in [-.12,.12]: egg(x,y,.07,.07,.04,.07,'wood')
        elif shape=='vessel':
            post(0,0,0,.16,.12,c,.19);post(0,0,.16,.16,.19,c,.12)
            hoop(0,0,.32,.12,'cream')
        elif shape=='clock':
            post(0,0,0,.09,.20,'wood');egg(0,0,.32,.24,.065,.24,c)
            stick((0,-.07,.32),(0,-.074,.47),.016,'ink');stick((0,-.07,.32),(.11,-.074,.35),.014,'ink')
        # Details correspond to the individual products within each family.
        if shape=='bed' and i==2:
            for x in (-w*.45,w*.45):
                for y in (-d*.4,d*.4):post(x,y,.4,.7,.019,'wood')
            slab(0,0,1.10,w,d,.065,c)
        if shape=='bed' and i==4:slab(0,0,.78,w,d,.09,c)
        if shape=='table' and i==1:slab(0,0,.765,w*.32,d*1.04,.022,'cream')
        if shape=='table' and i==2:slab(0,-d*.40,.60,w*.6,.13,.12,'wood')
        if shape=='table' and i==3:
            for side in (-1,1):slab(0,side*(d*.5+.10),.41,w,.15,.07,'drift')
        if shape=='chair' and i in (1,3):
            for side in (-1,1):slab(side*w*.45,0,.56,.05,d*.75,.055,'wood')
        if shape=='sofa' and i in (0,2):
            for side in (-1,1):slab(side*w*.47,0,.47,.09,d,.23,c)
        if shape=='counter' and i==0:
            egg(0,0,.87,.23,.15,.035,'stone');post(-.15,.18,.84,.21,.019,'stone')
        if shape=='counter' and i in (1,3,4):
            for side in (-1,1):egg(side*.13,-d*.52,.49,.032,.018,.031,'butter')
        if shape=='shelf' and i in (0,4):
            for k in range(3):slab(-.17+k*.097,0,.70,.074,.15,.21+.023*k,shades[k])
        if shape=='vessel' and i==0:hoop(.17,0,.18,.09,'wood',True)
        if shape=='vessel' and i in (1,2):post(0,0,.32,.035,.15,'wood');egg(0,0,.36,.04,.04,.03,c)
        if shape=='toy' and i==2:post(.073,0,.35,.14,.045,c);slab(-.095,0,.43,.20,.21,.045,'wood')
        if shape=='toy' and i==3:
            for side in (-1,1):slab(0,side*.13,.045,.58,.045,.055,'wood')
        if shape=='clock' and i==0:
            for side in (-1,1):egg(side*.14,0,.54,.076,.065,.04,'butter')
    sets={'bed':'daybed cot canopy-bed guest-bed bunk-base','table':'tea-table dining-table writing-table picnic-table craft-table','chair':'dining-chair reading-chair garden-chair desk-chair cafe-chair','sofa':'loveseat chaise settee window-seat lounge-seat','counter':'sink-unit pantry kitchen-island dresser sideboard','shelf':'bookshelf dish-rack shoe-rack display-shelf wall-hutch','lamp':'floor-lamp desk-lamp reading-light bedside-light garden-light','plant':'fern-pot aloe-pot herb-pot palm-pot berry-pot','rug':'woven-mat hall-runner picnic-rug bath-mat play-mat','toy':'wooden-bird pull-duck toy-train rocking-foal toy-whale','vessel':'pitcher tea-jar cookie-jar vase mixing-bowl','clock':'alarm-clock mantel-clock tide-clock kitchen-clock desk-clock'}
    for family,names in sets.items():
        for i,name in enumerate(names.split()):
            zone=['beach','forest','mountain','park'][i%4];active(zone)
            for color in ('mint','rose','butter'):
                emit(name+'-'+color,partial(furnishing,family,color,i),'furniture',family=name,variant=color)

    def edible(f,i):
        c={'fruit':['peach','candy','coral','lavender','butter'],'vegetable':['sage','peach','rose','mint','cream'],'bakery':['drift','wood','cream','peach','butter'],'dish':['coral','sage','peach','butter','lavender']}[f][i%5]
        if f=='fruit':
            egg(0,0,.15,.13+.012*(i%4),.15,.14+.014*(i%3),c)
            post(0,0,.27,.06,.015,'bark');egg(.045,0,.32,.07,.025,.014,'sage')
        elif f=='vegetable':
            egg(0,0,.12,.11+.01*(i%4),.095,.135+.012*(i%3),c)
            for k in range(3): egg((k-1)*.036,0,.28,.039,.025,.079,'mint')
        elif f=='bakery':
            egg(0,0,.08,.20,.10+.01*(i%3),.085,c)
            for k in [-1,0,1]: egg(k*.09,0,.145,.024,.062,.015,'cream')
        else:
            post(0,0,0,.055,.17,'foam',.22); post(0,0,.055,.06,.17,c,.19)
            for k in range(3): egg(.08*math.cos(k*2),.08*math.sin(k*2),.118,.041,.035,.025,'cream')
        if f=='fruit':
            if i in (2,9):egg(0,0,.27,.078,.073,.105,c)
            if i==8:egg(.14,0,.12,.10,.10,.10,'coral');stick((.14,0,.20),(0,0,.32),.012,'wood')
            if i==4:
                for side in (-1,1):egg(side*.085,-.105,.145,.022,.035,.12,'sage')
        if f=='vegetable' and i in (1,2,4):b.rod((0,0,.12),(0,0,-.10),.078,.009,c,8)
        if f=='vegetable' and i in (5,8,9):
            for k in range(5):egg(.081*math.cos(k*1.257),.081*math.sin(k*1.257),.12,.071,.071,.109,c)
        if f=='vegetable' and i==7:post(0,0,.13,.26,.052,'cream',.041)
        if f=='bakery' and i in (4,7,9):
            for k in (-1,0,1):egg(.104*k,0,.17,.039,.037,.036,'candy')
        if f=='dish' and i in (2,4,7):
            for k in (-1,0,1):egg(.088*k,0,.146,.055,.047,.046,shades[(i+k)%8])
        if f=='dish' and i==8:
            for k in range(3):hoop((k-1)*.056,0,.128,.071,'butter')
    food={'fruit':'apricot apple pear plum melon peach persimmon lemon cherry fig','vegetable':'turnip carrot radish beet yam squash pepper leek onion garlic','bakery':'milk-roll sesame-loaf rye-bun ginger-biscuit honey-cake oat-cookie berry-scone apple-tart sweet-bun rice-cake','dish':'tomato-soup herb-stew peach-compote corn-puree berry-jam pumpkin-soup mint-salad fruit-bowl noodle-bowl lavender-cream'}
    for f,names in food.items():
        for i,name in enumerate(names.split()):
            zone=['forest','beach','mountain','park'][i%4];active(zone);emit(name,partial(edible,f,i),'food')
    def creature(f,i):
        c=shades[i%8]
        egg(0,0,.18,.22,.115,.14,c)
        for side in (-1,1):
            egg(-.14,side*.084,.219,.023,.016,.028,'ink')
            if f in ('fish','butterfly'):
                wing=egg(.02,side*.12,.21,.115,.15,.035,'lavender' if f=='butterfly' else 'mint')
                wing.rotation_euler.x=side*.45
            elif f=='crab':
                for j in range(3):stick((j*.069-.07,side*.09,.15),(j*.085-.1,side*.21,.055),.021,'coral')
                egg(-.16,side*.16,.18,.074,.05,.061,'peach')
            elif f=='hare':egg(-.12,side*.048,.34,.046,.034,.13,c)
            elif f=='turtle':egg(.11,side*.10,.11,.08,.075,.038,'sage')
        if f=='fish': b.rod((.14,0,.18),(.33,0,.18),.022,.095,c,3)
        if f=='bird':
            egg(-.13,0,.30,.15,.13,.14,c)
            b.rod((-.24,0,.295),(-.36,0,.28),.05,.006,'butter',5)
            for side in (-1,1):
                egg(-.19,side*.098,.34,.026,.018,.03,'ink')
                egg(.038,side*.097,.20,.153,.045,.089,'sky')
                stick((-.03,side*.055,.13),(-.025,side*.060,.03),.013,'wood')
                stick((-.025,side*.060,.03),(-.094,side*.067,.022),.013,'wood')
            tail=egg(.18,0,.23,.118,.083,.045,'pine')
            tail.rotation_euler.y=-.32
        if f=='turtle':egg(0,0,.24,.18,.12,.10,'pine');egg(-.20,0,.19,.09,.08,.075,'mint')
        if f=='butterfly':
            for side in (-1,1):egg(-.08,side*.15,.27,.14,.15,.036,c)
    fauna={'fish':'ribbon-fin pearl-darter honey-goby blue-loach coral-skipper moon-minnow','crab':'pebble-crab mint-crab','butterfly':'dusk-wing lemon-wing petal-wing dew-wing','bird':'cloud-finch reed-wren bay-tern','hare':'moss-hare snow-hare','turtle':'jade-turtle pond-turtle dune-turtle'}
    for f,names in fauna.items():
        zone={'fish':'beach','crab':'beach','butterfly':'forest','bird':'mountain','hare':'mountain','turtle':'park'}[f];active(zone)
        for i,name in enumerate(names.split()):emit(name,partial(creature,f,i),f,'fauna')
    def module(f):
        if f=='floor':slab(0,0,.075,2,2,.15,'timber')
        if f=='wall':slab(0,0,1,2,.14,2,'cream')
        if f=='roof':slab(0,0,.24,2.1,2.14,.14,'coral',.21)
        if f=='door':slab(0,0,.9,.93,.12,1.8,'lagoon');egg(.30,-.08,.91,.05,.03,.05,'butter')
        if f=='window':slab(0,0,.48,1,.12,.96,'wood');slab(0,-.08,.48,.83,.052,.77,'sky')
        if f=='stairs':
            for k in range(4):slab(0,k*.25,.09*(k+1),1.1,.26,.18*(k+1),'wood')
        if f=='chimney':slab(0,0,.61,.43,.46,1.22,'stone');slab(0,0,1.22,.55,.57,.13,'plum')
    zone='park';active(zone)
    for f in ('floor','wall','roof','door','window','stairs','chimney'):emit('cabin-'+f,partial(module,f),'module','building')
    def ride(f,broken):
        c='drift' if broken else 'lagoon'; accent='stone' if broken else 'candy'
        start=len(b.parts)
        if f=='wheel':
            for side in (-1,1):stick((side*.83,0,0),(0,0,1.38),.09,'wood')
            hoop(0,-.12,1.42,1.16,c,True)
            for i in range(6):
                a=i*math.tau/6;x=1.1*math.cos(a);z=1.42+1.1*math.sin(a)
                stick((0,-.12,1.42),(x,-.12,z),.027,'wood')
                if not broken or i%3:
                    stick((x,-.15,z),(x,-.18,z-.18),.021,'wood')
                    slab(x,-.20,z-.25,.29,.26,.18,accent)
                    slab(x,-.20,z-.13,.31,.27,.04,'cream' if not broken else 'stone')
        elif f in ('carousel','spinner'):
            post(0,0,0,.14,.93,c);post(0,0,.14,1.3,.09,'wood')
            post(0,0,1.44,.32,.97,accent,.07)
            for k in range(4-int(broken)):
                a=k*math.pi/2;x=.62*math.cos(a);y=.62*math.sin(a)
                post(x,y,.30,1.10,.026,'cream');egg(x,y,.55,.18,.09,.16,c)
        elif f=='balloon':
            slab(0,0,.21,.62,.62,.42,'timber')
            for x in (-.24,.24):stick((x,0,.36),(x*.95,0,1.12),.025,'wood')
            egg(.13*broken,0,1.64,.63,.61,.47 if broken else .71,accent)
        elif f=='booth':
            slab(0,0,.47,1.5,.86,.94,c)
            for x in (-.66,.66):post(x,0,.94,.92,.05,'wood')
            slab(0,0,1.89,1.72,1.05,.17,accent,.1*broken)
        elif f=='sign':b.sign();egg(.22,0,1.14,.17,.07,.14,accent)
        else:
            for x in (-.69,.69):post(x,0,0,.82,.057,'wood')
            for z in (.32,.65):slab(0,0,z,1.39,.075,.075,c,.15*broken)
        if f=='wheel':
            for obj in b.parts[start:]:
                obj.location*=3.2
                obj.scale*=3.2
    for f in ('wheel','carousel','balloon','booth','sign','fence','spinner'):
        for state in ('ruin','restored'):emit('park-'+f+'-'+state,partial(ride,f,state=='ruin'),'ride','building',family=f,state=state)
    def tool(f):
        if f in ('rod','net','shovel','axe'):
            stick((0,0,0),(.14,0,.99),.033,'wood')
            if f=='net':hoop(.14,0,1.16,.19,'cream',True)
            elif f=='rod':stick((.14,0,.99),(.44,0,1.37),.016,'sage');stick((.44,0,1.37),(.44,0,.72),.005,'foam')
            elif f=='shovel':egg(.14,0,1.09,.12,.034,.15,'stone')
            else:slab(.18,0,.95,.25,.07,.17,'stone',.14)
        elif f=='watering-can':
            post(0,0,0,.32,.19,'lagoon');stick((.13,0,.12),(.39,0,.33),.049,'lagoon');hoop(-.19,0,.24,.10,'wood',True)
        elif f=='leaf-glider':
            egg(0,0,.67,.67,.39,.09,'mint')
            for side in (-1,1):stick((side*.49,0,.62),(0,0,.05),.012,'wood')
        elif f=='workbench':furnishing('table','wood',3);slab(0,.15,.87,.28,.19,.19,'stone')
        elif f=='oven':slab(0,0,.48,.82,.75,.96,'peach');slab(0,-.39,.42,.58,.04,.45,'ink')
        else:post(0,0,0,.18,.19,'stone');stick((.14,0,.15),(.47,0,.15),.033,'wood')
    zone='beach';active(zone)
    for f in ('rod','net','shovel','watering-can','axe','leaf-glider','workbench','oven','saucepan'):emit('tool-'+f,partial(tool,f),'tool')
    def clothing(f,i):
        c=shades[i%8]
        if f=='cap':
            egg(0,0,.11,.30,.25,.13,c);egg(0,-.16,.036,.26,.20,.035,'cream')
        elif f=='bow':
            for side in (-1,1):egg(side*.071,0,.055,.079,.031,.053,c)
            egg(0,0,.055,.037,.039,.038,'butter')
        elif f=='bag':
            slab(0,0,.115,.25,.12,.23,c);hoop(0,0,.23,.073,'wood',True)
        elif f=='apron':
            slab(0,0,.145,.36,.038,.29,c);slab(0,-.025,.105,.15,.02,.08,'cream')
        elif f=='scarf':hoop(0,0,.04,.196,c);slab(.114,-.14,-.043,.08,.041,.15,c)
        else:egg(0,0,.06,.14,.18,.07,c)
        if f=='cap':
            if i==1:egg(0,0,.24,.082,.08,.08,'cream')
            if i==2:post(0,0,.12,.17,.19,c,.12)
            if i==3:
                for side in (-1,1):egg(side*.21,0,.18,.072,.062,.105,c)
            if i==4:hoop(0,0,.07,.29,'wood')
        if f=='bag':
            if i==1:slab(0,-.071,.10,.17,.023,.09,'cream')
            if i==2:
                for side in (-1,1):slab(side*.095,-.07,.12,.023,.026,.18,'wood')
            if i==3:egg(0,-.064,.16,.12,.025,.08,c)
            if i==4:stick((-.11,0,.22),(.12,0,.43),.019,'wood')
        if f=='bow':
            if i in (1,3):
                for side in (-1,1):slab(side*.05,0,0,.035,.02,.12,c,side*.4)
            if i>=2:egg(0,-.035,.059,.030,.023,.031,'candy')
            if i==4:hoop(0,0,.058,.103,'butter',True)
        if f=='apron':
            if i in (1,3):slab(0,0,.32,.18,.036,.13,c)
            if i>=2:
                for side in (-1,1):slab(side*.078,-.027,.16,.023,.018,.23,'cream')
            if i==4:slab(0,-.03,.22,.34,.02,.039,'wood')
        if f=='scarf':
            if i>=2:slab(-.08,-.13,-.08,.075,.035,.2,c,-.17)
            if i%2:hoop(0,0,.081,.19,c)
            if i==4:egg(.10,-.14,.043,.049,.038,.045,'butter')
        if f=='slipper':
            if i in (1,2):post(0,.055,.063,.10+.035*i,.095,c)
            if i in (3,4):egg(0,-.109,.117,.062,.047,.045,'foam')
            if i==4:
                for side in (-1,1):egg(side*.045,-.1,.169,.028,.025,.054,c)
        if i%2:egg(.064,-.048,.10,.032,.018,.032,'butter')
    for f,socket,offset in [('cap','head',[0,.56,0]),('bow','head',[.25,.48,.15]),('bag','body',[.26,.19,.1]),('apron','body',[0,.12,.23]),('scarf','body',[0,.48,0]),('slipper','leg-left',[0,-.30,.04])]:
        for i in range(5):emit(f'{f}-{i+1}',partial(clothing,f,i),'clothes',socket=socket,offset=offset)
    zone='beach';active(zone)
    emit('chibi-base',partial(b.keeper,'chibi-base','porcelain','lagoon','base'),'rig','character')
    for npc in b.json.loads((b.ROOT/'design/characters.json').read_text(encoding='utf-8'))[1:]:
        zone=npc['biome'];active(zone)
        emit(npc['id'],partial(b.keeper,npc['id'],npc['colors'][0],npc['colors'][1],npc['shape']),'npc','character')
