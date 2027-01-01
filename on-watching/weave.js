// Every form is woven from the same threads: ROWS threads, LEN points along each. A picture gives a thread its course,
// its tone and its depth; the shader moves thread n of one form to thread n of the next.
let seed=7;const rnd=()=>{seed=(seed+0x9e3779b9)|0;let x=seed;x=Math.imul(x^x>>>16,0x21f0aaad);x=Math.imul(x^x>>>15,0x735a2d97);return((x^x>>>15)>>>0)/4294967296}
const ss=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)}
async function pixels(src,[x,y,w,h],W,H,full){const i=await createImageBitmap(await(await fetch(new URL(src,import.meta.url))).blob()),k=new OffscreenCanvas(W,H);const g=k.getContext('2d',{willReadFrequently:true}),z=i.width/full;g.imageSmoothingQuality='high';g.drawImage(i,x*z,y*z,w*z,h*z,0,0,W,H);i.close();const data=g.getImageData(0,0,W,H).data;k.width=k.height=1;return data}
function blur(a,W,H,n){let o=new Float32Array(a),t=new Float32Array(a.length);for(let k=0;k<3;k++){
 for(let y=0;y<H;y++){let s=0,r=y*W;for(let j=-n;j<=n;j++)s+=o[r+Math.min(W-1,Math.max(0,j))];for(let x=0;x<W;x++){t[r+x]=s/(2*n+1);s+=o[r+Math.min(W-1,x+n+1)]-o[r+Math.max(0,x-n)]}}
 for(let x=0;x<W;x++){let s=0;for(let j=-n;j<=n;j++)s+=t[Math.min(H-1,Math.max(0,j))*W+x];for(let y=0;y<H;y++){o[y*W+x]=s/(2*n+1);s+=t[Math.min(H-1,y+n+1)*W+x]-t[Math.max(0,y-n)*W+x]}}}return o}
/* f: crop [x,y,w,h] in the pixels of the picture (full = its width), W working width, tone(r,g,b), inside(x,y,depth),
   cloth(x,y) 0..1 how freely it moves, island [x,y] keeps one connected figure, centre, unit, relief, wind, free share */
export async function picture(f,ROWS,LEN){
 const [cx,cy,cw,ch]=f.crop,W=f.W,k=cw/W,H=Math.round(ch/k),n=W*H,im=await pixels(f.src,f.crop,W,H,f.full),de=f.depth?await pixels(f.depth,f.crop,W,H,f.full):null
 let L=new Float32Array(n),D=new Float32Array(n),K=new Uint8Array(n),X=i=>cx+(i%W)*k,Y=i=>cy+(i/W|0)*k
 for(let i=0;i<n;i++){L[i]=f.tone(im[i*4]/255,im[i*4+1]/255,im[i*4+2]/255);D[i]=de?de[i*4]/255:.5;K[i]=f.inside(X(i),Y(i),D[i],L[i])?1:0}
 if(f.smooth){const t=new Float32Array(L);for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const i=y*W+x;L[i]=(4*t[i]+2*(t[i-1]+t[i+1]+t[i-W]+t[i+W])+t[i-W-1]+t[i-W+1]+t[i+W-1]+t[i+W+1])/16}}let M=new Float32Array(K);if(f.island){M=new Float32Array(n);const st=[((f.island[1]-cy)/k|0)*W+((f.island[0]-cx)/k|0)];while(st.length){const i=st.pop();if(M[i]||!K[i])continue;M[i]=1;const x=i%W;if(x)st.push(i-1);if(x<W-1)st.push(i+1);if(i>=W)st.push(i-W);if(i<n-W)st.push(i+W)}}
 const soft=blur(M,W,H,1),E=blur(L.map((v,i)=>(v+D[i]*(f.form??.8))*soft[i]),W,H,f.calm??1),a=new Float32Array(n),b=new Float32Array(n),Sm=blur(M,W,H,f.even??2),Dm=blur(D.map((v,i)=>v*M[i]),W,H,f.even??2)
 for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const i=y*W+x,p=E[i+1]-E[i-1],q=E[i+W]-E[i-W];a[i]=p*p-q*q;b[i]=2*p*q}
 const A=blur(a,W,H,f.grain??3),B=blur(b,W,H,f.grain??3),near=f.crisp?blur(L,W,H,7):null,tone=L.map((v,i)=>v*M[i]*(near?Math.max(.12,Math.min(3,1+f.crisp*(v-near[i])/(near[i]+.12))):1)*(f.fade?f.fade(X(i),Y(i)):1))
 const at=(q,x,y)=>{x=Math.min(W-1.01,Math.max(0,x));y=Math.min(H-1.01,Math.max(0,y));const i=x|0,j=y|0,u=x-i,v=y-j,o=j*W+i;return(q[o]*(1-u)+q[o+1]*u)*(1-v)+(q[o+W]*(1-u)+q[o+W+1]*u)*v}
 const cloth=(x,y)=>f.cloth(cx+x*k,cy+y*k),c1=new Float64Array(n),c2=new Float64Array(n);let s1=0,s2=0
 for(let i=0;i<n;i++){const c=M[i]?f.cloth(X(i),Y(i)):0;s1+=M[i]?(tone[i]+(f.base??.05))*(1+1.2*(1-c)):0;c1[i]=s1;s2+=M[i]*c*(tone[i]+.1)*(f.leave?f.leave(X(i),Y(i)):1);c2[i]=s2}
 const pick=(c,t)=>{const v=rnd()*t;let l=0,h=n-1;while(l<h){const m=l+h>>1;c[m]<v?l=m+1:h=m}return[l%W+rnd(),(l/W|0)+rnd()]}
 const dir=(x,y)=>{const t=.5*Math.atan2(at(B,x,y),at(A,x,y))+Math.PI/2,d=[Math.cos(t),Math.sin(t)];if(!f.guide)return d;const[gx,gy,gw]=f.guide(cx+x*k,cy+y*k);if(d[0]*gx+d[1]*gy<0){d[0]=-d[0];d[1]=-d[1]}return[d[0]*(1-gw)+gx*gw,d[1]*(1-gw)+gy*gw]}
 const exact=Math.round(ROWS*(f.exact??.45)),WR=ROWS-exact
 const p1=new Float32Array(LEN*ROWS*4),p2=new Float32Array(LEN*ROWS*2),cnt=new Float32Array(n),pos=new Float32Array(LEN*ROWS*2),S=f.unit*k,q8=LEN/128
 for(let r=0;r<WR;r++){const free=r%100<(f.free??0)*100,[sx,sy]=pick(free?c2:c1,free?s2:s1),c0=cloth(sx,sy),kk=rnd(),z1=(rnd()-.5)*.9,trail=.5+rnd()
  let x=sx,y=sy,dx=1,dy=.05,out=0,z=0,len=(free?1.3+2.6*kk*kk:(f.short??.10)+(f.long??.7)*c0)/q8/k*(f.k??1),fade=1
  if(!free){let q=dir(x,y),px=q[0],py=q[1];for(let i=0;i<LEN/2;i++){q=dir(x,y);if(q[0]*px+q[1]*py<0)q=[-q[0],-q[1]];px=q[0];py=q[1];const nx=x-px*len,ny=y-py*len;if(at(soft,nx,ny)<.5)break;x=nx;y=ny}dx=px;dy=py}
  for(let i=0;i<LEN;i++){const m=at(soft,x,y),o=r*LEN+i,j=o*4,c=cloth(x,y);if(m>.45&&!out)z=(at(Dm,x,y)/Math.max(at(Sm,x,y),.02)-(f.zero??.5))*(f.relief??1)
   let g;if(!free){if(m<.4)fade*=.6;g=fade*Math.min(1,Math.min(i,LEN-1-i)/8+.12);const xi=x|0,yi=y|0;if(xi>=0&&yi>=0&&xi<W&&yi<H){cnt[yi*W+xi]+=g}else g=0}
   else{if(m<.45)out+=len*k*.0105;g=-(out?(f.trail??.30)*Math.exp(-out*1.1)*Math.pow(1-i/(LEN-1),.7):at(tone,x,y)*.6)*Math.min(1,i/8)*(.35+1.3*kk)}
   pos[o*2]=x;pos[o*2+1]=y;p1[j]=(cx+x*k-f.centre[0])*f.unit;p1[j+1]=-(cy+y*k-f.centre[1])*f.unit;p1[j+2]=z+out*z1*.55;p1[j+3]=g;p2[o*2]=free?c*.5+out*2.4:c*(f.loose??.45);p2[o*2+1]=0
   let q=dir(x,y);if(free){const wy=f.wind[1]+.42*Math.sin((cy+y*k)*.018+x*k*.006)*trail+.12*z1,wx=f.wind[0],t=out?Math.min(1,.25+out*1.6):.22;if(q[0]*wx+q[1]*wy<0)q=[-q[0],-q[1]];q=[q[0]*(1-t)+wx*t,q[1]*(1-t)+wy*t]}else if(q[0]*dx+q[1]*dy<0)q=[-q[0],-q[1]]
   const l=Math.hypot(q[0],q[1])||1;dx=dx*.45+q[0]/l*.55;dy=dy*.45+q[1]/l*.55;const l2=Math.hypot(dx,dy)||1;x+=dx/l2*len;y+=dy/l2*len}}
 // Threads gather in some places more than in others; dividing by the crowd gives back the tone of the print.
 const crowd=blur(cnt,W,H,1);let sum=0,num=0;for(let i=0;i<n;i++)if(M[i]){sum+=crowd[i];num++}const mean=sum/num
 for(let o=0;o<LEN*WR;o++){const j=o*4+3;if(p1[j]<0){p1[j]=-p1[j];continue}const x=pos[o*2],y=pos[o*2+1];p1[j]*=Math.min(6,at(tone,x,y)*mean/(at(crowd,x,y)+mean*.06))*(f.face?1-.88*f.face(cx+x*k,cy+y*k):1)}
 // The rest of the light falls exactly where the picture has it, grain by grain, in small neighbouring patches.
 if(exact){
  // Sort indices, not hundreds of thousands of two-element JS arrays.
  let s3=0
  for(let i=0;i<n;i++)c1[i]=s3+=tone[i]
  const m=exact*LEN,g=mean*s3/m*(f.fine??1),cols=Math.round(Math.sqrt(exact))
  const ids=new Uint32Array(m),xs=new Float32Array(m),ys=new Float32Array(m)
  for(let i=0;i<m;i++){
   const [x,y]=pick(c1,s3)
   ids[i]=i;xs[i]=x;ys[i]=y
  }
  ids.sort((a,b)=>xs[a]-xs[b])
  const per=Math.ceil(m/cols)
  for(let start=0;start<m;start+=per)ids.subarray(start,start+per).sort((a,b)=>ys[a]-ys[b])
  for(let i=0;i<m;i++){
   const x=xs[ids[i]],y=ys[ids[i]],o=WR*LEN+i,j=o*4,c=cloth(x,y)
   const fc=f.face?f.face(cx+x*k,cy+y*k):0
   p1[j]=(cx+x*k-f.centre[0])*f.unit;p1[j+1]=-(cy+y*k-f.centre[1])*f.unit
   p1[j+2]=(at(Dm,x,y)/Math.max(at(Sm,x,y),.02)-(f.zero??.5))*(f.relief??1)
   p1[j+3]=g*(1+fc);p2[o*2]=c*(f.loose??.45)*.55;p2[o*2+1]=-1
  }
 }
 // The face stays on one plane even under a moving camera.
 if(f.flatFace)for(let j=0;j<p1.length;j+=4){
  const x=p1[j]/f.unit+f.centre[0],y=-p1[j+1]/f.unit+f.centre[1]
  const edge=ss(56,85,Math.hypot(x-292,(y-358)*.85))
  p1[j+2]*=edge;p2[j/2]*=edge
 }
 // Seen from the place where the viewer stops, the drawing keeps its own proportions; depth shows as soon as we move.
 if(f.ref)for(let j=0;j<p1.length;j+=4){const k=1-p1[j+2]/f.ref;p1[j]*=k;p1[j+1]*=k}
 return order([p1,p2],ROWS,LEN)}
// Neighbours stay neighbours: rows of every form are ranked by place, so thread n has a near kin in the next form.
function order([p1,p2],ROWS,LEN){const mid=LEN>>1,key=Array.from({length:ROWS},(_,r)=>{const j=(r*LEN+mid)*4;return[p1[j],p1[j+1]+p1[j+2]*.5,r]}),cols=Math.round(Math.sqrt(ROWS)),per=Math.ceil(ROWS/cols),q1=new Float32Array(p1.length),q2=new Float32Array(p2.length);key.sort((a,b)=>a[0]-b[0]);let n=0
 for(let i=0;i<cols;i++)for(const[,,r]of key.slice(i*per,(i+1)*per).sort((a,b)=>a[1]-b[1])){const a=r*LEN,flip=p2[a*2+1]>=0&&p1[a*4]>p1[(a+LEN-1)*4]
  for(let t=0;t<LEN;t++){const u=a+(flip?LEN-1-t:t),o=n*LEN+t;for(let d=0;d<4;d++)q1[o*4+d]=p1[u*4+d];q2[o*2]=p2[u*2];q2[o*2+1]=p2[u*2+1]}n++}return[q1,q2]}
