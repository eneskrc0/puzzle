import bpy,math,sys
from mathutils import Vector
SCALE=int(sys.argv[1]);SAMP=int(sys.argv[2]);OUT=sys.argv[3]
F=1434;W=2172;CX=1086;HY=342;EYE=1.6;Y0=676;H=699
bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene
def lin(c):return tuple(((v/255)/12.92 if v/255<=.04045 else ((v/255+.055)/1.055)**2.4) for v in c)
def mat(name):
    m=bpy.data.materials.new(name);m.use_nodes=True;n=m.node_tree;return m,n.nodes,n.links,n.nodes.get('Principled BSDF')
def coords(N,L,scale):
    t=N.new('ShaderNodeTexCoord');m=N.new('ShaderNodeMapping');m.inputs['Scale'].default_value=scale;L.new(t.outputs['Object'],m.inputs[0]);return m
def ramp(N,a,b,p0=0,p1=1):
    r=N.new('ShaderNodeValToRGB');r.color_ramp.elements[0].color=(*a,1);r.color_ramp.elements[1].color=(*b,1);r.color_ramp.elements[0].position=p0;r.color_ramp.elements[1].position=p1;return r
def bump(N,L,h,bs,strength,dist,prev=None):
    b=N.new('ShaderNodeBump');b.inputs['Strength'].default_value=strength;b.inputs['Distance'].default_value=dist;L.new(h,b.inputs['Height'])
    if prev:L.new(prev.outputs[0],b.inputs['Normal'])
    L.new(b.outputs[0],bs.inputs['Normal']);return b
def link(o):S.collection.objects.link(o);return o
def box(x0,x1,y0,y1,z0,z1,m,r=.0,seg=8,sub=0):
    bpy.ops.mesh.primitive_cube_add(size=1,location=((x0+x1)/2,(y0+y1)/2,(z0+z1)/2));o=bpy.context.object
    o.scale=(x1-x0,y1-y0,z1-z0);bpy.ops.object.transform_apply(location=False,scale=True)
    if r:
        b=o.modifiers.new('b','BEVEL');b.width=r;b.segments=seg
    for p in o.data.polygons:p.use_smooth=True
    o.data.materials.append(m);return o
# ---- materials
def linen(col,name):
    m,N,L,B=mat(name);c=coords(N,L,(1,1,1))
    B.inputs['Roughness'].default_value=.95;B.inputs['Sheen Weight'].default_value=.35;B.inputs['Specular IOR Level'].default_value=.15
    n=N.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=7;n.inputs['Detail'].default_value=6;L.new(c.outputs[0],n.inputs[0])
    wv=[]
    for ax in 'XY':
        w=N.new('ShaderNodeTexWave');w.bands_direction=ax;w.inputs['Scale'].default_value=110;w.inputs['Distortion'].default_value=2.2;w.inputs['Detail'].default_value=2;w.inputs['Detail Scale'].default_value=3;L.new(c.outputs[0],w.inputs[0]);wv.append(w)
    ad=N.new('ShaderNodeMath');ad.operation='ADD';L.new(wv[0].outputs['Fac'],ad.inputs[0]);L.new(wv[1].outputs['Fac'],ad.inputs[1])
    mx=N.new('ShaderNodeMath');mx.operation='MULTIPLY';mx.inputs[1].default_value=.5;L.new(ad.outputs[0],mx.inputs[0])
    r=ramp(N,[v*.8 for v in col],[v*1.12 for v in col],.2,.85)
    mm=N.new('ShaderNodeMath');mm.operation='MULTIPLY_ADD';mm.inputs[1].default_value=.55;L.new(mx.outputs[0],mm.inputs[0])
    m3=N.new('ShaderNodeMath');m3.operation='MULTIPLY';m3.inputs[1].default_value=.45;L.new(n.outputs['Fac'],m3.inputs[0]);L.new(m3.outputs[0],mm.inputs[2])
    L.new(mm.outputs[0],r.inputs[0]);L.new(r.outputs[0],B.inputs['Base Color'])
    w2=N.new('ShaderNodeTexNoise');w2.inputs['Scale'].default_value=3.2;w2.inputs['Detail'].default_value=2;L.new(c.outputs[0],w2.inputs[0])
    b1=bump(N,L,w2.outputs['Fac'],B,.5,.03);bump(N,L,mx.outputs[0],B,.35,.0015,b1);return m
SOFA=linen((.66,.545,.46),'sofa')
def wood():
    m,N,L,B=mat('floor');c=coords(N,L,(1,1,1))
    # planks run toward the viewer
    rot=N.new('ShaderNodeMapping');rot.inputs['Rotation'].default_value=(0,0,math.pi/2);L.new(c.outputs[0],rot.inputs[0])
    br=N.new('ShaderNodeTexBrick');br.offset=.37;br.inputs['Scale'].default_value=1;br.inputs['Brick Width'].default_value=1.9;br.inputs['Row Height'].default_value=.16;br.inputs['Mortar Size'].default_value=.0016;br.inputs['Mortar Smooth'].default_value=.3
    br.inputs['Color1'].default_value=(0,0,0,1);br.inputs['Color2'].default_value=(1,1,1,1);br.inputs['Mortar'].default_value=(.5,.5,.5,1);L.new(rot.outputs[0],br.inputs[0])
    st=N.new('ShaderNodeMapping');st.inputs['Scale'].default_value=(26,1.3,1);L.new(c.outputs[0],st.inputs[0])
    ofs=N.new('ShaderNodeVectorMath');ofs.operation='MULTIPLY_ADD';ofs.inputs[1].default_value=(37,19,11);L.new(br.outputs['Color'],ofs.inputs[0]);L.new(st.outputs[0],ofs.inputs[2])
    g=N.new('ShaderNodeTexNoise');g.inputs['Scale'].default_value=1.4;g.inputs['Detail'].default_value=9;g.inputs['Roughness'].default_value=.62;g.inputs['Distortion'].default_value=.7;L.new(ofs.outputs[0],g.inputs[0])
    r=ramp(N,(.17,.095,.052),(.47,.31,.19),.3,.72);L.new(g.outputs['Fac'],r.inputs[0])
    hs=N.new('ShaderNodeHueSaturation');vr=N.new('ShaderNodeMapRange');vr.inputs['To Min'].default_value=.78;vr.inputs['To Max'].default_value=1.2;L.new(br.outputs['Color'],vr.inputs[0]);L.new(vr.outputs[0],hs.inputs['Value']);L.new(r.outputs[0],hs.inputs['Color'])
    mxx=N.new('ShaderNodeMixRGB');mxx.blend_type='MIX';mxx.inputs[2].default_value=(.05,.028,.016,1);L.new(br.outputs['Fac'],mxx.inputs[0]);L.new(hs.outputs[0],mxx.inputs[1]);L.new(mxx.outputs[0],B.inputs['Base Color'])
    B.inputs['Roughness'].default_value=.38;B.inputs['Specular IOR Level'].default_value=.4
    b=bump(N,L,g.outputs['Fac'],B,.12,.002);inv=N.new('ShaderNodeMath');inv.operation='SUBTRACT';inv.inputs[0].default_value=1;L.new(br.outputs['Fac'],inv.inputs[1]);bump(N,L,inv.outputs[0],B,.6,.002,b);return m
def rugm():
    m,N,L,B=mat('rug');c=coords(N,L,(1,1,1));B.inputs['Roughness'].default_value=1;B.inputs['Specular IOR Level'].default_value=.05
    br=N.new('ShaderNodeTexBrick');br.inputs['Scale'].default_value=1;br.inputs['Brick Width'].default_value=.026;br.inputs['Row Height'].default_value=.0105;br.inputs['Mortar Size'].default_value=.0016;br.inputs['Mortar Smooth'].default_value=1
    br.inputs['Color1'].default_value=(.62,.47,.32,1);br.inputs['Color2'].default_value=(.53,.39,.26,1);br.inputs['Mortar'].default_value=(.40,.29,.19,1);L.new(c.outputs[0],br.inputs[0])
    n=N.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=3;n.inputs['Detail'].default_value=8;L.new(c.outputs[0],n.inputs[0])
    mx=N.new('ShaderNodeMixRGB');mx.blend_type='MULTIPLY';mx.inputs[0].default_value=.6;r=ramp(N,(.65,.62,.6),(1.15,1.12,1.1),.3,.7);L.new(n.outputs['Fac'],r.inputs[0]);L.new(br.outputs['Color'],mx.inputs[1]);L.new(r.outputs[0],mx.inputs[2]);L.new(mx.outputs[0],B.inputs['Base Color'])
    inv=N.new('ShaderNodeMath');inv.operation='SUBTRACT';inv.inputs[0].default_value=1;L.new(br.outputs['Fac'],inv.inputs[1]);bump(N,L,inv.outputs[0],B,1,.006);return m
def flat(col,name,rough=.8):
    m,N,L,B=mat(name);B.inputs['Base Color'].default_value=(*col,1);B.inputs['Roughness'].default_value=rough;return m
def bw():
    m,N,L,B=mat('photo');N.remove(B);im=N.new('ShaderNodeTexImage');im.image=bpy.data.images.load('/home/claude/room/dusk.png');e=N.new('ShaderNodeEmission');e.inputs['Strength'].default_value=2.2;L.new(im.outputs[0],e.inputs[0]);L.new(e.outputs[0],N['Material Output'].inputs[0]);return m
# ---- geometry. X right, Y away from the camera, Z up
D=6.0
floor=box(-6,7,-1,9,-.05,0,wood())
# photo as the back wall: lights the floor and is reflected in it
def px(x,y,d):return ((x-CX)/F*d,d,EYE-(y-HY)/F*d)
me=bpy.data.meshes.new('bw');vs=[px(0,724,D),px(2172,724,D),px(2172,0,D),px(0,0,D)];me.from_pydata(vs,[],[(0,1,2,3)]);uv=me.uv_layers.new();
for i,c in enumerate([(0,0),(1,0),(1,1),(0,1)]):uv.data[i].uv=c
o=link(bpy.data.objects.new('bw',me));me.materials.append(bw());o.visible_camera=False
# rug under the table
box(-1.25,2.75,1.0,5.15,0,.014,rugm(),r=.006,seg=3)
# sofa running toward the viewer
XR=-1.487
box(-3.6,XR,.6,4.95,.27,.455,SOFA,r=.055,seg=10)      # seat cushion
box(-3.6,XR-.035,.6,4.95,.07,.268,SOFA,r=.02,seg=5)
box(-3.6,-1.572,4.88,5.12,.07,.62,SOFA,r=.05,seg=8)   # base
for y in (4.7,3.2,1.6):box(XR-.16,XR-.11,y-.025,y+.025,0,.075,flat((.05,.03,.02),'leg',.4),r=.004)
# ---- chunky knit throw, stitch by stitch
import random
random.seed(5)
def woolm():
    m,N,L,B=mat('wool');c=coords(N,L,(1,1,1));B.inputs['Roughness'].default_value=1;B.inputs['Sheen Weight'].default_value=.6;B.inputs['Specular IOR Level'].default_value=.05
    n=N.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=90;n.inputs['Detail'].default_value=6;L.new(c.outputs[0],n.inputs[0])
    r=ramp(N,(.62,.475,.36),(.99,.82,.67),.3,.7);L.new(n.outputs['Fac'],r.inputs[0]);L.new(r.outputs[0],B.inputs['Base Color'])
    w=N.new('ShaderNodeTexWave');w.inputs['Scale'].default_value=55;w.inputs['Distortion'].default_value=5;L.new(c.outputs[0],w.inputs[0])
    bump(N,L,n.outputs['Fac'],B,.8,.006,bump(N,L,w.outputs['Fac'],B,.5,.004));return m
WOOL=woolm()
bpy.ops.mesh.primitive_uv_sphere_add(segments=20,ring_count=12,radius=1);ball=bpy.context.object
for p in ball.data.polygons:p.use_smooth=True
ball.data.materials.append(WOOL);bm=ball.data;bpy.data.objects.remove(ball)
def sm(a,b,x):
    t=max(0,min(1,(x-a)/(b-a)));return t*t*(3-2*t)
def hem(x):return 3.42+.07*math.sin(x*5.1+.6)+.035*math.sin(x*13)
def hgt(x,y):
    e=min((y-hem(x))/.42,(x+2.82)/.25,(-1.60-x)/.2);e=max(0,min(1,e))
    f=.045*math.sin(9*(y+.33*x)+1.3*math.sin(2.1*x))+.022*math.sin(17*(y-.2*x)+2)
    return .462+(.105*e**.55+f*e)
P=.050;Q=.034
for a in range(-6,42):
    for b in range(-4,48):
        # braids run across the sofa, slightly slanted
        u=-2.95+b*Q+(a%2)*.5*Q;v=3.2+a*P*.5*2
        for side in (-1,1):
            x=u;y=v+side*P*.25+.16*(u+2.2)+.05*math.sin(3*u)
            if not(-2.78<x<-1.61 and hem(x)<y<4.5):continue
            z=hgt(x,y);e=.01
            nx=Vector((-(hgt(x+e,y)-hgt(x-e,y))/(2*e),-(hgt(x,y+e)-hgt(x,y-e))/(2*e),1)).normalized()
            ang=side*math.radians(33)+.16+random.uniform(-.1,.1)
            t=Vector((math.cos(ang),math.sin(ang),0));t=(t-nx*t.dot(nx)).normalized();bt=nx.cross(t)
            from mathutils import Matrix
            R=Matrix((t,bt,nx)).transposed().to_4x4()
            k=random.uniform(.92,1.1)
            o=link(bpy.data.objects.new('k',bm));o.matrix_world=Matrix.Translation((x,y,z+random.uniform(-.003,.003)))@R@Matrix.Diagonal((.0325*k,.0155*k,.0175*k,1))
box(-2.72,-1.70,3.65,4.5,.45,.468,WOOL)
# ---- lights
def area(loc,rot,sx,sy,p,col,vis=False):
    l=bpy.data.lights.new('a','AREA');l.shape='RECTANGLE';l.size=sx;l.size_y=sy;l.energy=p;l.color=col;o=link(bpy.data.objects.new('a',l));o.location=loc;o.rotation_euler=rot;o.visible_camera=False;o.visible_glossy=vis;return o
area((-.05,5.7,.45),(math.radians(78),0,math.pi*0),2.2,.4,38,(1,.45,.16),True)
bpy.data.objects[-1].rotation_euler=(math.radians(-80),0,0)
area((.6,2.6,3.0),(0,0,0),5,4.5,96,(1,.80,.62))
area((2.9,5.6,1.7),(math.radians(-55),0,0),1.6,.4,22,(1,.70,.42))
w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.9,.75,.62,1);w.node_tree.nodes['Background'].inputs[1].default_value=.16
# ---- camera
cam=bpy.data.cameras.new('c');co=link(bpy.data.objects.new('c',cam));S.camera=co;co.location=(0,0,EYE);co.rotation_euler=(math.pi/2,0,0)
cam.sensor_width=36;cam.sensor_fit='HORIZONTAL';cam.lens=F/W*36;cam.shift_y=-((Y0+H/2)-HY)/W
S.render.engine='CYCLES';C=S.cycles;C.device='CPU';C.samples=SAMP;C.use_denoising=True;C.max_bounces=5
S.render.resolution_x=W;S.render.resolution_y=H;S.render.resolution_percentage=SCALE
S.view_settings.view_transform='Standard';S.render.filepath=OUT;S.render.image_settings.file_format='PNG'
bpy.ops.render.render(write_still=True)
