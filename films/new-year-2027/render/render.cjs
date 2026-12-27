// node render.cjs <worker> <from> <to> <w> <n> <outdir>
const L=require('./lib.cjs'),E=require('./edl.cjs'),fs=require('fs');(async()=>{const [,,id,a,b,w,n,out]=process.argv;fs.mkdirSync(out,{recursive:true});
const {b:br,p}=await L.open(500000,'http://localhost:5190/index.html');await L.setup(p,+w,Math.round(w*16/9));let t0=Date.now();
for(let i=+a;i<Math.min(+b,E.N);i++){const f=`${out}/${String(i).padStart(4,'0')}.jpg`;if(fs.existsSync(f))continue;const q=E.frame(i);q.n=+n;await L.shoot(p,q,f+'.tmp');fs.renameSync(f+'.tmp',f);console.log(id,i,q.T.toFixed(2),((Date.now()-t0)/1e3).toFixed(1));t0=Date.now()}
await br.close();console.log(id,'done')})().catch(e=>{console.log('FAIL',e.message);process.exit(1)});
