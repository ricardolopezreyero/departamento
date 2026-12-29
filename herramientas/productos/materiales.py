import bpy,json,numpy as np,math
from mathutils import Matrix
def hexl(h):
    c=[int(h[i:i+2],16)/255 for i in (1,3,5)]; return tuple(v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4 for v in c)
class N:   # nodos con poca letra
    def __init__(s,nombre):
        s.m=bpy.data.materials.new(nombre); s.m.use_nodes=True; s.t=s.m.node_tree; s.t.nodes.clear(); s.out=s.n('ShaderNodeOutputMaterial')
    def n(s,tipo,ent={},**p):
        x=s.t.nodes.new(tipo)
        for k,v in p.items(): setattr(x,k,v)
        for k,v in ent.items():
            i=x.inputs[k]
            if hasattr(v,'bl_idname') and v.bl_idname.startswith('ShaderNode'): v=v.outputs[0]
            if isinstance(v,bpy.types.NodeSocket): s.t.links.new(v,i)
            else: i.default_value=v
        return x
    def fin(s,sh,vol=None):
        s.t.links.new(sh.outputs[0] if hasattr(sh,'outputs') else sh,s.out.inputs[0]); return s.m
    def mate(s,op,a,b=0.,c=None):
        x=s.t.nodes.new('ShaderNodeMath'); x.operation=op
        for i,v in enumerate((a,b,c)):
            if v is None: continue
            if hasattr(v,'outputs'): v=v.outputs[0]
            if isinstance(v,bpy.types.NodeSocket): s.t.links.new(v,x.inputs[i])
            else: x.inputs[i].default_value=v
        return x.outputs[0]
    def mix(s,f,a,b,modo='MIX'):
        x=s.t.nodes.new('ShaderNodeMix'); x.data_type='RGBA'; x.blend_type=modo; x.clamp_factor=True
        for i,v in ((0,f),(6,a),(7,b)):
            if hasattr(v,'outputs'): v=v.outputs[0]
            if isinstance(v,bpy.types.NodeSocket): s.t.links.new(v,x.inputs[i])
            else: x.inputs[i].default_value=(*v,1) if isinstance(v,tuple) and len(v)==3 else v
        return x.outputs[2]
    def ruido(s,v,esc,det=4,rug=.55,dim='3D'):
        return s.n('ShaderNodeTexNoise',{'Vector':v,'Scale':esc,'Detail':det,'Roughness':rug}).outputs[0]
    def rampa(s,f,a,b): return s.n('ShaderNodeMapRange',{'Value':f,'From Min':a,'From Max':b},clamp=True,interpolation_type='SMOOTHSTEP').outputs[0]
    def pbr(s,col,rug=.5,met=0.,bump=None,dist=.01,fuerza=1.,**e):
        d={'Base Color':(*col,1) if isinstance(col,tuple) and len(col)==3 else col,'Roughness':rug,'Metallic':met}
        if bump is not None: d['Normal']=s.n('ShaderNodeBump',{'Height':bump,'Distance':dist,'Strength':fuerza})
        d.update(e); return s.n('ShaderNodeBsdfPrincipled',d)
def materiales(P,luz=6.):
    M={}
    for k,v in P.items():
        col,rug,met=hexl(v[0]),v[1],v[2]; mx=max(col); tope=.60 if k in('cantera','muro','adoquin','exterior','basalto','concreto','losa') else .74; col=tuple(c*min(1,tope/mx) for c in col); ex=v[3] if len(v)>3 else {}; m=N(k); mundo=m.n('ShaderNodeNewGeometry').outputs['Position']
        if k in('ladrillo','ladrilloSuelto'):
            h=m.n('ShaderNodeAttribute',attribute_name='hil').outputs['Vector']; q=m.n('ShaderNodeAttribute',attribute_name='hilw').outputs['Vector']
            b=m.n('ShaderNodeTexBrick',{'Vector':h,'Color1':(0,0,0,1),'Color2':(1,1,1,1),'Mortar':(.5,.5,.5,1),'Scale':1,'Mortar Size':.0052 if k=='ladrillo' else 0,'Mortar Smooth':.25,'Bias':0,'Brick Width':.25,'Row Height':.07},offset=.5)
            az=b.outputs['Color']; fac=b.outputs['Fac']
            r=m.n('ShaderNodeValToRGB',{'Fac':az}); e=r.color_ramp.elements; e[0].color=(.23,.115,.058,1); e[1].color=(.52,.325,.175,1); 
            for p,c in((.12,(.33,.18,.092,1)),(.5,(.41,.235,.122,1)),(.85,(.465,.28,.15,1))): x=e.new(p); x.color=c
            n1=m.ruido(mundo,26,5,.6); n2=m.ruido(mundo,.35,3); n3=m.ruido(mundo,240,3,.6)
            c=m.mix(.55,r,m.mix(n1,(.45,.45,.45),(1.45,1.45,1.45)),'MULTIPLY'); c=m.mix(fac,c,(.36,.295,.215)); c=m.mix(.30,c,m.mix(n2,(.55,.55,.55),(1.4,1.36,1.3)),'MULTIPLY')
            alt=m.mate('ADD',m.mate('MULTIPLY',fac,-1.),m.mate('ADD',m.mate('MULTIPLY',n3,.16),m.mate('MULTIPLY',az,.18)))
            M[k]=m.fin(m.pbr(c,.88,0,alt,.007,.9,**{'Specular IOR Level':.35})); continue
        if k in('vidrio','barandal'):
            fr=m.n('ShaderNodeFresnel',{'IOR':1.52}); tr=m.n('ShaderNodeBsdfTransparent',{'Color':(.80,.87,.86,1) if k=='vidrio' else (.93,.97,.96,1)}); gl=m.n('ShaderNodeBsdfGlossy',{'Color':(1,1,1,1),'Roughness':.004,'Normal':m.n('ShaderNodeBump',{'Height':m.ruido(mundo,.9,1),'Distance':.004,'Strength':.25})})
            f=m.mate('MULTIPLY',fr,1.9); x=m.n('ShaderNodeMixShader',{0:f}); m.t.links.new(tr.outputs[0],x.inputs[1]); m.t.links.new(gl.outputs[0],x.inputs[2]); M[k]=m.fin(x); continue
        if k in('agua','espejoAgua'):
            bp=m.ruido(mundo,5,3,.5); g=m.pbr((.30,.62,.66) if k=='agua' else (.10,.20,.21),.02,0,bp,.02,.35,**{'Transmission Weight':.92 if k=='agua' else .6,'IOR':1.33}); lp=m.n('ShaderNodeLightPath'); tr=m.n('ShaderNodeBsdfTransparent',{'Color':(.75,.92,.94,1)}); x=m.n('ShaderNodeMixShader',{0:lp.outputs['Is Shadow Ray']}); m.t.links.new(g.outputs[0],x.inputs[1]); m.t.links.new(tr.outputs[0],x.inputs[2]); M[k]=m.fin(x); continue
        if 'emissive' in ex and k.startswith(('luz','ledM','ventanaLuz')):
            M[k]=m.fin(m.n('ShaderNodeEmission',{'Color':(*({'luz':(1,.60,.27),'luzNeutra':(1,.86,.70)}.get(k,hexl(ex['emissive']))),1),'Strength':luz if k in('luz','luzNeutra') else luz*.25})); continue
        if k.startswith(('hoja','julieta','fronda')):
            M[k]=hoja(m,col,mundo); continue
        madera=k in('madera','duelaCeramica','deck','plafonMadera','nogal','roble','pergola','celosia','tronco')
        if madera:
            l=m.n('ShaderNodeAttribute',attribute_name='len').outputs['Vector']; w=m.n('ShaderNodeAttribute',attribute_name='lenw').outputs['Fac']
            s_=m.n('ShaderNodeVectorMath',{0:l,1:(1.2,26.,26.)},operation='MULTIPLY').outputs[0]; s_=m.n('ShaderNodeVectorMath',{0:s_,1:m.n('ShaderNodeCombineXYZ',{'X':m.mate('MULTIPLY',w,3.17),'Y':w,'Z':w}).outputs[0]},operation='ADD').outputs[0]
            a=m.ruido(s_,1.,6,.62); c=m.mix(m.rampa(a,.3,.72),tuple(v*.62 for v in col),tuple(min(1,v*1.16) for v in col)); alt=a
            if k in('madera','duelaCeramica','deck','plafonMadera'):
                A,G,J={'madera':(.12,1.6,.0006),'duelaCeramica':(.2,1.2,.002),'deck':(.14,2.4,.0055),'plafonMadera':(.06,2.4,.010)}[k]
                b=m.n('ShaderNodeTexBrick',{'Vector':l,'Color1':(0,0,0,1),'Color2':(1,1,1,1),'Mortar':(.5,.5,.5,1),'Scale':1,'Mortar Size':J*.6,'Mortar Smooth':0.1,'Brick Width':G,'Row Height':A},offset=.37)
                c=m.mix(.5,c,m.mix(b.outputs['Color'],(.6,.6,.6),(1.35,1.3,1.25)),'MULTIPLY'); c=m.mix(b.outputs['Fac'],c,(.02,.016,.012)); alt=m.mate('SUBTRACT',m.mate('MULTIPLY',a,.1),b.outputs['Fac'])
            M[k]=m.fin(m.pbr(c,max(.32,rug-.1),0,alt,.002,.5)); continue
        tex=ex.get('tex')
        if tex in('cantera','concreto','estuco','asfalto','llano') or k in('firme','basalto'):
            n1=m.ruido(mundo,3.2,8,.62); n2=m.ruido(mundo,.5,3); n3=m.ruido(mundo,95,3,.6); c=m.mix(.5,col,m.mix(n1,(.62,.61,.60),(1.36,1.36,1.36)),'MULTIPLY'); c=m.mix(.28,c,m.mix(n2,(.55,.54,.52),(1.4,1.4,1.4)),'MULTIPLY')
            M[k]=m.fin(m.pbr(c,rug,0,m.mate('ADD',n3,n1),.003,.35 if tex!='estuco' else .12)); continue
        if tex in('loseta','placa','terrazo','terrazo40'):
            u=m.n('ShaderNodeUVMap').outputs[0]; d={'loseta':(.4,.4),'placa':(.8,.4),'terrazo':(.8,.8),'terrazo40':(.4,.4)}[tex]
            if k=='adoquin': d=(.40,.20)
            b=m.n('ShaderNodeTexBrick',{'Vector':u,'Color1':(0,0,0,1),'Color2':(1,1,1,1),'Mortar':(.5,.5,.5,1),'Scale':1,'Mortar Size':.0022,'Mortar Smooth':.2,'Brick Width':d[0],'Row Height':d[1]},offset=.5 if k=='adoquin' else 0)
            v=m.n('ShaderNodeTexVoronoi',{'Vector':mundo,'Scale':70}); c=m.mix(.35,col,m.mix(b.outputs['Color'],(.72,.71,.69),(1.25,1.25,1.25)),'MULTIPLY'); c=m.mix(.18 if 'terr' in tex else .08,c,v.outputs['Color'],'OVERLAY'); c=m.mix(.35,c,m.mix(m.ruido(mundo,1.3,5),(.55,.54,.52),(1.42,1.42,1.42)),'MULTIPLY'); c=m.mix(b.outputs['Fac'],c,tuple(x*.42 for x in col))
            M[k]=m.fin(m.pbr(c,rug,0,m.mate('MULTIPLY',b.outputs['Fac'],-1.),.002,.6)); continue
        if k=='mosaico':
            u=m.n('ShaderNodeUVMap').outputs[0]; b=m.n('ShaderNodeTexBrick',{'Vector':u,'Color1':(.05,.27,.33,1),'Color2':(.16,.50,.55,1),'Mortar':(.55,.62,.62,1),'Scale':1,'Mortar Size':.0012,'Brick Width':.025,'Row Height':.025},offset=0); M[k]=m.fin(m.pbr(b.outputs['Color'],.15)); continue
        if k in('tele','pantalla'): M[k]=m.fin(m.pbr((.01,.011,.013),.12)); continue
        if k=='pasto':
            n1=m.ruido(mundo,1.1,5); n2=m.ruido(mundo,60,4,.7); c=m.mix(n1,(.075,.125,.030),(.17,.205,.06)); c=m.mix(.7,c,m.mix(n2,(.3,.3,.3),(1.6,1.6,1.6)),'MULTIPLY'); M[k]=m.fin(m.pbr(c,.95,0,n2,.05,.8,**{'Specular IOR Level':.15})); continue
        if tex in('tejido','lana') : M[k]=m.fin(m.pbr(col,.95,0,m.ruido(mundo,420,2),.001,.4,**{'Sheen Weight':.25})); continue
        if k.startswith('auto'): M[k]=m.fin(m.pbr(col,.22,.35,**{'Coat Weight':1.,'Coat Roughness':.03})); continue
        M[k]=m.fin(m.pbr(col,rug,met))
    m=N('arte'); g=m.n('ShaderNodeUVMap').outputs[0]; v=m.n('ShaderNodeTexVoronoi',{'Vector':g,'Scale':40}); M['arte']=m.fin(m.pbr(m.mix(.55,(.55,.43,.30),v.outputs['Color'],'OVERLAY'),.6)); M['panel']=M['pantalla'] if 'pantalla' in M else M['arte']; M['tele']=M['panel']
    for k,c in(('fronda1','#6F9C52'),('fronda2','#86B45C'),('fronda3','#A9C873'),('frondaSeca','#C9B56A')): M[k]=hoja(N(k),hexl(c),None)
    return M
def hoja(m,col,mundo):
    r=m.n('ShaderNodeObjectInfo').outputs['Random']; mundo=m.n('ShaderNodeNewGeometry').outputs['Position']; n=m.ruido(mundo,7,2); c=m.mix(n,tuple(v*.42 for v in col),tuple(v*1.0 for v in col)); c=m.mix(.35,c,m.mix(r,(.6,.7,.5),(1.35,1.2,1.1)),'MULTIPLY')
    a=m.pbr(c,.48,0,**{'Specular IOR Level':.35}); b=m.n('ShaderNodeBsdfTranslucent',{'Color':m.mix(.7,c,(1.7,1.9,.7),'MULTIPLY')}); x=m.n('ShaderNodeMixShader',{0:.36}); m.t.links.new(a.outputs[0],x.inputs[1]); m.t.links.new(b.outputs[0],x.inputs[2]); return m.fin(x)
CONV=Matrix(((1,0,0,0),(0,0,-1,0),(0,1,0,0),(0,0,0,1)))
def malla(nombre,pos,nor=None,uv=None,extra={}):
    n=len(pos); t=n//3; me=bpy.data.meshes.new(nombre); me.vertices.add(n); me.vertices.foreach_set('co',pos.astype('f4').ravel()); me.loops.add(n); me.loops.foreach_set('vertex_index',np.arange(n,dtype='i4')); me.polygons.add(t); me.polygons.foreach_set('loop_start',np.arange(0,n,3,dtype='i4'))
    if uv is not None: me.uv_layers.new(name='UVMap').data.foreach_set('uv',uv.astype('f4').ravel())
    for k,(tipo,v) in extra.items(): me.attributes.new(k,tipo,'POINT').data.foreach_set('vector' if tipo=='FLOAT_VECTOR' else 'value',v.astype('f4').ravel())
    me.update()
    if nor is not None: me.polygons.foreach_set('use_smooth',np.ones(t,dtype=bool)); me.normals_split_custom_set_from_vertices(nor)
    return me
def edificio(M,giro,niveles=None,sin=(),capas_no=('abierto',)):
    J=json.load(open('edificio.json')); B=np.memmap('edificio.bin',dtype='<f4',mode='r'); col=bpy.data.collections.new('Edificio'); bpy.context.scene.collection.children.link(col); cache={}; G=Matrix.Rotation(math.radians(giro),4,'Z')
    for nv,mat,capa,g,m in J['inst']:
        if capa in capas_no or mat in sin or (niveles and nv not in niveles) or mat not in M: continue
        if (g,mat) not in cache:
            a={k:np.array(B[o//4:o//4+s*c]).reshape(c,s) for k,(o,s,c) in J['geos'][g].items()}; p=a['position'][:,[0,2,1]]*[1,-1,1]; nn=a['normal'][:,[0,2,1]]*[1,-1,1]; ex={}
            if 'hilada' in a: h=a['hilada']; ex['hil']=('FLOAT_VECTOR',np.c_[h[:,0]+np.floor(h[:,2]*91)*.137,h[:,1],0*h[:,0]]); ex['hilw']=('FLOAT_VECTOR',np.c_[h[:,2:],0*h[:,0]])
            if 'leno' in a: h=a['leno']; ex['len']=('FLOAT_VECTOR',h[:,:3]); ex['lenw']=('FLOAT',h[:,3])
            me=malla(g+mat,p,nn,a.get('uv'),ex); me.materials.append(M[mat]); cache[(g,mat)]=me
        o=bpy.data.objects.new(f'{nv}.{mat}.{capa}',cache[(g,mat)]); W=Matrix([m[i::4] for i in range(4)]); o.matrix_world=G@CONV@W@CONV.inverted(); col.objects.link(o)
    return col,J
def motor(ancho,alto,muestras,pct=100):
    s=bpy.context.scene; s.render.engine='CYCLES'; p=bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type='METAL'; p.get_devices()
    for d in p.devices: d.use=d.type=='METAL'
    c=s.cycles; c.device='GPU'; c.samples=muestras; c.use_adaptive_sampling=True; c.adaptive_threshold=.012; c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'; c.max_bounces=9; c.diffuse_bounces=4; c.glossy_bounces=4; c.transparent_max_bounces=24; c.transmission_bounces=8; c.sample_clamp_indirect=6; c.caustics_reflective=False; c.caustics_refractive=False; c.blur_glossy=.4
    r=s.render; r.resolution_x=ancho; r.resolution_y=alto; r.resolution_percentage=pct; r.image_settings.file_format='PNG'; r.film_transparent=False; r.use_persistent_data=True; s.view_settings.view_transform='AgX'; s.view_settings.look='AgX - Medium High Contrast'
def cielo(elev,azim,fuerza=.12,sol=1.,aire=1.,polvo=1.4):
    w=bpy.data.worlds.new('Cielo'); bpy.context.scene.world=w; w.use_nodes=True; t=w.node_tree; t.nodes.clear(); s=t.nodes.new('ShaderNodeTexSky')
    try: s.sky_type='MULTIPLE_SCATTERING'
    except Exception as e: print('cielo',e)
    s.sun_elevation=math.radians(elev); s.sun_rotation=math.radians(azim); s.sun_intensity=sol; s.sun_size=math.radians(.6)
    for k,v in(('altitude',550),('air_density',aire),('aerosol_density',polvo)): 
        if hasattr(s,k): setattr(s,k,v)
    b=t.nodes.new('ShaderNodeBackground'); b.inputs[1].default_value=fuerza; o=t.nodes.new('ShaderNodeOutputWorld'); t.links.new(s.outputs[0],b.inputs[0]); t.links.new(b.outputs[0],o.inputs[0]); return t,s,b,o
def camara(de,a,mm=35,vertical=True,desvio=0.,f=None):
    from mathutils import Vector
    c=bpy.data.cameras.new('Cam'); o=bpy.data.objects.new('Cam',c); bpy.context.scene.collection.objects.link(o); bpy.context.scene.camera=o; de=Vector(de); a=Vector(a); d=a-de; c.lens=mm; c.sensor_width=36; c.clip_end=60000; c.clip_start=.05
    if vertical:   # como lente descentrable: las verticales quedan rectas
        h=Vector((d.x,d.y,0)); o.rotation_euler=h.to_track_quat('-Z','Y').to_euler(); c.shift_y=(d.z/h.length)*mm/36+desvio
    else: o.rotation_euler=d.to_track_quat('-Z','Y').to_euler()
    o.location=de; return o
