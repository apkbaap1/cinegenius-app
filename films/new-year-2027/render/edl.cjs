// output frame -> scene moment
const FPS=24, ease=t=>t<=0?0:t>=1.8? 1+(t-1.8)+.0 : .55*t+ (1-.99)*t*t/1.8*0 ; 
// 0-1.8 s of film covers 0-1.0 s of the scene, speeding up smoothly (rate .11..1): T = a t + b t^2 with T(1.8)=1, T'(1.8)=1
const b1=(1-1/1.8)/1.8, a1=1-2*b1*1.8, T=t=>t<1.8? a1*t+b1*t*t : 1+(t-1.8);
const END=22.9, N=Math.floor((END+.8)*FPS);
exports.FPS=FPS;exports.N=N;exports.frame=i=>{const t=T(i/FPS);return{T:t,take:'ny',open:1/48}};
