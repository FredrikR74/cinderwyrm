import sys,glob
from PIL import Image
for n in sys.argv[1:]:
    fs=sorted(glob.glob(f'shots/{n}-*.png')); im=[Image.open(f).convert('RGB') for f in fs]; w,h=im[0].size; k=4 if w>h else 5
    o=Image.new('RGB',(w*k,h*-(-len(im)//k)))
    for i,x in enumerate(im): o.paste(x,(i%k*w,i//k*h))
    o.thumbnail((2400,2400)); o.save(f'shots/S_{n}.png'); print(n,[f.split('-')[-1] for f in fs],o.size)
