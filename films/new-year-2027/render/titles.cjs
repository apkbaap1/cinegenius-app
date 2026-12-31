const {chromium}=require('playwright'),fs=require('fs');(async()=>{const V=process.argv[2],O='tt-'+V;fs.rmSync(O,{recursive:true,force:true});fs.mkdirSync(O);const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1920}});p.on('pageerror',e=>console.log('E',e.message));await p.goto('file://'+__dirname+'/titles.html#'+V);
await p.evaluate(async()=>{at(18);await document.fonts.load("400 100px 'Archivo Variable'");await document.fonts.load("800 100px 'Archivo Variable'");await document.fonts.ready;fit()});
const N=require('./edl.cjs').N,only=process.argv[3]?process.argv[3].split(',').map(Number):Array.from({length:N},(_,i)=>i);
for(const i of only){await p.evaluate(t=>at(t),i/24);await p.screenshot({path:`${O}/${String(i).padStart(4,'0')}.png`,omitBackground:true})}
console.log(only.length,await p.evaluate(()=>[...document.fonts].filter(f=>f.status=='loaded').map(f=>f.family).join()));await b.close()})()
