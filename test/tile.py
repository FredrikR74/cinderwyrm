import sys,glob
from PIL import Image
pat,c,w=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); fs=sorted(sum([glob.glob('shots/'+p) for p in pat.split(',')],[])); im=[Image.open(f).convert('RGB') for f in fs]; im=[i.resize((w,int(i.height*w/i.width))) for i in im]; h=max(i.height for i in im)
o=Image.new('RGB',(w*min(c,len(im)),h*((len(im)+c-1)//c)))
for n,i in enumerate(im): o.paste(i,(n%c*w,n//c*h))
o.save('shots/N.png'); print([f[8:-4] for f in fs],o.size)
