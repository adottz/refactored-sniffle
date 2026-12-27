// quick start for the new tests: a career in one call
const L=require('./lib3.js'),fs=require('fs');exports.L=L;
exports.go=async(o={})=>{const s=await L.serve(),b=await L.chromium.launch(),u='http://localhost:'+s.address().port+'/';const x=await L.open(b,u,{sty:'cinema',dark:1,w:390,h:844,pace:'off',...o});
x.start=async(mk={})=>{await x.p.evaluate(mk=>{U.mk=Object.assign(mk0(),{name:'Nico Salcedo',nick:'',age:17,bd:[9,2],h:193,pos:'W',side:1,arch:Object.keys(ARCH.W)[0],num:47,nat:'DOM',home:'The Bronx',club:'Real Madrid',lg:'ESP',sit:'academy',ac:'La Fábrica',agk:'self',tr:['cocky'],li:['street'],talent:'prodigy',from:'pre',ppl:[{n:'Santi',r:'Best friend',d:'',tr:88},{n:'Dame',r:'Best friend',d:'',tr:84},{n:'Rico',r:'Friend',d:'',tr:70}]},mk);if(!ARCH[U.mk.pos][U.mk.arch])U.mk.arch=Object.keys(ARCH[U.mk.pos])[0];begin2(1)},mk);await x.p.waitForTimeout(300)};
x.end=async()=>{console.log('errors',x.errs.slice(0,8));await b.close();s.close()};return x};
