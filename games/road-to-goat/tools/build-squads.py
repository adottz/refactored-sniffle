# Builds games/road-to-goat/squads.js from the downloaded squad lists plus hand-checked names, positions and nationalities.
import json,re,html,unicodedata,sys,hashlib,subprocess
B='/tmp/claude-0/s/210187127983/scratchpad/'; sys.path[:0]=[B,B+'sq']
from ids import IDS
import pl
OUT='/home/user/refactored-sniffle/games/road-to-goat/squads.js'
CL=json.loads(subprocess.run(['node','-e',"const D=new Function(require('fs').readFileSync('/home/user/refactored-sniffle/games/road-to-goat/data.js','utf8')+';return DATA')();const r={};for(const k in D.leagues)D.leagues[k].t.trim().split(';').map(l=>l.trim().split('|')).forEach(a=>r[a[0]]=[+a[1],k]);console.log(JSON.stringify({r,st:D.stars.split(';').map(l=>l.split('|')),n:D.nations.replace(/\\n/g,'').split(';').map(l=>l.split('|')[0])}))"],capture_output=True,text=True).stdout)
RT,NATS=CL['r'],set(CL['n'])
EXT={'FC Porto':212,'Benfica':211,'Sporting CP':228,'PSV Eindhoven':197,'Ajax':194,'Feyenoord':209,'Galatasaray':645,'Fenerbahçe':611,'Inter Miami':9568,'Al-Nassr':2939,'Al-Hilal':2932,'Flamengo':127}
TR=str.maketrans({'ı':'i','ø':'o','đ':'d','ł':'l','ß':'ss','æ':'ae','ð':'d','þ':'th','Ø':'o','Đ':'d','Ł':'l','’':"'",'İ':'i'})
def nz(s): return re.sub(r"[^a-z ]",'',unicodedata.normalize('NFKD',s.translate(TR)).encode('ascii','ignore').decode().lower().replace('-',' ')).strip()
def fix(s):
    s=html.unescape(s)
    for enc in('latin1','cp1252'):
        if re.search('[ÃÄÅ]',s):
            try: s=s.encode(enc).decode('utf8')
            except Exception: pass
    return re.sub(r'\s+',' ',s).strip()
h=lambda s:int(hashlib.md5(s.encode()).hexdigest()[:8],16)
need=lambda r:r*.9+5
cur={}
for f in('cur1','cur2','cur3','cur4'):
    for line in open(B+f'sq/{f}.txt'):
        c,l=line.rstrip('\n').split('>'); cur[c]=[x.split('/') for x in l.split(';')]
        for x in cur[c]: assert len(x)==4,(c,x)
stars={}
for a in CL['st']: stars.setdefault(a[6],[]).append(a)
def hit(full,short):  # does this full name belong to this listed name?
    a,b=nz(full).split(),nz(short).split()
    if not a or not b: return 0
    if ' '.join(a)==' '.join(b): return 5
    ini=len(b[0])==1 or re.match(r'^\w\.',short)
    core=[w for w in b if len(w)>1]
    if ini:
        if core and core[-1] in a and (b[0][0]==a[0][0] or b[0][0] in {w[0] for w in a}): return 4
        return 0
    if all(w in a for w in b) or all(w in b for w in a): return 3
    if core and a[-1]==core[-1] and a[0][:1]==b[0][:1]: return 2
    if a[0]==b[0] and len(b)>1 and len(a)>1 and (a[1]==b[1]): return 2
    return 0
sq={};miss=[]
DROP={('Valencia','André Almeida'),('Brighton','Diego Coppola')}   # listed twice, kept at the newer club
def finish(c,L,have):
    L=[p for p in L if (c,p['n']) not in DROP]
    r=need(RT[c][0]); seen=set(); out=[]
    # curated ratings are pulled toward the club's strength so eleven players add up to the side you face
    top=sorted([p for p in L if p['o'] and not p.get('star')],key=lambda p:-p['o'])[:11]
    sh=(r+.6-sum(p['o'] for p in top)/len(top))*.55 if len(top)>8 else 0
    nums=[p['num'] for p in L]; cur_n=sum(1 for p in L if p['o'])
    for p in L:
        if p['o'] and not p.get('star'): p['o']=round(p['o']+sh)
        if not p['o']:
            n=p['num'] or 60; n=60 if nums.count(n)>1 and 2026-p['by']<=21 else n; o=r-(2.5 if n<=11 else 4.2 if n<=26 else 7.5 if n<=40 else 10); a=2026-p['by']; o-=3.5 if a<=18 else 2 if a<=20 else 1.5 if a>=35 else 0
            o=min(o,r-7) if cur_n>=14 else o; o-=4 if p['pos']=='GK' and cur_n>=14 else 0; p['o']=round(o+(h(p['n']+c)%30)/10-1.5)
        p['o']=max(50,min(94,p['o']))
    L.sort(key=lambda p:-p['o'])
    for p in L:
        if p['num'] in seen: p['num']=0
        if p['num']: seen.add(p['num'])
    gk=[p for p in L if p['pos']=='GK'][:3]; rest=[p for p in L if p['pos']!='GK'][:27]
    sq[c]=gk+rest
for lg,m in list(IDS.items())+[('X',EXT)]:
    for c,i in m.items():
        ps=json.load(open(B+f'api/players_squads_team_{i}.json'))['response'][0]['players']; L=[];used=set()
        for p in ps:
            nm=fix(p['name']); by=2025-(p['age'] or 24)
            if by>2008: continue          # real players under 18 are left out
            nm=re.sub(r'\b(\w+) \1\b',r'\1',nm); L.append(dict(raw=nm,n=nm,num=p['number'] or 0,by=by,pos={'G':'GK','D':'D','M':'M','A':'A'}[p['position'][0]],nat='',o=0))
        for full,nat,pos,o in cur.get(c,[]):
            full,_,al=full.partition('='); best=max(((9 if al and nz(al)==nz(p['raw']) else hit(full,p['raw']),-k) for k,p in enumerate(L) if k not in used),default=(0,0))
            if best[0]==0: miss.append((c,full)); continue
            k=-best[1]; used.add(k); L[k].update(n=full,pos=pos,o=int(o),nat=nat if nat in NATS else '')
        for a in stars.get(c,[]):
            best=max(((hit(a[0],p['raw'])+hit(a[0],p['n']),-k) for k,p in enumerate(L)),default=(0,0))
            if best[0]==0: miss.append((c,'*'+a[0])); continue
            L[-best[1]].update(n=a[0],pos=a[3],o=int(a[4]),nat=a[1],by=int(a[2]),star=1)
        finish(c,L,0)
def plname(x):
    if x['k']: return x['k']
    w=re.sub(r'^\w\.\s?','',x['w']); f,s=x['f'],x['s']; st=s.split()
    if x['nat'] in('JPN','KOR') and nz(w)==nz(f): return s+' '+f                     # "Mitoma Kaoru" order
    wt=nz(w).split(); i=[k for k,t in enumerate(st) if wt and nz(t).split()[:1]==wt[:1]]
    if i: return f+' '+' '.join(st[i[0]:i[0]+max(1,len(w.split()))])
    return f+' '+s
FIX={'Benjamin White':'Ben White','Piero Hincapié':'Piero Hincapié','Djiamgone Jocelin Ta Bi':'Jocelin Ta Bi','Endo Wataru':'Wataru Endo','Dominic Solanke-Mitchell':'Dominic Solanke','Jamie Bynoe-Gittens':'Jamie Gittens','Lukás Hornícek':'Lukáš Horníček','Amar Dedic':'Amar Dedić','Benjamin Sesko':'Benjamin Šeško','Junior Kroupi':'Éli Junior Kroupi','Christos Mouzakitis':'Christos Mouzakitis','Ismaïla Sarr':'Ismaïla Sarr','Chadi Dnanou':'Chadi Riad','Mateo Fernández-Regatillo':'Mateo Joseph','Victor Munoz':'Víctor Muñoz','Sávio':'Savinho','Tosin Adarabioyo':'Tosin Adarabioyo'}
def curve(c,pts):
    for (a,b),(x,y) in zip(pts,pts[1:]):
        if c<=x: return b+(y-b)*max(0,(c-a))/(x-a)
    return pts[-1][1]
CV={1:[(3.8,68),(4.4,75),(5,80),(5.5,84),(6.2,87)],2:[(3.8,71),(4.3,75),(4.8,78),(5.3,81),(6,84.5),(8.3,88)],3:[(4,68),(4.5,73),(5,76.5),(5.5,79),(6,81.5),(6.8,84),(8,86),(11.7,88)],4:[(4.3,69),(5,75),(5.6,78),(6.4,81),(7.4,84),(9.2,87),(15.9,93)]}
for c,l in pl.rows().items():
    L=[]
    for x in l:
        if x['by']>2008: continue
        n=plname(x); n=FIX.get(n,n); r=need(RT[c][0]); o=curve(x['cost'],CV[x['et']])*.62+(r-1.5)*.38+min(1.6,x['min']/900)-(1.2 if x['min']<60 else 0)-(2 if x['min']==0 and x['cost']<=4.5 else 0)
        L.append(dict(raw=n,n=n,num=0,by=x['by'],pos=x['pos'],nat=x['nat'] if x['nat'] in NATS else '',o=round(o)))
    for a in stars.get(c,[]):
        best=max(((hit(a[0],p['n']) or (3 if nz(a[0]).split()[-1] in nz(p['n']).split() else 0),-k) for k,p in enumerate(L)),default=(0,0))
        if best[0]==0: miss.append((c,'*'+a[0])); continue
        L[-best[1]].update(n=a[0],pos=a[3],o=int(a[4]),nat=a[1],by=int(a[2]),star=1)
    finish(c,L,0)
print('not matched:',miss); print(len(sq),'clubs',sum(map(len,sq.values())),'players')
if '-w' in sys.argv:
    s="// Real squads as listed in December 2026: API-Football squad lists, and the Fantasy Premier League player list for England.\n// name|position|shirt number (0 = not in the source)|birth year|rating|nation. D, M and A are used when only the line is known.\n// Ratings are this game's own estimates. Real players under 18 are left out.\nDATA.squads = {\n"
    for c in sorted(sq,key=lambda c:(list(RT).index(c))): s+=json.dumps(c,ensure_ascii=False)+': '+json.dumps(';'.join(f"{p['n']}|{p['pos']}|{p['num']}|{p['by']}|{p['o']}|{p['nat']}" for p in sq[c]),ensure_ascii=False)+',\n'
    open(OUT,'w').write(s+'};\n'); print(len(s))
if '-p' in sys.argv:
    for c in sys.argv[sys.argv.index('-p')+1:]: print(c,round(need(RT[c][0]),1),'; '.join(f"{p['num']} {p['n']} {p['pos']} {p['by']} {p['o']} {p['nat']}" for p in sq[c]))
