// output frame -> scene moment. Keys: [film second, scene second], joined by a monotone cubic so speed ramps stay smooth
const FPS=24,K=[[0,.62],[.9,1.42],[1.4,1.95],[2.2,2.85],[3.0,3.75],[4.0,4.75],[5.0,5.75],[5.6,6.35],[6.9,7.95],[8.6,10.6],[9.3,11.35],[10.6,12.75],[12.2,14.4],[13.1,15.35],[14.7,17.05],[15.2,17.55],[20.4,22.9]];
const n=K.length,d=[],m=[];for(let i=0;i<n-1;i++)d[i]=(K[i+1][1]-K[i][1])/(K[i+1][0]-K[i][0]);m[0]=d[0];m[n-1]=d[n-2];for(let i=1;i<n-1;i++)m[i]=2/(1/d[i-1]+1/d[i]);
const T=t=>{let i=0;while(i<n-2&&t>K[i+1][0])i++;const h=K[i+1][0]-K[i][0],u=(t-K[i][0])/h,a=u*u,b=a*u;return(2*b-3*a+1)*K[i][1]+(b-2*a+u)*h*m[i]+(3*a-2*b)*K[i+1][1]+(b-a)*h*m[i+1]};
const N=Math.floor(20.4*FPS);
exports.FPS=FPS;exports.N=N;exports.T=T;exports.at=s=>{let a=0,b=20.4;for(let i=0;i<40;i++){const c=(a+b)/2;T(c)<s?a=c:b=c}return a};
exports.frame=i=>{const t=i/FPS;return{T:T(t),take:'ny',open:(T(t+.01)-T(Math.max(t-.01,0)))/(t>.01?.02:.01)/48}};
