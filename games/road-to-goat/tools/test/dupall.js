// All page scripts share one scope: find every top-level name declared twice.
const fs=require('fs'),d=process.argv[2]||require('path').join(__dirname,'../../');const h=fs.readFileSync(d+'index.html','utf8');const l=[...h.matchAll(/<script src="([^"]+)"/g)].map(m=>m[1]).concat('media.js');const seen={};let n=0;
for(const f of l){let t;try{t=fs.readFileSync(d+f,'utf8')}catch{continue}
// top level = declarations at column 0
for(const line of t.split('\n')){let m=/^(?:async )?function\*? (\w+)/.exec(line);const names=[];if(m)names.push(m[1]);m=/^(?:const|let|var|class) (.*)/.exec(line);if(m){let s=m[1],dp=0,q=null,cur='',parts=[];for(let i=0;i<s.length;i++){const c=s[i];if(q){if(c==='\\'){i++;continue}if(c===q)q=null;continue}if(c==='"'||c==="'"||c==='`'){q=c;continue}if('([{'.includes(c))dp++;if(')]}'.includes(c))dp--;if(!dp&&c===','){parts.push(cur);cur='';continue}if(!dp&&c===';')break;cur+=c}parts.push(cur);for(const p of parts){const k=/^\s*(\w+)\s*(=|$)/.exec(p);if(k)names.push(k[1])}}
for(const x of names){if(seen[x]){console.log('TWICE',x,seen[x],f);n++}seen[x]=f}}}
console.log(n?n+' duplicates':'names ok',Object.keys(seen).length);
