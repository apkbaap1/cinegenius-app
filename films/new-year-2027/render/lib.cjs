const {chromium}=require('playwright'),fs=require('fs');
exports.open=async(grains=500000,url='http://localhost:5190/index.html')=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:180,height:320},reducedMotion:'reduce'});p.setDefaultTimeout(3e6);
p.on('console',m=>{const s=m.text();if(!/GL Driver|vite|parallel_shader/.test(s))console.log('C',s.slice(0,1500))});p.on('pageerror',e=>console.log('E',e.message));
await p.goto(url+'?grains='+grains);await p.waitForFunction(()=>window.__demo&&document.body.classList.contains('ready'));
await p.evaluate(()=>{const d=__demo;[...document.querySelectorAll('#looks button')].find(b=>b.textContent==='New Year').click();d.U.uLamp.value.set(1.24,.66,.22);d.coast.settle(true)});
return{b,p}};
exports.setup=(p,w,h)=>p.evaluate(([w,h])=>{const o=__demo.offline;o.busy=true;o.size={w,h};o.setup({w,h});o.acc=new (__demo.post.hdr.constructor)(w,h,{type:1015,depthBuffer:false});window.__range0=__demo.api.range},[w,h]);
exports.shoot=async(p,f,file)=>{const u=await p.evaluate(async f=>{const d=__demo;if(d.state.take!==f.take)d.ui.setTake(f.take);d.api.range.a=-5;d.offline.expose(f.T,f.n||1,f.open);return d.offline.canvas.toDataURL('image/jpeg',.96)},f);fs.writeFileSync(file,Buffer.from(u.split(',')[1],'base64'))};
