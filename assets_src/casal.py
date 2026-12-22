from PIL import Image, ImageEnhance
import numpy as np
base=np.array(Image.open('casal_small.png'))
# escudo
src=Image.open('escudo_c.png').convert('RGB')
a=np.array(src).astype(int); m=a.min(2)<225; ys,xs=np.where(m)
em=src.crop((xs.min(),ys.min(),xs.max()+1,ys.max()+1))
em=ImageEnhance.Contrast(em).enhance(1.4); em=ImageEnhance.Color(em).enhance(1.5)
H=19; W=round(em.width*H/em.height)
e=em.resize((W,H),Image.BOX)
e=e.quantize(10,method=Image.FASTOCTREE,dither=Image.NONE).convert('RGB'); ea=np.array(e).astype(int)
mask=ea.min(2)<200
# contorno oscuro
out=np.zeros_like(mask)
for dy,dx in((1,0),(-1,0),(0,1),(0,-1)):
    out|=np.roll(np.roll(mask,dy,0),dx,1)
out&=~mask
x0=57-W//2; y0=38
for y in range(H):
  for x in range(W):
    if mask[y,x]: base[y0+y,x0+x,:3]=ea[y,x]; base[y0+y,x0+x,3]=255
    elif out[y,x]: base[y0+y,x0+x,:3]=(120,80,60)
# grafiti cursiva
G={'R':["110","101","110","101","101"],'i':["1","0","1","1","1"],'n':["000","000","110","101","101"],
'o':["000","000","010","101","010"],'s':["000","000","011","010","110"],'e':["000","000","011","110","011"],
'r':["000","000","101","110","100"],'t':["010","010","111","010","011"]}
txt="Rinoseronte"; col=(30,24,28,255)
w=sum(len(G[c][0]) for c in txt)+len(txt)-1
x=57-w//2; y=58
for i,c in enumerate(txt):
  g=G[c]
  for yy,row in enumerate(g):
    for xx,ch in enumerate(row):
      if ch=='1': base[y+yy,x+xx]=col
  x+=len(g[0])
  if i<len(txt)-1: base[y+4,x]=col; x+=1   # trazo que une las letras
Image.fromarray(base).save('casal_falla.png')
big=Image.fromarray(base).resize((base.shape[1]*4,base.shape[0]*4),Image.NEAREST)
bg=Image.new('RGBA',big.size,(120,184,96,255));bg.alpha_composite(big);bg.save('casal_preview.png')
print(W,H,w)
