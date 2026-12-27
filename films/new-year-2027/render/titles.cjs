const {chromium}=require('playwright'),fs=require('fs');(async()=>{fs.rmSync('tt',{recursive:true,force:true});fs.mkdirSync('tt');const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1920}});await p.goto('file://'+__dirname+'/titles.html');
await p.evaluate(async()=>{at(20);await document.fonts.ready;at(12.5);await document.fonts.ready;at(1);await document.fonts.ready});
let n=0;const only=process.argv[2]?process.argv[2].split(',').map(Number):null;
for(const i of only||Array.from({length:568},(_,i)=>i)){await p.evaluate(t=>at(t),i/24);await p.screenshot({path:`tt/${String(i).padStart(4,'0')}.png`,omitBackground:true});n++}
console.log(n,await p.evaluate(()=>[...document.fonts].filter(f=>f.status=='loaded').length));await b.close()})()
