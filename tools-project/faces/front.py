"""Shape a stock head's face to a front portrait and paint the portrait straight onto it.
python front.py stock.glb out.glb person portrait.png face_landmarker.task"""
import json,struct,sys,cv2,numpy as np,mediapipe as mp
from mediapipe.tasks.python import vision,BaseOptions
src,out,who,pic=sys.argv[1:5]
TASK=sys.argv[5] if len(sys.argv)>5 else 'face_landmarker.task'
d=open(src,'rb').read(); n=struct.unpack('<I',d[12:16])[0]; j=json.loads(d[20:20+n]); b=bytearray(d[28+n:])
KIND={5121:np.uint8,5123:np.uint16,5125:np.uint32,5126:np.float32}; W={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
def span(i):
    a=j['accessors'][i]; v=j['bufferViews'][a['bufferView']]; return v.get('byteOffset',0)+a.get('byteOffset',0),a['count'],W[a['type']],KIND[a['componentType']]
def read(i):
    at,c,w,k=span(i); return np.frombuffer(bytes(b),k,c*w,at).reshape(-1,w).copy()
def put(i,arr):
    at,c,w,k=span(i); raw=np.asarray(arr,k).tobytes(); b[at:at+len(raw)]=raw
    a=j['accessors'][i]
    if 'min' in a: a['min']=arr.min(0).tolist(); a['max']=arr.max(0).tolist()
def part(name): return j['meshes'][next(x for x in j['nodes'] if x.get('name')==who+name)['mesh']]['primitives'][0]
def image(prim):
    t=j['textures'][j['materials'][prim['material']]['pbrMetallicRoughness']['baseColorTexture']['index']]
    s=t.get('source',t.get('extensions',{}).get('EXT_texture_webp',{}).get('source'))
    im=j['images'][s]; v=j['bufferViews'][im['bufferView']]; at=v.get('byteOffset',0)
    return im,v,cv2.imdecode(np.frombuffer(bytes(b[at:at+v['byteLength']]),np.uint8),1)
P={}
for name in ('Head','Eyes','Mouth'):
    pr=part(name); P[name]=dict(pr=pr,pos=read(pr['attributes']['POSITION']).astype(float),uv=read(pr['attributes']['TEXCOORD_0']).astype(float),
        tri=read(pr['indices']).astype(int).reshape(-1,3),nor=read(pr['attributes']['NORMAL']).astype(float))
H=P['Head']; im,view,atlas=image(H['pr']); eyetex=image(P['Eyes']['pr'])[2]
S=1024
balls=P['Eyes']['pos'][:,2]<P['Eyes']['pos'][:,2].min()+.03
ec=(P['Eyes']['pos'][balls].min(0)+P['Eyes']['pos'][balls].max(0))/2
scale=S/.27; cy=ec[1]-.022
def screen(p): return np.stack([S/2-p[...,0]*scale, S/2-(p[...,1]-cy)*scale],-1)
def fill(pts):
    """pixels inside a 2D triangle and their weights"""
    x0,y0=np.floor(pts.min(0)).astype(int); x1,y1=np.ceil(pts.max(0)).astype(int)
    if x1<x0 or y1<y0: return None
    xs,ys=np.meshgrid(np.arange(x0,x1+1),np.arange(y0,y1+1))
    a,bb,c=pts; den=(bb[1]-c[1])*(a[0]-c[0])+(c[0]-bb[0])*(a[1]-c[1])
    if abs(den)<1e-9: return None
    u=((bb[1]-c[1])*(xs-c[0])+(c[0]-bb[0])*(ys-c[1]))/den; v=((c[1]-a[1])*(xs-c[0])+(a[0]-c[0])*(ys-c[1]))/den; w=1-u-v
    m=(u>=-.002)&(v>=-.002)&(w>=-.002)
    return xs[m],ys[m],np.stack([u[m],v[m],w[m]],1)
def render():
    img=np.full((S,S,3),(150,145,140),np.uint8); z=np.full((S,S),1e9)
    for name,tex in (('Head',atlas),('Eyes',eyetex)):
        g=P[name]; sc=screen(g['pos']); h,w=tex.shape[:2]
        for t in g['tri']:
            r=fill(sc[t])
            if r is None: continue
            xs,ys,bw=r; ok=(xs>=0)&(ys>=0)&(xs<S)&(ys<S); xs,ys,bw=xs[ok],ys[ok],bw[ok]
            depth=bw@g['pos'][t,2]; near=depth<z[ys,xs]; xs,ys,bw,depth=xs[near],ys[near],bw[near],depth[near]
            z[ys,xs]=depth; uv=bw@g['uv'][t]; light=np.clip(.55+.45*(-(bw@g['nor'][t,2])),.4,1)
            img[ys,xs]=np.clip(tex[np.clip((uv[:,1]*h).astype(int),0,h-1),np.clip((uv[:,0]*w).astype(int),0,w-1)]*light[:,None]*1.1,0,255)
    return img
det=vision.FaceLandmarker.create_from_options(vision.FaceLandmarkerOptions(base_options=BaseOptions(model_asset_path=TASK),min_face_detection_confidence=.2,min_face_presence_confidence=.2))
def marks(a):
    r=det.detect(mp.Image(image_format=mp.ImageFormat.SRGB,data=cv2.cvtColor(a,cv2.COLOR_BGR2RGB).copy()))
    assert r.face_landmarks,'no face found'
    return np.array([[p.x*a.shape[1],p.y*a.shape[0]] for p in r.face_landmarks[0]])
shot=render(); cv2.imwrite(out+'.stock.png',shot)
photo=cv2.imread(pic); A=marks(shot)[:468]; B=marks(photo)[:468]
# Size and place the portrait over the stock face by its eyes and mouth.
keys=[33,133,362,263,61,291,168,152]
M,_=cv2.estimateAffinePartial2D(B[keys].astype(np.float32),A[keys].astype(np.float32),method=cv2.LMEDS)
T=B@M[:,:2].T+M[:,2]
OVAL=[10,338,297,332,284,251,389,356,454,323,361,288,397,365,379,378,400,377,152,148,176,149,150,136,172,58,132,93,234,127,162,21,54,103,67,109]
mid=A.mean(0)
ring=np.array([mid+360*np.array([np.cos(t),np.sin(t)]) for t in np.linspace(0,2*np.pi,40,endpoint=False)])
C=np.vstack([A,ring]); D=np.vstack([T-A,np.zeros((len(ring),2))])
def K(p,q):
    r=np.linalg.norm(p[:,None]-q[None],axis=2)/S
    return r*r*np.log(r+1e-9)
N=len(C); Q=np.hstack([np.ones((N,1)),C/S])
soft_=np.full(N,3e-4)
soft_[[33,246,161,160,159,158,157,173,133,155,154,153,145,144,163,7,362,398,384,385,386,387,388,466,263,249,390,373,374,380,381,382,61,291,0,17]]=1e-5
sys_=np.block([[K(C,C)+np.diag(soft_),Q],[Q.T,np.zeros((3,3))]])
coef=np.linalg.solve(sys_,np.vstack([D,np.zeros((3,2))]))
def shift(p): return K(p,C)@coef[:N]+np.hstack([np.ones((len(p),1)),p/S])@coef[N:]
def moved(pos):
    w=np.clip((ec[2]+.085-pos[:,2])/.06,0,1)
    s=shift(screen(pos))*w[:,None]/scale
    q=pos.copy(); q[:,0]-=s[:,0]; q[:,1]-=s[:,1]; return q
H['pos']=moved(H['pos']); P['Mouth']['pos']=moved(P['Mouth']['pos'])
E=P['Eyes']['pos']
for side in (balls&(E[:,0]<ec[0]),balls&(E[:,0]>=ec[0])):
    c=(E[side].min(0)+E[side].max(0))/2; E[side]+=moved(c[None])[0]-c
for name in P: put(P[name]['pr']['attributes']['POSITION'],P[name]['pos'].astype(np.float32))
# Paint: each texel of the front of the face takes the portrait's colour at the place it is seen from the front.
size=atlas.shape[0]; world=np.zeros((size,size,3),np.float32); facing=np.zeros((size,size),np.float32); used=np.zeros((size,size),bool)
for t in H['tri']:
    r=fill(H['uv'][t]*size)
    if r is None: continue
    xs,ys,bw=r; ok=(xs>=0)&(ys>=0)&(xs<size)&(ys<size); xs,ys,bw=xs[ok],ys[ok],bw[ok]
    world[ys,xs]=bw@H['pos'][t]; facing[ys,xs]=-(bw@H['nor'][t,2]); used[ys,xs]=True
sc=screen(world.astype(float)); inv=cv2.invertAffineTransform(M)
at=(sc@inv[:,:2].T+inv[:,2]).astype(np.float32)
# Studio light left in the portrait would be lit a second time by the game: even its broad light and shade.
# Camera highlights on nose and cheeks are painted out before anything else.
ph=photo.shape[0]; grey=cv2.cvtColor(photo,cv2.COLOR_BGR2LAB)[...,0]
spot=((grey.astype(int)-cv2.medianBlur(grey,(ph//24)|1)>7)&(photo[...,2].astype(int)-photo[...,0]>15)).astype(np.uint8)*255
for ids in ([33,246,161,160,159,158,157,173,133,155,154,153,145,144,163,7],[362,398,384,385,386,387,388,466,263,249,390,373,374,380,381,382],[61,185,40,39,37,0,267,269,270,409,291,375,321,405,314,17,84,181,91,146]):
    keep=np.zeros_like(spot); cv2.fillPoly(keep,[B[ids].astype(np.int32)],255); spot[cv2.dilate(keep,np.ones((ph//80,)*2,np.uint8))>0]=0
photo=cv2.inpaint(photo,cv2.dilate(spot,np.ones((ph//150,)*2,np.uint8)),ph//100,cv2.INPAINT_TELEA)
lab=cv2.cvtColor(photo,cv2.COLOR_BGR2LAB).astype(np.float32); L=lab[...,0]
m=((photo[...,2].astype(int)-photo[...,0]>30)&(L>90)).astype(np.float32)
# Highlights are pale, so they fall out of the skin colour: close over them, or they stay as white patches.
m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(photo.shape[0]//12,)*2)); sig=photo.shape[0]/28
base=cv2.GaussianBlur(L*m,(0,0),sig)/np.maximum(cv2.GaussianBlur(m,(0,0),sig),.05)
fine=L-cv2.GaussianBlur(L,(0,0),5); broad=L-fine-base; fine=np.minimum(fine,3); broad=np.where(broad>0,broad*.3,broad)
lab[...,0]=np.clip(L+m*(np.median(L[m>0])*.35+base*.65+broad*.8+fine*1.35-L),0,255)
shine=np.clip(broad/14+fine/10,0,1)*m
for c in (1,2): lab[...,c]+=(np.median(lab[...,c][m>0])-lab[...,c])*np.maximum(shine,.35*m)
even=cv2.cvtColor(lab.astype(np.uint8),cv2.COLOR_LAB2BGR)
# Brows, eyes and lips keep the portrait's own colour.
own=np.zeros(photo.shape[:2],np.float32)
for ids in ([70,63,105,66,107,55,65,52,53,46],[300,293,334,296,336,285,295,282,283,276],[33,246,161,160,159,158,157,173,133,155,154,153,145,144,163,7],[362,398,384,385,386,387,388,466,263,249,390,373,374,380,381,382],[61,185,40,39,37,0,267,269,270,409,291,375,321,405,314,17,84,181,91,146]):
    cv2.fillPoly(own,[B[ids].astype(np.int32)],1.0)
own=cv2.GaussianBlur(cv2.dilate(own,np.ones((ph//70,)*2,np.uint8)),(0,0),ph/250)[...,None]
even=(even*(1-own)+photo*own).astype(np.uint8)
sample=cv2.remap(even,at[...,0],at[...,1],cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
oval=np.zeros(photo.shape[:2],np.float32); pts=B[OVAL].copy(); top=pts[:,1]<B[[70,300],1].mean()
pts[top,1]-=(B[152,1]-B[10,1])*.1
cv2.fillPoly(oval,[pts.astype(np.int32)],1.0)
oval=cv2.GaussianBlur(cv2.erode(oval,np.ones((9,9),np.uint8)),(0,0),photo.shape[0]/90)
inside=cv2.remap(oval,at[...,0],at[...,1],cv2.INTER_LINEAR)
front=np.clip((facing-.34)/.4,0,1)*(world[...,2]<ec[2]+.07)
# One clean hairline, high in the middle and coming down at the temples.
tall=T[152,1]-T[10,1]; half=abs(T[356,0]-T[127,0])/2
line=T[10,1]-.11*tall+.3*tall*np.clip(np.abs(sc[...,0]-(T[356,0]+T[127,0])/2)/half,0,1.3)**3
crown=(used&(sc[...,1]<line)&(world[...,2]<ec[2]+.1)).astype(np.float32)
# The portrait's own hair above the brows counts as hair too.
darkphoto=(sample.astype(np.float32).mean(2)<75)&(sc[...,1]<T[[70,105,334,300],1].min()-.04*tall)&used&(world[...,2]<ec[2]+.1)
crown=np.maximum(crown,cv2.morphologyEx(darkphoto.astype(np.float32),cv2.MORPH_CLOSE,np.ones((9,9),np.uint8)))
back=used&(world[...,2]>ec[2]+.088)&(world[...,1]>ec[1]-.04)&~((np.hypot((np.mgrid[0:size,0:size][1]*(1100/size)-243)/85,(np.mgrid[0:size,0:size][0]*(1100/size)-392)/98)<1)|(np.hypot((np.mgrid[0:size,0:size][1]*(1100/size)-852)/85,(np.mgrid[0:size,0:size][0]*(1100/size)-392)/98)<1))
crown=np.maximum(crown,back.astype(np.float32))
crown=cv2.GaussianBlur(crown,(0,0),size/250)
# The two halves of the head meet at the top of the map: no stripe of skin is left between their hair.
closed=cv2.morphologyEx(crown,cv2.MORPH_CLOSE,np.ones((1,size//8),np.uint8))
crown=np.where(np.arange(size)[:,None]<size*.18,np.maximum(crown,closed),crown).astype(np.float32)
weight=(inside*front*used*(1-crown)).astype(np.float32)
# The rest of the skin takes the portrait's tone.
skin=(atlas[...,2].astype(int)-atlas[...,0])>30
core=weight>.95
# The face is as light as the cast's own head, so that it matches that body's arms and neck.
lit=np.median(atlas[core&skin],0).mean()/max(np.median(sample[core&skin],0).mean(),1)
sample=np.clip(sample*np.clip(lit,.92,1.3),0,255).astype(np.uint8)
ratio=np.median(sample[core&skin],0)/np.maximum(np.median(atlas[core&skin],0),1)
# Outside the portrait: one plain skin tone with the stock painting's fine grain, so no old shading shows.
tone=np.median(sample[core&skin],0)
grain=atlas.astype(np.float32)-cv2.GaussianBlur(atlas,(0,0),size/500).astype(np.float32)
yy,xx=np.mgrid[0:size,0:size]*(1100/size)
ears=((np.hypot((xx-243)/85,(yy-392)/98)<1)|(np.hypot((xx-852)/85,(yy-392)/98)<1))
bare=cv2.GaussianBlur((skin&~ears&(atlas.mean(2)>85)).astype(np.float32),(0,0),size/300)[...,None]
# A woman's long side hair is painted on the head mesh: nothing is flattened into skin there.
locks=who in ('mum','nurse')
if locks: bare*=0
# Dark paint on the lower front of the face is stock shading or a mark, never hair.
lowface=used&(world[...,2]<ec[2]+.06)&(sc[...,1]>T[[70,105,334,300],1].max())&(np.abs(sc[...,0]-(T[356,0]+T[127,0])/2)<.8*half)
stockhair=(atlas.astype(np.float32).mean(2)<82)&~lowface
skin&=~stockhair
bare*=(~stockhair)[...,None]
tinted=np.clip(atlas*ratio,0,255)
rest=np.where(skin[...,None],tinted,atlas).astype(np.float32)
rest=rest*(1-bare*.85)+np.clip(tone+grain,0,255)*bare*.85
# Under the chin the stock painting's beard shading and marks go altogether.
chin=cv2.GaussianBlur((lowface&(sc[...,1]>T[152,1]-.04*tall)).astype(np.float32),(0,0),size/300)[...,None]
if locks: chin*=0
rest=rest*(1-chin)+np.clip(tone+np.clip(grain,-8,8),0,255)*chin
soft=cv2.GaussianBlur(weight,(0,0),size/600)[...,None]
new=rest*(1-soft)+sample*soft
# Skin below the line, hair above it.
dark=np.array([16,18,22],np.float32)+np.clip(grain*.5,-8,14)
low=(used&(world[...,2]<ec[2]+.07)&(sc[...,1]>line)&(sc[...,1]<T[152,1])&(np.abs(sc[...,0]-(T[356,0]+T[127,0])/2)<.8*half)&(new.mean(2)<80)).astype(np.float32)
low=cv2.GaussianBlur(low,(0,0),size/500)[...,None]*(1-soft)
new=new*(1-low)+np.clip(tone+grain,0,255)*low
new=(new*(1-crown[...,None])+dark*crown[...,None]).astype(np.uint8)
# The head's painting runs a little past its edges, so that no seam shows where its two halves meet.
near,label=cv2.distanceTransformWithLabels((~used).astype(np.uint8),cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL)
from_=np.zeros((label.max()+1,3),np.uint8); from_[label[used]]=new[used]
rim=~used&(near<size/32)&(np.arange(size)[:,None]<size*.72)
new[rim]=from_[label[rim]]
cv2.imwrite(out+'.map.png',new)
data=cv2.imencode('.webp',new,[cv2.IMWRITE_WEBP_QUALITY,93])[1].tobytes(); im['mimeType']='image/webp'
b+=b'\0'*(-len(b)%4); view['byteOffset']=len(b); view['byteLength']=len(data); b+=data; b+=b'\0'*(-len(b)%4)
j['buffers']=[{'byteLength':len(b)}]; t=json.dumps(j,separators=(',',':')).encode(); t+=b' '*(-len(t)%4)
open(out,'wb').write(struct.pack('<III',0x46546C67,2,28+len(t)+len(b))+struct.pack('<II',len(t),0x4E4F534A)+t+struct.pack('<II',len(b),0x004E4942)+bytes(b))
print('painted texels',int((weight>.5).sum()),'tone',ratio.round(2))
