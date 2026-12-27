const errs=[];console.error=(...a)=>{errs.push(a.map(x=>x&&x.stack?x.stack.slice(0,400):String(x)).join(' '))};
const bad=/undefined|NaN|\[object|\{[@A-Za-z_]+[0-9]?\}|\$\{/;
T('a whole career',async()=>{S.p.by=1996;S.p.a && 0;S.fame=60;S.sm=S.sm||[];const t0=performance.now(),seen={},ages={};let n=0,last=S.story.length;const R=Math.random;
while(performance.now()-t0<40000&&!S.over&&n++<4000){if(U.full||U.fq){U.full=null;U.fq=null;closeOver()}if(CN)cineClose(1);const c=lastO();if(c){const id=c.sn?.[0]||c.sn;seen[String(id).split(',')[0]]=(seen[String(id).split(',')[0]]||0)+1;if(bad.test(c.t))errs.push(id+c.t.slice(0,200));ans(Math.floor(R()*c.o.length));}
else if(S.must){if(!S.off.length)S.off=[renewOffer()];takeOffer(S.off[0]);go(1)}
else if(U.pf&&atMatch())A.sim();else if(n%40===0){const y=S.y;skipTo({to:'season'});}else A.go();
for(const l of S.story.slice(last))if(l.t&&bad.test(l.t))errs.push((l.sn||'')+l.t.slice(0,300));last=S.story.length;ages[age()]=(ages[age()]||0)+1;if(n%15===0)await wait(0)}
say(n,'age',age(),S.club,S.tot,'cash',S.cash,'fame',S.fame,'over',S.over);say(ages);say(Object.entries(seen).filter(([k])=>/^(bz|iv|fs|lt|ct|sl|wn|wo|mi|in|of|dn|up)_/.test(k)));ok(!errs.length,[...new Set(errs)].slice(0,8).join('\n'))});
