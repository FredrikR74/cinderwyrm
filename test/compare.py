# Skiss bredvid modell: python test/compare.py <mapp med u1..u11.png>  -> shots/C-<namn>.png
import sys; from PIL import Image
N=['soldier','esoldier','archer','earcher','mage','emage','ballista','eballista','hunter','chief','spider','harpy','wraith','golem','troll']; S=Image.open('shots/figures.png').convert('RGB'); w,h=S.width//5,S.height//3
for i,(k,names) in enumerate([('soldier',(0,1)),('archer',(2,3)),('mage',(4,5)),('ballista',(6,7)),('hunter',(8,)),('chief',(9,)),('spider',(10,)),('harpy',(11,)),('wraith',(12,)),('golem',(13,)),('troll',(14,))],1):
    a=Image.open(f'{sys.argv[1]}/u{i}.png').convert('RGB'); a=a.resize((int(a.width*960/a.height),960)); o=Image.new('RGB',(a.width+w*len(names),960),'white'); o.paste(a,(0,0))
    for j,n in enumerate(names): o.paste(S.crop((n%5*w,n//5*h,n%5*w+w,n//5*h+h)).resize((w,960)),(a.width+j*w,0))
    o.save(f'shots/C-{i:02}-{k}.png')
