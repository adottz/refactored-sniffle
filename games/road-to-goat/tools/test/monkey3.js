// A random player in the new look: taps anything that can be tapped, swipes on canvases, types. node monkey3.js <a..d> <secs>
const L=require('./lib3.js');const cfg={a:{o:{sty:'cinema',calls:1}},b:{o:{sty:'cinema',ai:1,calls:1,pace:'normal'}},c:{o:{sty:'cinema',w:360,h:640},pos:'GK'},d:{o:{sty:'cinema',w:1280,h:860,ai:1}},e:{o:{sty:'cinema',look:'auto',dark:0,w:375,h:667}}};
const T=process.argv[2],secs=+process.argv[3]||45;(async()=>{const K=cfg[T],s=await L.serve(),b=await L.chromium.launch(),u='http://localhost:'+s.address().port+'/';const {p,errs,S,cl}=await L.open(b,u,K.o);
await cl('[data-a=new]');await p.fill('#m-name','Nico Salcedo');await p.fill('#m-bio','Dating Lena, best friend Tito.');if(K.pos)await cl(`[data-f=pos][data-v=${K.pos}]`);await cl('[data-a=start]');await p.waitForTimeout(400);
const T0=Date.now(),seen={},acts={};let n=0,stuck=0,lastKey='';const lg=[];
while(Date.now()-T0<secs*1e3){n++;
 const st=await p.evaluate(()=>{const W=innerWidth,H=innerHeight,l=[];const vis=e=>{const r=e.getBoundingClientRect();if(r.width<4||r.height<4)return 0;const x=Math.min(W-2,Math.max(1,r.left+r.width/2)),y=Math.min(H-2,Math.max(1,r.top+r.height/2));if(r.bottom<0||r.top>H||r.right<0||r.left>W)return 0;const t=document.elementFromPoint(x,y);return t&&(t===e||e.contains(t)||t.contains(e))?[x,y]:0};
  document.querySelectorAll('button,[data-a],summary').forEach(e=>{if(e.disabled)return;const a=e.dataset.a||'';if(/^(title|quit|del|wipe|delsave|cpdel|undo)$/.test(a))return;const v=vis(e);if(v)l.push([a||e.type||e.tagName,e.dataset.v||'',v[0],v[1]])});
  const cv=[...document.querySelectorAll('canvas')].filter(vis).map(e=>{const r=e.getBoundingClientRect();return[r.left,r.top,r.width,r.height]});const tx=[...document.querySelectorAll('textarea,input[type=text]')].filter(vis).map(e=>e.id).filter(Boolean);
  const mode=!document.querySelector('#sheet').hidden?'sheet':!document.querySelector('#game').hidden?'game':typeof CN!=='undefined'&&CN?'cine'+(CN.end?'-end':cItem()?.v?'-live':cItem()?.c?.o&&document.querySelector('.c-o')?'-ask':''):!document.querySelector('#over').hidden?(U.call?'call':'over:'+(typeof M==='object'&&M&&document.querySelector('.mt')?'M'+MT.ph:'')):'pane:'+U.tab+':'+(U.tab==='phone'?U.scr:U.tab==='season'?U.seg:'');
  return{mode,l,cv,tx,H,W,key:mode+S?.story?.length+'|'+S?.s+'|'+(typeof CN!=='undefined'&&CN?CN.i+'.'+CN.b:'')+(typeof MT!=='undefined'&&MT?MT.clk+MT.ph:'')}}).catch(e=>({mode:'x',l:[],cv:[],tx:[],e:e.message}));
 if(!seen[st.mode]){seen[st.mode]=1;await S('k'+T+'_'+st.mode.replace(/\W/g,'_'))}else seen[st.mode]++;
 if(st.key===lastKey)stuck++;else stuck=0;lastKey=st.key;const R=x=>Math.random()<x;
 if(stuck>60){lg.push('STUCK '+st.mode+' '+st.l.map(x=>x[0]).join(','));await p.evaluate(()=>{cineClose(1);closeOver();shut()});stuck=0;continue}
 try{
 if(st.cv.length&&R(.55)){const c=st.cv[st.cv.length-1],x=c[0]+c[2]/2,y=c[1]+c[3]*.88;if(R(.5)){await p.mouse.move(x,y);await p.mouse.down();for(let i=1;i<6;i++)await p.mouse.move(x+(Math.random()-.5)*c[2]*.5*i/5,y-c[3]*.5*i/5);await p.mouse.up()}else await p.mouse.click(c[0]+c[2]*(.2+Math.random()*.6),c[1]+c[3]*(.2+Math.random()*.6));acts.canvas=(acts.canvas||0)+1}
 else if(/^cine/.test(st.mode)&&!/ask|end/.test(st.mode)&&R(.8)){await p.mouse.click(st.W*(R(.1)?.08:.6),st.H*.45);acts.tap=(acts.tap||0)+1}
 else if(st.tx.length&&R(.12)){const id=st.tx[Math.floor(Math.random()*st.tx.length)];await p.fill('#'+id,['we win 3-1 and I score twice','I call Mom','no, not today','I walk to the old pitch and shoot at the wall','🔥🔥'][Math.floor(Math.random()*5)]);await p.press('#'+id,'Enter');acts.type=(acts.type||0)+1}
 else if(R(.1)){await p.mouse.move(st.W/2,st.H/2);await p.mouse.wheel(0,(Math.random()-.3)*900)}
 else if(st.l.length){let l=st.l;const pr=l.filter(x=>/^(play|sim|kick|cpick|opt|mopt|strike|go|mend|wrapok|next|arcgo|drill|pk|skipm|cel|visit|cx)/.test(x[0]));if(pr.length&&R(.45))l=pr;const e=l[Math.floor(Math.random()*l.length)];acts[e[0]]=(acts[e[0]]||0)+1;lg.push(e[0]+':'+e[1]);if(lg.length>40)lg.shift();await p.mouse.click(e[2],e[3])}
 }catch(e){errs.push('T '+e.message.slice(0,120))}
 if(errs.length>6)break;await p.waitForTimeout(30);
 if(n%25===0){const o=await p.evaluate(()=>[document.documentElement.scrollWidth-innerWidth,(document.body.innerText.match(/.{0,40}(undefined|NaN|\[object).{0,40}/)||[])[0]]);if(o[0]>0||o[1])errs.push('at '+st.mode+' '+JSON.stringify(o))}
}
const r=await p.evaluate(()=>[S.y,S.s,S.sm.length,S.story.length,JSON.stringify(S).length,Object.entries(S.arc||{}).map(([k,a])=>k+a.e+(a.end||'')).join(' ')]);
console.log(T,'steps',n,'state',JSON.stringify(r),'\nmodes',JSON.stringify(seen),'\nacts',Object.keys(acts).length,'\nerrs',errs,errs.length?lg.slice(-14).join(' > '):'',lg.filter(x=>/STUCK/.test(x)));await b.close();s.close()})().catch(e=>{console.log(T,'FAIL',e.message.slice(0,900));process.exit(1)})
