# Kontaktkarta av bilderna från heir.mjs
from PIL import Image
import glob
for k,(w,h),c in (('phone',(844,390),2),('port',(390,844),5)):
    fs=sorted(glob.glob(f'shots/h-{k}-*.png'),key=lambda f:int(f.split('-')[-1][:-4]))
    if not fs: continue
    o=Image.new('RGB',(w*c,h*((len(fs)+c-1)//c)))
    for i,f in enumerate(fs): o.paste(Image.open(f).convert('RGB').resize((w,h)),(i%c*w,i//c*h))
    o.save(f'shots/H-{k}.png')
