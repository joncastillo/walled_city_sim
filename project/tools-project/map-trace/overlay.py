
from PIL import Image, ImageDraw
import math
im=Image.open(r'D:/dev/projects/walled_city_sim/.claude/worktrees/realism/public/references/study-3.png').convert('RGB')
x0,y0,x1,y1=380,90,640,300
S=5
c=im.crop((x0,y0,x1,y1)).resize(((x1-x0)*S,(y1-y0)*S),Image.LANCZOS)
d=ImageDraw.Draw(c)
M=(462,112); ang=math.atan2(60,136)
dx,dy=math.cos(ang),-math.sin(ang); nx,ny=-dy,dx
def P(u,v): return (M[0]+u*dx+v*nx, M[1]+u*dy+v*ny)
def T(p): return ((p[0]-x0)*S,(p[1]-y0)*S)
# alley B centreline in (u,v) px
B=[(0,0),(-1.6,13.5),(-.7,41),(2.8,75.5),(12.5,110),(8.8,143.7),(3.1,174)]
pts=[T(P(u,v)) for u,v in B]
d.line(pts,fill=(0,200,0),width=3)
for u,v in B:
    q=T(P(u,v)); d.ellipse([q[0]-5,q[1]-5,q[0]+5,q[1]+5],outline=(0,0,255),width=2)
# road line
d.line([T(P(-140,0)),T(P(120,0))],fill=(255,0,0),width=2)
c.save(r'C:/Users/Scimitar Oryx/AppData/Local/Temp/claude/s/014114143165/scratchpad/overlay.png')
