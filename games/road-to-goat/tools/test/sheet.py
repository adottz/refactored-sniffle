from PIL import Image
import sys
o=sys.argv[1];h=int(sys.argv[2]);ims=[Image.open(n+'.png').convert('RGB') for n in sys.argv[3:]]
ims=[i.resize((int(i.width*h/i.height),h)) for i in ims];s=Image.new('RGB',(sum(i.width+8 for i in ims),h),'#888');x=0
for i in ims: s.paste(i,(x,0));x+=i.width+8
s.save(o)
