# A sealed clear plastic pouch: cloth simulation inflates two welded sheets, Cycles renders only its reflections (with alpha).
import bpy,math,sys,bmesh
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene
W,H,nx,ny=1.0,1.22,110,134
bm=bmesh.new();seal=.075;head=.13
def g(sgn):
    v=[[None]*(nx+1) for _ in range(ny+1)]
    for j in range(ny+1):
        for i in range(nx+1):v[j][i]=bm.verts.new((W*(i/nx-.5),H*(j/ny-.5),sgn*.004))
    return v
A,B=g(1),g(-1)
for j in range(ny):
    for i in range(nx):
        bm.faces.new((A[j][i],A[j][i+1],A[j+1][i+1],A[j+1][i]));bm.faces.new((B[j][i],B[j+1][i],B[j+1][i+1],B[j][i+1]))
for i in range(nx):bm.faces.new((A[0][i+1],A[0][i],B[0][i],B[0][i+1]));bm.faces.new((A[ny][i],A[ny][i+1],B[ny][i+1],B[ny][i]))
for j in range(ny):bm.faces.new((A[j][0],A[j+1][0],B[j+1][0],B[j][0]));bm.faces.new((A[j+1][nx],A[j][nx],B[j][nx],B[j+1][nx]))
me=bpy.data.meshes.new('bag');bm.to_mesh(me);o=bpy.data.objects.new('bag',me);S.collection.objects.link(o);bpy.context.view_layer.objects.active=o
for p in me.polygons:p.use_smooth=True
pin=o.vertex_groups.new(name='pin')
for v in me.vertices:
    if v.co.y>H/2-head*H*.62:pin.add([v.index],.35,'REPLACE')
c=o.modifiers.new('c','CLOTH').settings;c.quality=8;c.mass=.15;c.tension_stiffness=60;c.compression_stiffness=60;c.shear_stiffness=20;c.bending_stiffness=.02
c.use_pressure=True;c.uniform_pressure_force=1.5;c.effector_weights.gravity=0;c.shrink_min=-.03;c.air_damping=3
S.frame_end=60
for f in range(1,56):S.frame_set(f)
s=o.modifiers.new('s','SUBSURF');s.levels=1;s.render_levels=1
m=bpy.data.materials.new('p');m.use_nodes=True;N=m.node_tree.nodes;L=m.node_tree.links;N.remove(N['Principled BSDF'])
gl=N.new('ShaderNodeBsdfGlossy');gl.inputs['Roughness'].default_value=.10;tr=N.new('ShaderNodeBsdfTransparent');mx=N.new('ShaderNodeMixShader')
tc=N.new('ShaderNodeTexCoord');vo=N.new('ShaderNodeTexVoronoi');vo.feature='SMOOTH_F1';vo.inputs['Scale'].default_value=8.5;vo.inputs['Smoothness'].default_value=.55
ns=N.new('ShaderNodeTexNoise');ns.inputs['Scale'].default_value=3.4;ns.inputs['Detail'].default_value=.6;ns.inputs['Distortion'].default_value=.7
L.new(tc.outputs['Object'],ns.inputs[0]);ad=N.new('ShaderNodeVectorMath');ad.operation='MULTIPLY_ADD';ad.inputs[1].default_value=(.16,.16,.16);L.new(ns.outputs['Color'],ad.inputs[0]);L.new(tc.outputs['Object'],ad.inputs[2]);L.new(ad.outputs[0],vo.inputs[0])
b1=N.new('ShaderNodeBump');b1.inputs['Strength'].default_value=1;b1.inputs['Distance'].default_value=.0035;b1.invert=True;L.new(vo.outputs['Distance'],b1.inputs['Height'])
b2=N.new('ShaderNodeBump');b2.inputs['Strength'].default_value=1;b2.inputs['Distance'].default_value=.03;L.new(ns.outputs['Fac'],b2.inputs['Height']);L.new(b1.outputs[0],b2.inputs['Normal']);L.new(b2.outputs[0],gl.inputs['Normal'])
lw=N.new('ShaderNodeLayerWeight');lw.inputs['Blend'].default_value=.35;mr=N.new('ShaderNodeMapRange');mr.inputs['To Min'].default_value=.17;mr.inputs['To Max'].default_value=.8
L.new(lw.outputs['Facing'],mr.inputs[0]);L.new(mr.outputs[0],mx.inputs[0]);L.new(tr.outputs[0],mx.inputs[1]);L.new(gl.outputs[0],mx.inputs[2]);L.new(mx.outputs[0],N['Material Output'].inputs[0]);me.materials.append(m)
def area(loc,tgt,sx,sy,p,col):
    from mathutils import Vector
    l=bpy.data.lights.new('a','AREA');l.shape='RECTANGLE';l.size=sx;l.size_y=sy;l.energy=p;l.color=col;a=bpy.data.objects.new('a',l);S.collection.objects.link(a);a.location=loc;a.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
area((-1.6,1.5,2.2),(0,0,0),1.1,.35,70,(1,.93,.85));area((1.9,.4,1.8),(0,0,0),.3,1.6,45,(1,.82,.62));area((-.3,-2.2,1.6),(0,0,0),1.6,.25,28,(1,.9,.8));area((-.6,.9,2.6),(0,0,0),.55,.12,26,(1,.95,.9));area((.7,-.8,2.6),(0,0,0),.12,.6,20,(1,.9,.8));area((0,2.4,.9),(0,0,0),2,.2,30,(1,.7,.42))
w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.5,.42,.36,1);w.node_tree.nodes['Background'].inputs[1].default_value=.25
cam=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',cam);S.collection.objects.link(co);S.camera=co;co.location=(0,0,5);cam.type='ORTHO';cam.ortho_scale=1.3
S.render.engine='CYCLES';S.cycles.samples=int(sys.argv[1]);S.cycles.use_denoising=True;S.cycles.transparent_max_bounces=12;S.render.film_transparent=True
S.render.resolution_x=int(1000*1.1/1.3);S.render.resolution_y=1000;S.view_settings.view_transform='Standard';S.render.image_settings.color_mode='RGBA';S.render.filepath='/home/claude/bag/bag.png';bpy.ops.render.render(write_still=True)
