# Pone una captura real en la pantalla del telefono de cada escena: capa transparente de 1920x1080, mismo encuadre que el still.
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter
P=Path(__file__).resolve().parent.parent/'public'
E={'0-hero':((760,200,1170,920),'inicio-claro'),'1-ingreso':((1013,180,1445,924),'inicio-claro'),'2-presupuesto':((770,180,1150,925),'inicio-claro'),
'3-gasto':((740,196,1180,920),'uso/a3'),'4-racha':((760,200,1172,920),'uso/b2'),'5-meta':((760,200,1172,915),'uso/d0'),'6-cierre':((883,679,1037,965),'inicio-claro')}
def ajuste(t,v):
    k=np.ones(len(t),bool)
    for _ in range(8):
        m,b=np.polyfit(t[k],v[k],1); r=abs(v-m*t-b); k=r<max(1.5,2*np.median(r[k]))
    return m,b
FIJO={'0-hero':[(864,229),(1137,235),(1046,887),(775,844)],'3-gasto':[(775.5,233),(1050,219),(1161.5,838),(888.5,884)]}
for n,((x0,y0,x1,y1),cap) in E.items():
    im=Image.open(P/f'world/{n}.webp').convert('RGB'); a=np.asarray(im).astype(int)
    r,g,b=a[...,0],a[...,1],a[...,2]
    claro=(np.minimum(g,b)>165)&(b>r-25)
    cx,cy=(x0+x1)//2,(y0+y1)//2
    def anda(fila,c,paso,lim):
        i=c;hueco=0;u=c
        while i!=lim:
            if fila[i]: u=i;hueco=0
            else:
                hueco+=1
                if hueco>4:break
            i+=paso
        return u
    H=y1-y0;W=x1-x0
    ys=np.arange(y0+int(H*.2),y0+int(H*.8)); L=np.array([anda(claro[y],cx,-1,x0-5) for y in ys]); R=np.array([anda(claro[y],cx,1,x1+5) for y in ys])
    ml,bl=ajuste(ys,L); mr,br=ajuste(ys,R)
    # arriba y abajo: cerca de las esquinas para esquivar el notch
    xs=np.r_[np.arange(cx-int(W*.26),cx+int(W*.26))]; B=np.array([anda(claro[:,x],cy,1,y1+8) for x in xs]); mb,bb=ajuste(xs,B)
    xt=np.r_[np.arange(cx-int(W*.30),cx-int(W*.24)),np.arange(cx+int(W*.27),cx+int(W*.33))]; T=np.array([anda(claro[:,x],cy,-1,y0-8) for x in xt]); mt,bt=ajuste(xt,T)
    c=lambda mv,bv,mh,bh:((mv*bh+bv)/(1-mv*mh),mh*(mv*bh+bv)/(1-mv*mh)+bh)
    q=[c(ml,bl,mt,bt),c(mr,br,mt,bt),c(mr,br,mb,bb),c(ml,bl,mb,bb)]
    q=FIJO.get(n,q)
    ox,oy=np.mean(q,0); q=[(ox+(x-ox)*1.012,oy+(y-oy)*1.006) for x,y in q]
    f=Image.open(P/f'capturas/{cap}.webp').convert('RGB'); w,h=f.size
    A=[];Y=[]
    for (x,y),(u,v) in zip(q,[(0,0),(w,0),(w,h),(0,h)]):
        A+=[[x,y,1,0,0,0,-u*x,-u*y],[0,0,0,x,y,1,-v*x,-v*y]];Y+=[u,v]
    co=np.linalg.solve(np.array(A),np.array(Y))
    ss=2; esc=np.array([1/ss,1/ss,1,1/ss,1/ss,1,1/ss,1/ss])
    cap2=f.transform((1920*ss,1080*ss),Image.PERSPECTIVE,tuple(co*esc),Image.BICUBIC).resize((1920,1080),Image.LANCZOS)
    dentro=Image.new('L',f.size,255).transform((1920,1080),Image.PERSPECTIVE,tuple(co),Image.BILINEAR)
    m=Image.fromarray((claro*255).astype('uint8')).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(.8))
    al=np.minimum(np.asarray(dentro),np.asarray(m)).astype('uint8')
    # dentro del panel de la pantalla los huecos (bordes suaves de los bloques) cuentan como pantalla
    al=np.asarray(Image.fromarray(al).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(5)))
    o=np.dstack([np.asarray(cap2),al]); o[al==0]=0
    out=Image.fromarray(o,'RGBA'); d=P/f'world/{n}-app.webp'; out.save(d,quality=84,method=6)
    out.resize((1280,720),Image.LANCZOS).save(P/f'world/{n}-app-m.webp',quality=82,method=6)
    print(n,[tuple(round(z) for z in p) for p in q],'ang',round((q[1][0]-q[0][0])/(q[3][1]-q[0][1]),3),d.stat().st_size//1024,'KB')
