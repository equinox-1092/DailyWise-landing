# Pone una captura real en la pantalla del telefono de cada escena: capa transparente en 1280, 1920 y 2560 de ancho, mismo encuadre que el still.
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter
P=Path(__file__).resolve().parent.parent/'public'
# Esquinas de la pantalla (arriba izquierda, arriba derecha, abajo derecha, abajo izquierda) en 1920x1080. Si cambias la foto de una escena, vuelve a medirlas.
E={'0-hero':([(864,229),(1137,235),(1046,887),(775,844)],'inicio-claro'),
'1-ingreso':([(1118.4,208.5),(1409.8,222.1),(1317.2,892.2),(1024.3,848)],'inicio-claro'),
'2-presupuesto':([(800,208.1),(1119,208.3),(1119,898),(800,898)],'inicio-claro'),
'3-gasto':([(775.5,233),(1050,219),(1161.5,838),(888.5,884)],'uso/a3'),
'4-racha':([(864.1,229.2),(1137.1,235.2),(1046.1,886.7),(775.3,844)],'uso/b2'),
'5-meta':([(863.1,234),(1137.3,234),(1046.2,886.7),(775.2,843.9)],'uso/d0'),
'6-cierre':([(897,691),(1021.4,691),(1023,954),(897,954)],'inicio-claro')}
for n,(q,cap) in E.items():
    a=np.asarray(Image.open(P/f'world/{n}.webp').convert('RGB')).astype(int)
    r,g,b=a[...,0],a[...,1],a[...,2]
    claro=(np.minimum(g,b)>165)&(b>r-25)
    ox,oy=np.mean(q,0); q=[(ox+(x-ox)*1.012,oy+(y-oy)*1.006) for x,y in q]
    f=Image.open(P/f'capturas/{cap}.webp').convert('RGB'); w,h=f.size
    A=[];Y=[]
    for (x,y),(u,v) in zip(q,[(0,0),(w,0),(w,h),(0,h)]):
        A+=[[x,y,1,0,0,0,-u*x,-u*y],[0,0,0,x,y,1,-v*x,-v*y]];Y+=[u,v]
    co=np.linalg.solve(np.array(A),np.array(Y))
    ss=2; esc=np.array([1/ss,1/ss,1,1/ss,1/ss,1,1/ss,1/ss])
    grande=f.transform((1920*ss,1080*ss),Image.PERSPECTIVE,tuple(co*esc),Image.BICUBIC)
    dentro=Image.new('L',f.size,255).transform((1920,1080),Image.PERSPECTIVE,tuple(co),Image.BILINEAR)
    m=Image.fromarray((claro*255).astype('uint8')).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(.8))
    al=np.minimum(np.asarray(dentro),np.asarray(m)).astype('uint8')
    # dentro del panel de la pantalla los huecos (bordes suaves de los bloques) cuentan como pantalla
    al=Image.fromarray(al).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(5))
    for t,s,c in (((2560,1440),'-2k',84),((1920,1080),'',84),((1280,720),'-m',82)):
        k=np.asarray(al if t[0]==1920 else al.resize(t,Image.BICUBIC)); o=np.dstack([np.asarray(grande.resize(t,Image.LANCZOS)),k]); o[k==0]=0
        d=P/f'world/{n}-app{s}.webp'; Image.fromarray(o,'RGBA').save(d,quality=c,method=4); print(d.name,d.stat().st_size//1024,'KB')
