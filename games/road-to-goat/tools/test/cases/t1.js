T('icons',()=>{for(const k of ['flag2','plane','glass','coat','tick','home','fork','note','wheel','gift'])ok(I[k],k)});
T('a week goes by',()=>{
  const L=[];let n=0,g=0;const st=()=>`${today().toISOString().slice(0,10)} ${dyName(dnow()).slice(0,3)} s${S.s} ${dkind()} part${dyPart()} pf:${U.pf?tname(U.pf.h).slice(0,10)+'-'+tname(U.pf.a).slice(0,10):'-'} at:${atMatch()?1:0} dq:${(S.dq||[]).map(x=>dyName(x.d).slice(0,2)+':'+x.k+(x.q?'.'+x.q.id:'')).join(',')}`;
  go();while(n<14&&g++<400){if(U.full||!over.hidden){U.full=null;closeOver();go();}if(U.fq)U.fq=null;const i=pend();if(i>=0){const c=S.story[i];L.push('      ? '+(c.sn?c.sn[0]:c.pr?'press':c.e||'card')+' | '+c.w+' | '+cardLine(c).slice(0,50));const okk=c.o.map((_,j)=>j).filter(j=>!c.lk?.[j]);const gm=c.sn&&nodeAt(c).o[okk[0]][3]?.mini;if(gm)U.mres='w';A.opt(okk[0],{dataset:{i:String(i)}});if(pend()<0)go();continue}
   L.push(st());if(U.pf&&atMatch()){const f=U.pf;A.sim();n++;L.push('   >> played '+tname(f.h)+' '+S.sm[0].sc.join('-')+' '+tname(f.a)+' ('+f.name+' '+f.rd+')');continue}A.go();}
  L.forEach(x=>say(x));ok(n===14,'fourteen matches, got '+n);
});
