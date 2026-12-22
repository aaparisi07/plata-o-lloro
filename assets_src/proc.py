from PIL import Image, ImageDraw
import numpy as np, sys
src,out,W=sys.argv[1],sys.argv[2],int(sys.argv[3])
im0=Image.open(src).convert('RGBA'); im=Image.new('RGBA',im0.size,(255,255,255,255)); im.alpha_composite(im0); im=im.convert('RGB')
a=np.array(im).astype(int)
# background: near-white flood from corners
from collections import deque
h,w,_=a.shape
bg=np.zeros((h,w),bool); white=(a.min(2)>235)
q=deque([(0,0),(0,w-1),(h-1,0),(h-1,w-1)])
for p in q: bg[p]=True
while q:
    y,x=q.popleft()
    for dy,dx in((1,0),(-1,0),(0,1),(0,-1)):
        ny,nx=y+dy,x+dx
        if 0<=ny<h and 0<=nx<w and not bg[ny,nx] and white[ny,nx]:
            bg[ny,nx]=True;q.append((ny,nx))
ys,xs=np.where(~bg); box=(xs.min(),ys.min(),xs.max()+1,ys.max()+1)
rgba=np.dstack([a,(~bg*255)]).astype('uint8')
img=Image.fromarray(rgba,'RGBA').crop(box)
H=round(img.height*W/img.width)
small=img.resize((W,H),Image.BOX)
s=np.array(small); alpha=(s[:,:,3]>140)
rgb=Image.fromarray(s[:,:,:3]).quantize(int(sys.argv[4]) if len(sys.argv)>4 else 24,method=Image.FASTOCTREE,dither=Image.NONE).convert('RGB')
r=np.array(rgb); out_a=np.dstack([r,alpha*255]).astype('uint8')
Image.fromarray(out_a,'RGBA').save(out)
print(W,H)
