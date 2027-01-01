// Coordinates are in half-heights of the standing figure. Positive Y is up.
const forms = ['score','curtain','house','skirt','grisi','village','forest','air','crowd','cover']
const prints = new Set(['score','grisi','village','forest','cover'])
const levels = [
 {points:172032, grid:96, solves:6, dust:24576, stir:3200, dpr:2, pixels:720000},
 {points:344064, grid:144, solves:10, dust:57344, stir:8000, dpr:1.5, pixels:1760000},
 {points:638976, grid:192, solves:14, dust:114688, stir:15000, dpr:1.4, pixels:2520000}
]
const dt=1/60,LEN=112
export async function createScene(canvas,{level=2}={}){
 const bootStart=performance.now()
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false})
 if(!gl?.getExtension('EXT_color_buffer_float'))throw Error('Floating point render targets unavailable')
 if(gl.isContextLost())throw Error('WebGL context lost')
 const parallel=gl.getExtension('KHR_parallel_shader_compile')
 // The lattice stays fixed as quality changes. Each tier takes a longer prefix
 // of the same low-discrepancy walk along the threads.
 const ROWS=Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE),[1664,3136,4928][level])

 // Only one worker at a time owns decoded bitmaps and the structure tensors.
 // Reassign an old slot only after both current endpoints are protected.
 const slots=[],failed=new Set(),wanted=['score','score',undefined]
 let pendingStill=null,worker=null,lost=false,loading=null,firstError=null
 const ready=name=>!lost&&forms.includes(name)&&(!prints.has(name)||slots.some(s=>s.name===name))
 let resolveFirst,rejectFirst
 const first=new Promise((ok,no)=>{resolveFirst=ok;rejectFirst=no})
 first.catch(()=>{})
 const onLost=event=>{
  event.preventDefault()
  lost=true
  worker?.terminate()
  worker=null
  rejectFirst(Error('WebGL context lost'))
 }
 canvas.addEventListener('webglcontextlost',onLost,{once:true})
 const nextFrame=()=>new Promise(r=>requestAnimationFrame(r))
 function checkAbort(){
  if(lost||gl.isContextLost())throw Error('WebGL context lost')
  if(firstError)throw firstError
 }
 function texture(fmt){
  const t=gl.createTexture()
  gl.activeTexture(gl.TEXTURE0)
  gl.bindTexture(gl.TEXTURE_2D,t)
  gl.texStorage2D(gl.TEXTURE_2D,1,fmt,LEN,ROWS)
  for(const n of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,n,gl.NEAREST)
  return t
 }
 function load(){
  if(worker||lost||document.hidden)return
  const name=wanted.find(n=>prints.has(n)&&!ready(n)&&!failed.has(n))
  if(!name)return
  const w=new Worker(new URL('./loom.js',import.meta.url),{type:'module'})
  worker=w;loading=name
  function done(error){
   w.terminate();worker=null;loading=null
   if(error){
    failed.add(name)
    if(name==='score'){firstError=error;rejectFirst(error)}
   }else if(name==='score')resolveFirst()
   load()
   if(pendingStill&&ready(pendingStill.from)&&ready(pendingStill.to??pendingStill.from))draw(0,pendingStill)
  }
  w.onerror=e=>{e.preventDefault();done(Error(e.message||'Cannot weave '+name))}
  w.onmessage=({data})=>{
   if(lost||gl.isContextLost())return
   if(wanted.includes(name)){
    let slot=slots.find(s=>!wanted.includes(s.name))
    if(!slot){
     if(slots.length>=3)slot=slots.find(s=>s.name!==wanted[0]&&s.name!==wanted[1])||slots[0]
     else{slot={a:texture(gl.RGBA16F),l:texture(gl.RG16F)};slots.push(slot)}
    }
    gl.activeTexture(gl.TEXTURE0)
    for(const [t,f,p] of [[slot.a,gl.RGBA,data[0]],[slot.l,gl.RG,data[1]]]){
     gl.bindTexture(gl.TEXTURE_2D,t)
     gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,LEN,ROWS,f,gl.FLOAT,p)
    }
    slot.name=name
   }
   done()
  }
  w.postMessage({name,ROWS,LEN})
 }
 // Start weaving the opening print before shader compilation so both run at once.
 load()
const HASH=`uint h(uint x){x^=x>>16;x*=0x7feb352du;x^=x>>15;x*=0x846ca68bu;return x^(x>>16);}`
const NOISE=`${HASH}
vec3 g(vec3 i){uvec3 u=uvec3(ivec3(i)+4096);uint a=h(u.x+h(u.y+h(u.z)));return vec3(a&1023u,(a>>10)&1023u,(a>>20)&1023u)/511.5-1.;}
// value and gradient of three smooth noises at once, enough for one curl
vec3 curl(vec3 p){vec3 i=floor(p),f=p-i,u=f*f*f*(f*(f*6.-15.)+10.),d=30.*f*f*(f*(f-2.)+1.);
 vec3 a=g(i),b=g(i+vec3(1,0,0)),c=g(i+vec3(0,1,0)),e=g(i+vec3(1,1,0)),k=g(i+vec3(0,0,1)),l=g(i+vec3(1,0,1)),m=g(i+vec3(0,1,1)),n=g(i+1.);
 vec3 x0=mix(a,b,u.x),x1=mix(c,e,u.x),x2=mix(k,l,u.x),x3=mix(m,n,u.x);
 vec3 dx=d.x*mix(mix(b-a,e-c,u.y),mix(l-k,n-m,u.y),u.z),dy=d.y*mix(x1-x0,x3-x2,u.z),dz=d.z*(mix(x2,x3,u.y)-mix(x0,x1,u.y));
 return vec3(dy.z-dz.y,dz.x-dx.z,dx.y-dy.x);}`

const GL=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
`
const walk=`
int offsetFor(int row){return row<56?111:int(h(uint(row)+5u)%112u);}
`
const B=GL+NOISE+walk+`
uniform sampler2D A0,A1,L0,L1,P,V;
uniform int From,To;
uniform float ROOM,T,U,HOLD,TURN,SPIN,GUST,DRAW,SNAP,STIR;
uniform vec3 GO;
uniform vec4 gaze;
layout(location=0)out vec4 oP;
layout(location=1)out vec4 oV;
layout(location=2)out vec4 oS;
float r(uint k){return float(h(k))/4294967296.;}
const float PI=3.14159265,DT=1./60.;
struct Node {vec3 p;float light;float loose;float line;float radius;float lamp;};

Node form(int i,ivec2 cell,float s,float id,int rank,bool second){
 uint row=uint(cell.y);
 float q=r(row+313u),lf=r(row+913u);
 Node a=Node(vec3(0.),0.,0.,1.,0.,0.);
 if(i==1){
  // Heavy vertical flutes. The lower edge trails behind the lift.
  float x=(id-.5)*3.1,phase=x*15.+.72*sin(8.*x)+.57*s*sin(x*5.+T*.37);
  float ridge=sin(phase)+.28*sin(2.*phase+.65);
  float hem=.92-.055*ridge-.38*HOLD*(1.-.32*cos(x*3.));
  float z=.154*ridge+.05*(q-.5);
  a.p=vec3(x+(.03*ridge+.02*sin(T*.42+x*4.))*s,mix(1.09,-hem,s),z);
  a.loose=.04+.105*s*s;
  a.light=(.023+.82*pow(.5+.5*cos(phase-.65),4.))*(.22+.78*s)
          +2.6*exp(-95.*(1.-s))*(.6+.4*sin(phase));
  a.light*=.18+1.9*q*q;
  return a;
 }
 if(i==2){
  // Three constellations. Each heart keeps its own frequency and phase.
  int j=cell.y%56,group=j<18?0:j<29?1:2;
  float n=float(j-(group==0?0:group==1?18:29));
  float theta=2.399963*n+.6*float(group);
  float d=sqrt((n+.5)/(group==0?18.:group==1?11.:27.));
  vec2 center=group==0?vec2(-.91,.32):group==1?vec2(-.16,-.48):vec2(.78,.15);
  vec2 p=center+d*vec2(cos(theta),sin(theta))*(group==0?.50:group==1?.41:.66);
  float k=r(uint(j)+213u);
  if(ROOM<1.6)p=vec2(-p.y*min(.88*ROOM,1.),p.x*.66);
  p.y+=.025*sin(T*.68+k*12.);
  a.p=vec3(p.x+.034*sin(PI*s)*sin(T*.58+k*6.),mix(1.12,p.y,s),.18*(k-.5));
  a.loose=.025*(1.-s);
  a.light=cell.y<56?.53*s:0.;
  if(cell.y<56&&cell.x==111){
   float beat=mix(sin(T*(5.6+2.7*k)+k*31.),sin(T*6.86+.44*k),.68*HOLD);
   a.light=0.;a.radius=22.+12.*k;
   a.lamp=1.5+3.1*pow(.5+.5*beat,3.);
   a.line=0.;
  }
  return a;
 }
 if(i==3){
  // The original three cuts of tulle, wound round a moving spindle.
  float kind=r(row+77u),ang=id*2.*PI,rad,w,tail=0.;
  if(kind<.44){ang+=s*(.35+.9*q);rad=1.+(lf-.5)*.17;w=(.55+1.1*q)*sin(PI*s)*1.3;}
  else if(kind<.80){ang+=.10*sin(id*2400.)*s;rad=.30+.72*pow(s,.8);w=1.5*(.25+.75*q)*smoothstep(0.,.25,s);}
  else{tail=s*s;ang-=tail*.55*(.4+q);rad=1.+(.25+1.1*q*q)*tail;w=1.05*(1.-.9*s);}
  float fold=sin(ang*5.+sin(ang*2.)*1.3)*.6+sin(ang*9.+2.)*.22;
  float th=ang+(1.-rad)*1.1+TURN;
  a.p=vec3(cos(th)*rad,.085*fold*smoothstep(.45,1.1,rad)-.16*rad*rad+.10+(lf-.5)*.05
                 +.11*min(SPIN*SPIN,2.)*rad*rad,sin(th)*rad);
  a.loose=1.15*smoothstep(.3,1.05,rad)*(1.+.9*tail);
  a.light=w*.9*.78*(.16+.95*pow(.5+.5*sin(th+.55),1.6));
 }else if(i==7){
  float t=2.*s-1.;
  a.p=vec3(3.1*t,2.4*(id-.5)+.39*sin(t*2.+q*6.+.23*T),lf-.5);
  a.loose=.48;
  a.light=cell.y<36?.9*pow(sin(3.14159*s),2.):0.;
  return a;
 }else if(i==8){
  // 62 curved rows of 191 seats. Both permutations are bijections.
  int seat=rank%11842;
  int columns=ROOM<.95?62:191;
  int rowIndex=seat/columns;
  float aisle=float(seat%columns)/float(columns-1)-.5;
  float t=float(rowIndex)/float(11842/columns-1);
  vec2 j=vec2(r(uint(seat)+83u),r(uint(seat)+911u))-.5;
  float x=aisle*(2.68+.46*t)+.042*sign(aisle)*step(.17,abs(aisle));
  x+=2.22*j.x/float(columns);
  float y=.80-1.68*t+.57*aisle*aisle+j.y*(columns==62?.006:.018);
  a.p=vec3(x*min(1.,.55*ROOM),y,.22*(t-.5));
  a.line=0.;
  if(rank<11842){
   // Scramble within rows before selecting the bright seats.
   int shuffled=rowIndex*columns+(seat+int(h(uint(rowIndex))%uint(columns)))%columns;
   bool bright=(shuffled*4217)%11842<113;
   a.radius=bright?6.8:3.1;
   a.lamp=bright?8.:.88+.67*q;
  }
  return a;
 }else{
  vec4 p=second?texelFetch(A1,cell,0):texelFetch(A0,cell,0);
  vec2 k=second?texelFetch(L1,cell,0).xy:texelFetch(L0,cell,0).xy;
  a.p=p.xyz;a.loose=k.x;a.line=step(0.,k.y);
  if(i==0){
   float sys=clamp(floor((1.-p.y/.62)*1.5),0.,2.);
   float at=sys*2.2+p.x+1.1;
   a.light=6.45*p.w*(1.-smoothstep(DRAW-.05,DRAW,at))*(1.+4.*smoothstep(DRAW-.16,DRAW,at));
   a.p*=1.53;
  }else if(i==4){
   float y=505.-255.*p.y/(1.-p.z/3.2);
   float lit=mix(gaze.x,gaze.y,smoothstep(380.,418.,y));
   lit=mix(lit,gaze.z,smoothstep(515.,572.,y));
   lit=mix(lit,gaze.w,smoothstep(649.,689.,y));
   a.light=p.w*(.31+1.55*lit);
   a.p.xy*=1.16;
  }else if(i==9){a.light=p.w*3.7;}
  else{a.light=p.w*(i==5?1.64:1.92);}
 }
 float kin=r(row*31u+5u),star=.42+3.5*pow(r(uint(cell.y*112+cell.x)*5u+77u),5.);
 float line=kin<.42?0.:.62+4.*pow(max(0.,(kin-.42)/.58),3.);
 a.light*=mix(1.,mix(star,line,a.line),i==0?.15:i==3?.80:i==5||i==6?.55:1.);
 return a;
}

void main(){
 ivec2 cell=ivec2(gl_FragCoord.xy);
 uint row=uint(cell.y);
 int rank=cell.y+((cell.x-offsetFor(cell.y)+112)*31%112)*${ROWS};
 float s=float(cell.x)/111.,id=r(row),mass=r(row*13u+3u);
 Node a=form(From,cell,s,id,rank,false),b=a;
 if(From!=To&&U>0.)b=form(To,cell,s,id,rank,true);
 float order=mix(id,clamp(dot(a.p,GO)*.38+.5,0.,1.),.6);
 float t=smoothstep(.36*order,.64+.36*order,U),fly=4.*t*(1.-t);
 vec3 home=mix(a.p,b.p,t);
 float amp=mix(a.loose,b.loose,t);
 vec3 x=texelFetch(P,cell,0).xyz,v=texelFetch(V,cell,0).xyz;
 if(fly>.0001){
  // The sheet of music grows into the curtain: its staves lengthen, they do not scatter.
  float loose=(From==0&&To==1)||(From==1&&To==0)?.16:1.;
  vec3 arc=vec3(.69*sin(id*23.+s*2.),.81*cos(mass*13.+s*1.6),2.85*mass-.82);
  home+=fly*loose*(arc+.46*GO);
 }
 // Keep the portrait rigid as the last loose threads arrive.
 if(SNAP>.5||(amp==0.&&((From==4&&t==0.)||(To==4&&t==1.)))){x=home;v=vec3(0.);}
 else{
  float wn=mix(13.,5.8,fly)*mix(1.18,.82,mass)*mix(1.,.64-.19*s,min(amp,1.));
  vec3 wind=vec3(0.);
  if(fly>.001)wind=curl(x*1.23+vec3(3.1,T*.15,1.7))*3.8*fly*((From==0&&To==1)||(From==1&&To==0)?.2:1.);
  // After a movement the loose threads swim for three seconds; what is rigid stays rigid.
  if(STIR>.004)wind+=curl(x*.95+vec3(id*.3,T*.42,2.3))*17.*STIR*smoothstep(.01,.18,amp);
  vec3 kick=(GO+vec3(.12,.28,.16))*GUST*(4.2*min(amp,1.)+4.*fly)*(.45+mass);
  v=(v+DT*(wn*wn*(home-x)+wind+kick))/(1.+DT*1.62*wn);
  x+=v*DT;
 }
 float w=mix(a.light,b.light,t)*(1.-.43*fly)*(1.+min(length(v)*.28,.6));
 w+=fly*(.095+.37*id*id);
 w*=mix(1.,.10+.76*smoothstep(.72,.96,r(row+559u)),fly);
 oP=vec4(x,mix(a.radius,b.radius,t));oV=vec4(v,0.);
 oS=vec4(w,amp+.62*fly,mix(a.lamp,b.lamp,t),mix(a.line,b.line,t));
}`

const V=GL+NOISE+walk+`
uniform mat4 M;
uniform float T,PX,BREATH,G,K,EXTRA,B;
uniform vec4 HOVER;
uniform sampler2D P,S;
out vec2 mark;
float r(int k){return float(h(uint(gl_VertexID)*8u+uint(k)))/4294967296.;}
void main(){
 int row=gl_VertexID%${ROWS};
 int i=(offsetFor(row)+47*(gl_VertexID/${ROWS}))%112;
 ivec2 u=ivec2(i,row),next=ivec2(min(i+1,111),row);
 vec4 a=texelFetch(S,u,0),pos=texelFetch(P,u,0);
 bool unique=gl_VertexID<${ROWS*LEN};
 float lamp=unique?a.z:0.;
 if(a.x==0.&&lamp==0.){gl_Position=vec4(2.,2.,0.,1.);gl_PointSize=1.;mark=vec2(0.);return;}
 float f=r(1)*a.w,id=float(h(uint(row)))/4294967296.;
 vec3 p=mix(pos.xyz,texelFetch(P,next,0).xyz,f);
 vec2 l=mix(a.xy,texelFetch(S,next,0).xy,f);
 float k=l.y,w=l.x;
 if(k>.001){
  vec3 o=vec3(id*.42,T*.022+id*.3,id*.2);
  p+=curl(p*1.3+o*.5)*.036*k;p+=curl(p*3.4-o)*.031*k;
  p+=curl(p*8.3+o.yxz*1.7)*.015*k;
  if(EXTRA>.5&&k>.12)p+=curl(p*19.+o*2.)*.006*k;
  p+=(vec3(r(2),r(3),r(4))-.5)*(.006+.075*pow(r(6),7.))*1.15*min(k,1.4);
  float run=id*7.+float(i)/112.*1.2-T*.035;
  w*=mix(1.,.55+1.6*pow(.5+.5*sin(run*6.28318),4.),min(k,1.)*.7*BREATH);
 }
 // Breath: five per cent from the smallest to the largest, once in seven seconds.
 p*=1.+sin(B*.898)*BREATH*.025;
 // One soft wave of light crosses the figure in eleven seconds.
 float wave=dot(p.xy,vec2(.83,.55))-(fract(B/11.)*5.2-2.6);
 float shine=mix(1.,.86+.75*exp(-3.2*wave*wave),BREATH);
 vec4 z=M*vec4(p,1.);
 gl_Position=z;
 vec2 near=(z.xy/max(z.w,.03)-HOVER.xy)*vec2(HOVER.w,1.);
 shine*=1.+2.2*HOVER.z*exp(-6.5*dot(near,near));
 w*=shine;lamp*=mix(1.,shine,.6);
 float dist=max(.03,z.w),nearLens=1.-smoothstep(.15,1.55,dist);
 // A defocused point spreads its light over the disc. Reserve the
  // large circles of confusion for the occasional fleck by the lens.
  float speck=smoothstep(.964,1.,r(7));
  float size=PX*clamp(2.15/dist,.53,2.1)+nearLens*nearLens*(1.3+10.*speck)*K;
 w*=G*min(size*size,1.)*clamp(7.7/(dist*dist),.08,2.4);
 w*=mix(1.,.075+.28*speck,nearLens);
 float d=lamp>0.?max(size,pos.w*K):size;
 gl_PointSize=max(d,1.);
 mark=vec2((w+lamp)*smoothstep(.04,.44,dist),max(nearLens,step(.001,lamp)));
}`
const F=GL+`
in vec2 mark;out vec4 o;
void main(){
 vec2 q=2.*gl_PointCoord-1.;
 float r2=dot(q,q);
 o=vec4(mark.x*mix(1.,.74*exp(-5.*r2)+.26*exp(-19.*r2),mark.y));
}`
const Q=`#version 300 es
void main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0,1);}`
const D=`#version 300 es
precision highp float;uniform sampler2D A;uniform vec2 S;out vec4 o;void main(){vec2 u=gl_FragCoord.xy*S,e=S*.5;float v=0.;
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)v+=min(texture(A,u+vec2(i,j)*e).r,60.)*float((2-abs(i))*(2-abs(j)));o=vec4(v/16.);}`
const specs=[]
const P=(v,f)=>{const i=specs.length;specs.push({v,f});return i}

const source=`${HASH}
uniform sampler2D P,V,S;
uniform mat4 M,OLD;
uniform vec2 grid;
uniform float dt,GUST,ambient;

vec2 screen(mat4 m,vec3 p){
 vec4 q=m*vec4(p,1.);
 return (.5+.5*q.xy/max(.02,q.w))*grid;
}
float thread(uint id,out vec2 pos,out vec2 vel){
 int j=int(id%uint(${LEN*ROWS}));ivec2 cell=ivec2(j%${LEN},j/${LEN});
 vec3 p=texelFetch(P,cell,0).xyz,v=texelFetch(V,cell,0).xyz;
 pos=screen(M,p);
 vec2 next=screen(M,p+v*dt);
 vel=(next-pos+.18*(pos-screen(OLD,p)))/dt;
 vel*=min(1.,grid.y*.88/max(.001,length(vel)));
 vec4 s=texelFetch(S,cell,0);
 return max(0.,s.x+s.z);
}`
const stir=P(GL+source+`
out vec3 impulse;
void main(){
 vec2 p,v;float light=thread(h(uint(gl_VertexID)+73u),p,v);
 float w=smoothstep(.002,.32,light)*smoothstep(.002,.07,length(v)/grid.y);
 impulse=vec3(v,1.)*w;
 gl_Position=vec4(p/grid*2.-1.,0.,1.);gl_PointSize=3.;
}`,GL+`
in vec3 impulse;out vec4 o;
void main(){vec2 r=gl_PointCoord*2.-1.;o=vec4(impulse*max(0.,1.-dot(r,r)),0.);}`)

// Backtrace through last step's air, then take up the motion of the cloth.
const fluid=code=>P(Q,GL+`
uniform sampler2D A,B;
uniform float dt,T,GUST;
out vec4 o;
void main(){
 vec2 grid=vec2(textureSize(A,0)),d=1./grid,u=gl_FragCoord.xy*d;
 vec2 x=vec2(d.x,0),y=vec2(0,d.y);
 ${code}
}`)
const advect=fluid(`
 vec2 v=texture(A,u).xy;
 vec2 mid=texture(A,u-.5*dt*v*d).xy;
 v=texture(A,u-dt*mid*d).xy;
 vec2 breeze=grid.y*vec2(.009*sin(u.y*6.+.44*T),.034+.012*sin(u.x*8.-.33*T));
 breeze.y+=GUST*grid.y*.38;v=mix(v,breeze,1.-exp(-.50*dt));
 vec3 kick=texture(B,u).xyz;
 v=mix(v,kick.xy/max(.001,kick.z),1.-exp(-dt*5.*kick.z/(1.6+kick.z)));
 o=vec4(v,0.,0.);`)
const curl=fluid(`
 float w=texture(A,u+x).y-texture(A,u-x).y-texture(A,u+y).x+texture(A,u-y).x;
 o=vec4(.5*w);`)
const confine=fluid(`
 vec2 n=vec2(abs(texture(B,u+x).r)-abs(texture(B,u-x).r),abs(texture(B,u+y).r)-abs(texture(B,u-y).r));
 vec2 v=texture(A,u).xy+dt*2.4*texture(B,u).r*vec2(n.y,-n.x)/max(.001,length(n));
 o=vec4(v,0.,0.);`)
// Opposite differences for divergence and pressure give the same five-point Laplacian.
const divergence=fluid(`
 vec2 v=texture(A,u).xy;
 o=vec4(v.x-texture(A,u-x).x+v.y-texture(A,u-y).y);`)
const solve=fluid(`
 float sum=texture(A,u+x).r+texture(A,u-x).r+texture(A,u+y).r+texture(A,u-y).r;
 o=vec4(.25*(sum*.999-texture(B,u).r));`)
const project=fluid(`
 float p=texture(B,u).r;
 vec2 v=texture(A,u).xy-(vec2(texture(B,u+x).r,texture(B,u+y).r)-p);
 o=vec4(v*min(1.,grid.y/max(.001,length(v))),0.,0.);`)

// Stagger births. A grain changes its source only while both ends of its life are dark.
const grain=`
uniform int tick;
float rnd(uint i){return float(h(i))/4294967296.;}
void life(uint i,out uint seed,out float age,out float mass){
 float m=rnd(i+41u);
 mass=pow(m,6.);
 uint span=90u+uint(91.*rnd(i+313u));
 if(m>.95)span=181u+uint(120.*rnd(i+17u));
 uint t=uint(tick)+h(i)%span;
 seed=h(i+131071u*(t/span));age=float(t%span)/float(span);
}`
const drift=P(Q,GL+source+grain+`
uniform sampler2D state,air;
out vec4 o;
void main(){
 ivec2 cell=ivec2(gl_FragCoord.xy);
 uint i=uint(cell.y*textureSize(state,0).x+cell.x),seed;float age,m;
 life(i,seed,age,m);
 vec4 a=texelFetch(state,cell,0);vec2 p=a.xy,v=a.zw;
 if(age==0.||tick==0){
   float light=thread(seed,p,v);
   if(rnd(seed+6u)<ambient){
     p=grid*vec2(rnd(seed+7u),rnd(seed+8u));v=vec2(0.);
   }else if(rnd(seed+5u)>light/(light+.16)){o=vec4(-1000.);return;}
   vec2 toss=vec2(rnd(seed+1u),rnd(seed+2u))-.5;
   p+=toss*.85;
   v=v*(.28+.32*rnd(seed+3u))+grid.y*(toss*.082+vec2(0.,.022));
 }
 if(p.x< -10.){o=a;return;}
 float tau=.08+.92*m;
 vec2 wind=texture(air,(p+.5*dt*v)/grid).xy;
 v+=(wind-v)*(1.-exp(-dt/tau));
 o=vec4(p+dt*v,v);
}`)
const dots=P(GL+HASH+grain+`
uniform sampler2D state;
uniform vec2 grid,res;
uniform float scale;
out vec4 mark;
void main(){
 ivec2 s=textureSize(state,0);
 vec4 a=texelFetch(state,ivec2(gl_VertexID%s.x,gl_VertexID/s.x),0);
 uint seed;float age,m;life(uint(gl_VertexID),seed,age,m);
 float fade=smoothstep(0.,.13,age)*(1.-smoothstep(.56,1.,age));
 float radius=scale*(.47+.34*rnd(seed+9u)+.37*m);
 vec2 tail=a.zw*res/grid*(.052*smoothstep(.60,1.,m));
 tail*=min(1.,scale*10./max(.001,length(tail)));
 mark=vec4(tail,radius,fade*(.22+.32*rnd(seed+8u)+1.55*m*m));
 gl_PointSize=ceil(2.*radius+1.+length(tail));
 gl_Position=vec4(2.*a.xy/grid-1.-tail/res,0.,1.);
}`,GL+`
in vec4 mark;out vec4 o;
void main(){
 vec2 v=mark.xy;
 vec2 p=(gl_PointCoord- .5)*vec2(1.,-1.)*ceil(2.*mark.z+1.+length(v));
 float t=clamp(dot(.5*v-p,v)/max(.001,dot(v,v)),0.,1.);
 float d=length(p+v*(t-.5));
 o=vec4(mark.w*(1.-smoothstep(mark.z-.55,mark.z+.55,d))*(1.-t)*(1.-t));
}`)

const halo=P(Q,GL+`
uniform sampler2D B1,B2,B3,B4,B5,Z;
uniform vec2 S;uniform float rise,fall;
out vec4 o;
void main(){
 vec2 u=gl_FragCoord.xy*S;
 float v=.22*texture(B1,u).r+.24*texture(B2,u).r+.24*texture(B3,u).r
        +.24*texture(B4,u).r+.26*texture(B5,u).r;
 float z=texture(Z,u).r;
 o=vec4(mix(z,v,v>z?rise:fall));
}`)

const veil=P(Q,GL+`
uniform vec4 words[6],lamps[3];
uniform vec3 flames;
uniform int nw,nl;
uniform vec2 css,stepUV;
uniform float T,fog;
out vec4 o;
float hash(vec2 p){
 vec3 v=fract(p.xyx*.1031);v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z);
}
float mist(vec2 p){
 vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
void main(){
 vec2 u=gl_FragCoord.xy*stepUV,p=vec2(u.x,1.-u.y)*css;
 float shade=0.,halo=0.,smoke=0.;
 for(int i=0;i<6;i++){
  if(i>=nw)break;
  vec4 box=words[i];
  // A rounded pool of shadow. At all four corners |d|^2 <= 2,
  // even allowing for the quarter-resolution sampling footprint.
  float feather=css.x<700.?30.:clamp(.095*css.y,56.,130.);
  vec2 d=(p-box.xy-.5*box.zw)/(.5*box.zw+.68*feather);
  float r2=.5*dot(d,d);
  float penumbra=exp(-.34*r2-.36*max(0.,r2-1.));
  shade=max(shade,penumbra);
 }
 for(int i=0;i<3;i++){
  if(i>=nl)break;
  vec4 box=lamps[i];
  // light leaks round the word: a rounded box, brightest at its edge, gone within a hand's width
  vec2 d=max(vec2(0.),abs(p-box.xy-.5*box.zw)-.5*box.zw*vec2(.9,.52))/(css.y*.085);
  float r=dot(d,d);
  float flicker=.94+.04*sin(T*2.7+float(i))+.02*sin(T*7.1);
  halo+=flames[i]*flicker*(.62*exp(-r)+.38*exp(-.3*r))*(.55+.45*mist(p/css.y*3.1+vec2(.05*T,float(i)*7.)));
 }
 if(fog>.001){
  vec2 f=u*vec2(3.2,5.7)+vec2(.13,-.09)*T;
  smoke=fog*(.28+.58*mist(f)+.28*mist(f*2.8+.05*T)+.11*mist(f*6.));
 }
 o=vec4(shade,halo,smoke,1.);
}`)
const O=GL+`
uniform sampler2D A,L1,L3,L5,Z,DOTS,veilMap;
uniform float focus,light,BLUE,still,K,T,day,strength;
uniform vec2 S;
out vec4 o;
const float SOFT=.7;
const vec3 WARM=vec3(.69,.46,.24),COOL=vec3(.22,.48,.75);
float noise(vec2 p){
 vec3 a=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
 a+=dot(a,a.yzx+33.33);return 2.*fract((a.x+a.y)*a.z)-1.;
}
float film(vec2 p){
 float t=T/1.65;
 vec2 q=floor(p)+mod(floor(t),128.)*vec2(37.,113.);
 vec2 w=normalize(vec2(1.-fract(t),fract(t)));
 return dot(w,vec2(noise(q),noise(floor(p)+mod(floor(t)+1.,128.)*vec2(37.,113.))));
}
float tone(float d){
 float t=min(1.,log(1.+pow(d,1.1)*7.)/log(64.));
 return t*t*(1.6-.6*t)+t*.12;
}
void main(){
 vec2 u=gl_FragCoord.xy*S,q=gl_FragCoord.xy/K;
 vec2 gap=S*K*vec2(.78,.39);
 float d=mix(texture(A,u).r,texture(L1,u).r*1.25,focus),t=tone(d);
 vec3 veil=texture(veilMap,u).rgb;
 float foot=(1.-u.y)*(1.-u.y)*(1.-BLUE);
 vec3 tint=mix(vec3(.64,.82,1.12),vec3(1.15,.85,.58),foot);
 vec2 edge=vec2(tone(texture(L1,u-gap).r),tone(texture(L1,u+gap).r));
 vec3 c=t*mix(vec3(1.),vec3(.66,.83,1.08),BLUE*(1.-.6*t));
 c+=.16*SOFT*(1.-BLUE)*(WARM-COOL)*(edge.x-edge.y);
 vec2 z=vec2(texture(Z,u-gap*6.).r,texture(Z,u+gap*6.).r);
 z=1.-exp(-.825*pow(z,vec2(1.15)));
 float room=1.-.84*min(t,1.);
 vec3 scatter=mix(WARM*z.x+COOL*z.y,vec3(.5*(z.x+z.y)),BLUE);
 c+=room*SOFT*(tint*scatter*1.03+
     vec3(.19,.109,.056)*foot*foot*.72*smoothstep(0.,.20,z.x+z.y));
 // Keep even the spaces between the marks of a standing figure clear.
 float mask=max(texture(L3,u).r,texture(L5,u).r);
 float clear=1.-mix(.84*smoothstep(.06,.38,mask),smoothstep(.0008,.022,mask),still);
 float dust=light*clear*(1.-exp(-texture(DOTS,u).r))*(1.-min(1.,t));
 c+=dust*mix(vec3(.79,.87,1.),tint,.65)*(1.-clamp(c,0.,1.));
 c*=mix(vec3(1.),vec3(1.13,1.015,.82),day);
 c=mix(c,vec3(.17,.28,.46)*(.42+.74*texture(L5,u).r),clamp(veil.b,0.,.94));
 c=c*strength+veil.g*mix(vec3(.052,.070,.098),vec3(.070,.122,.190),smoothstep(.22,.80,u.y));
 float l=clamp(dot(c,vec3(.25,.60,.15)),0.,1.);
 float g=.78*film(q*1.24)+.68*film(q*.71+vec2(131.,37.));
 c+=g*.83*SOFT*l*(1.-.91*l);
 // Preserve local variation, then compress only the remaining highlights.
 c=pow(clamp(c,0.,1.),vec3(.92));
 float pool=veil.r;
 c*=1.-.68*pool;
 c/=1.+1.68*pool*max(c.x,max(c.y,c.z));
 o=vec4(c,1.);
}`
const ppId=P(V,F),pbId=P(Q,B),pdId=P(Q,D),poId=P(Q,O)

const migrateId=P(Q,GL+`
uniform sampler2D old;
uniform vec2 stepUV,ratio;
out vec4 o;
void main(){
 vec4 a=texture(old,gl_FragCoord.xy*stepUV);
 o=a*ratio.xyxy;
}`)
const probeId=P(Q,GL+'out vec4 o;void main(){o=vec4(.25);}')

function wrapProgram(p){
 const loc={}
 return Object.assign(p,{u:n=>n in loc?loc[n]:loc[n]=gl.getUniformLocation(p,n)})
}
function checkProgram(p,vs,fs){
 if(!gl.getProgramParameter(p,gl.LINK_STATUS)){
  if(lost||gl.isContextLost())throw Error('WebGL context lost')
  if(!gl.getShaderParameter(vs,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(vs)||'Vertex shader error')
  if(!gl.getShaderParameter(fs,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(fs)||'Fragment shader error')
  throw Error(gl.getProgramInfoLog(p)||'Program link error')
 }
 gl.deleteShader(vs);gl.deleteShader(fs)
 return wrapProgram(p)
}
async function compileAll(){
 const out=new Array(specs.length)
 if(parallel){
  // Queue all compiles first, then all links, without touching status.
  const jobs=specs.map(({v,f},index)=>{
   const vs=gl.createShader(gl.VERTEX_SHADER),fs=gl.createShader(gl.FRAGMENT_SHADER)
   gl.shaderSource(vs,v);gl.compileShader(vs)
   gl.shaderSource(fs,f);gl.compileShader(fs)
   return {index,vs,fs,p:null}
  })
  for(const job of jobs){
   const p=gl.createProgram()
   gl.attachShader(p,job.vs);gl.attachShader(p,job.fs);gl.linkProgram(p)
   job.p=p
  }
  gl.flush()
  let pending=jobs
  while(pending.length){
   await nextFrame()
   checkAbort()
   const next=[]
   for(const job of pending){
    const done=gl.getProgramParameter(job.p,parallel.COMPLETION_STATUS_KHR)
    if(done){out[job.index]=checkProgram(job.p,job.vs,job.fs)}
    else if(done===null&&gl.isContextLost())throw Error('WebGL context lost')
    else next.push(job)
   }
   pending=next
  }
 }else{
  // Without parallel compile, build one program per frame.
  for(let i=0;i<specs.length;i++){
   await nextFrame()
   checkAbort()
   const {v,f}=specs[i]
   const vs=gl.createShader(gl.VERTEX_SHADER),fs=gl.createShader(gl.FRAGMENT_SHADER)
   gl.shaderSource(vs,v);gl.compileShader(vs)
   gl.shaderSource(fs,f);gl.compileShader(fs)
   const p=gl.createProgram()
   gl.attachShader(p,vs);gl.attachShader(p,fs);gl.linkProgram(p)
   out[i]=checkProgram(p,vs,fs)
  }
 }
 return out
}

let pp,pb,pd,po,migrate,stirP,advectP,curlP,confineP,divergenceP,solveP,projectP,driftP,dotsP,haloP,veilP
let W,H,width,height,lev,trail,ink,air,forced,temp,spinMap,div,pressure,grains,grid,mask,body
let tick=-1,previous=null,tail=0,fresh=true,turn=0
let quality=levels[level],count=quality.points
function layer(w,h,format=gl.R16F){
 const t=gl.createTexture(),f=gl.createFramebuffer()
 gl.activeTexture(gl.TEXTURE0)
 gl.bindTexture(gl.TEXTURE_2D,t)
 gl.texStorage2D(gl.TEXTURE_2D,1,format,w,h)
 for(const a of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,a,format===gl.RGBA32F?gl.NEAREST:gl.LINEAR)
 for(const a of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,a,gl.CLAMP_TO_EDGE)
 gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0)
 if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE){
  free({t,f})
  if(lost||gl.isContextLost())throw Error('WebGL context lost')
  throw Error('Incomplete float surface')
 }
 return {t,f,w,h}
}
function use(p,l,textures){
 gl.useProgram(p);gl.bindFramebuffer(gl.FRAMEBUFFER,l?.f??null);gl.viewport(0,0,l?.w??W,l?.h??H)
 let i=0
 for(const n in textures){
  gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,textures[n]);gl.uniform1i(p.u(n),i++)
 }
}
const tri=()=>gl.drawArrays(gl.TRIANGLES,0,3)
function points(n){
 gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT)
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.drawArrays(gl.POINTS,0,n);gl.disable(gl.BLEND)
}

// Some drivers expose the extension but cannot actually blend into R16F.
// Read two additive passes once, before allocating the simulation.
function free(l){gl.deleteTexture(l.t);gl.deleteFramebuffer(l.f)}
async function checkBlend(probe){
 const l=layer(1,1)
 try{
  use(probe,l,{})
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);tri();tri();gl.disable(gl.BLEND)
  gl.flush()
  await nextFrame()
  checkAbort()
  const pixel=new Float32Array(4)
  gl.bindFramebuffer(gl.FRAMEBUFFER,l.f)
  gl.readPixels(0,0,1,1,gl.RGBA,gl.FLOAT,pixel)
  if(lost||gl.isContextLost())throw Error('WebGL context lost')
  if(pixel[0]!==.5)throw Error('Half-float blending unavailable')
 }finally{
  if(!lost&&!gl.isContextLost()){free(l);gl.deleteProgram(probe)}
 }
}

function sizeSpec(){
 const d=canvas.getBoundingClientRect()
 const cw=d.width||innerWidth,ch=d.height||innerHeight
 const dprCap=matchMedia('(pointer: coarse)').matches&&Math.min(cw,ch)<600?2:1.5
 const k=Math.min(devicePixelRatio||1,dprCap,quality.dpr,Math.sqrt(quality.pixels/(cw*ch)))
 const w=Math.max(1,Math.round(cw*k)),h=Math.max(1,Math.round(ch*k))
 const scale=quality.grid/Math.max(w,h)
 const next=[Math.max(2,Math.round(scale*w)),Math.max(2,Math.round(scale*h))]
 return {cw,ch,w,h,next}
}
function makeBody(){
 const f=gl.createFramebuffer()
 gl.bindFramebuffer(gl.FRAMEBUFFER,f)
 const t=[gl.RGBA32F,gl.RGBA16F,gl.RGBA16F].map((fmt,i)=>{
  const t=texture(fmt)
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0+i,gl.TEXTURE_2D,t,0)
  return t
 })
 gl.drawBuffers([0,1,2].map(i=>gl.COLOR_ATTACHMENT0+i))
 if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE){
  if(lost||gl.isContextLost())throw Error('WebGL context lost')
  throw Error('Cloth unavailable')
 }
 return {f,t,w:LEN,h:ROWS}
}
async function allocateAll(){
 body=[makeBody()]
 await nextFrame();checkAbort()
 body.push(makeBody())
 await nextFrame();checkAbort()
 const {cw,ch,w,h,next}=sizeSpec()
 width=cw;height=ch;W=canvas.width=w;H=canvas.height=h;grid=next
 lev=[0,1,2,3].map(i=>layer(Math.max(1,W>>i),Math.max(1,H>>i)))
 await nextFrame();checkAbort()
 for(let i=4;i<8;i++)lev.push(layer(Math.max(1,W>>i),Math.max(1,H>>i)))
 await nextFrame();checkAbort()
 trail=[0,1].map(()=>layer(lev[3].w,lev[3].h))
 mask=layer(Math.ceil(width/4),Math.ceil(height/4),gl.RGBA8)
 ink=layer(Math.min(w,Math.round(width*1.25)),Math.min(h,Math.round(height*1.25)))
 await nextFrame();checkAbort()
 air=layer(...grid,gl.RG16F);temp=layer(...grid,gl.RG16F);forced=layer(...grid,gl.RGBA16F);spinMap=layer(...grid)
 await nextFrame();checkAbort()
 div=layer(...grid);pressure=[layer(...grid),layer(...grid)]
 grains=[0,1].map(()=>layer(256,quality.dust/256,gl.RGBA32F))
 await nextFrame();checkAbort()
}

function resize(){
 if(lost||gl.isContextLost())return
 const {cw,ch,w,h,next}=sizeSpec()
 width=cw;height=ch
 if(W===w&&H===h&&next[0]===grid[0]&&next[1]===grid[1]&&grains[0].h===quality.dust/256)return
 const old=air,z=trail?.[tail],dust=grains?.[tick&1]
 if(lev){
  for(const l of [...lev,mask,trail[1-tail],ink,temp,forced,spinMap,div,...pressure,grains[1-(tick&1)]])free(l)
 }
 W=canvas.width=w;H=canvas.height=h
 lev=Array.from({length:8},(_,i)=>layer(Math.max(1,W>>i),Math.max(1,H>>i)))
 trail=[0,1].map(()=>layer(lev[3].w,lev[3].h))
 mask=layer(Math.ceil(width/4),Math.ceil(height/4),gl.RGBA8)
 const ratio=grid?next.map((n,i)=>n/grid[i]):[1,1]
 grid=next
 air=layer(...grid,gl.RG16F);temp=layer(...grid,gl.RG16F);forced=layer(...grid,gl.RGBA16F)
 spinMap=layer(...grid);div=layer(...grid);pressure=[layer(...grid),layer(...grid)]
 grains=[0,1].map(()=>layer(256,quality.dust/256,gl.RGBA32F))
 ink=layer(Math.min(w,Math.round(width*1.25)),Math.min(h,Math.round(height*1.25)))
 function copy(src,dst,r){
  use(migrate,dst,{old:src.t})
  gl.uniform2f(migrate.u('stepUV'),1/dst.w,1/dst.h)
  gl.uniform2fv(migrate.u('ratio'),r);tri();free(src)
 }
 if(old){
  copy(old,air,ratio);copy(z,trail[tail],[1,1]);copy(dust,grains[tick&1],ratio)
 }
}

// Run every program once into tiny targets of the same format and blend state
// as real use so Metal builds its pipelines over several frames before start.
async function warmUp(){
 const tR16=layer(2,2,gl.R16F),tRG16=layer(2,2,gl.RG16F),tRGBA16=layer(2,2,gl.RGBA16F)
 const tRGBA32=layer(2,2,gl.RGBA32F),tRGBA8=layer(2,2,gl.RGBA8)
 const mrtF=gl.createFramebuffer()
 gl.bindFramebuffer(gl.FRAMEBUFFER,mrtF)
 const mrtT=[gl.RGBA32F,gl.RGBA16F,gl.RGBA16F].map((fmt,i)=>{
  const t=gl.createTexture()
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t)
  gl.texStorage2D(gl.TEXTURE_2D,1,fmt,2,2)
  for(const a of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,a,gl.NEAREST)
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0+i,gl.TEXTURE_2D,t,0)
  return t
 })
 gl.drawBuffers([0,1,2].map(i=>gl.COLOR_ATTACHMENT0+i))
 const tMRT={f:mrtF,t:mrtT,w:2,h:2}
 const idM=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1])
 const [srcP,srcV,srcS]=body[0].t
 const srcR16=lev[7].t,srcRG16=air.t,srcRGBA16=forced.t,srcRGBA32=grains[0].t,srcRGBA8=mask.t
 const steps=[
  ()=>{
   use(pb,tMRT,{A0:srcRGBA16,A1:srcRGBA16,L0:srcRG16,L1:srcRG16,P:srcP,V:srcV})
   gl.uniform1i(pb.u('From'),1);gl.uniform1i(pb.u('To'),1)
   gl.uniform3f(pb.u('GO'),0,1,0);gl.uniform4f(pb.u('gaze'),.5,.5,.5,.5)
   gl.uniform1f(pb.u('ROOM'),1);gl.uniform1f(pb.u('T'),8);gl.uniform1f(pb.u('U'),0)
   gl.uniform1f(pb.u('HOLD'),0);gl.uniform1f(pb.u('TURN'),0);gl.uniform1f(pb.u('SPIN'),0)
   gl.uniform1f(pb.u('GUST'),0);gl.uniform1f(pb.u('DRAW'),1);gl.uniform1f(pb.u('SNAP'),1)
   tri()
  },
  ()=>{
   use(pp,tR16,{P:srcP,S:srcS})
   gl.uniformMatrix4fv(pp.u('M'),false,idM);gl.uniform1f(pp.u('T'),8)
   gl.uniform1f(pp.u('BREATH'),0);gl.uniform1f(pp.u('PX'),1)
   gl.uniform1f(pp.u('K'),1);gl.uniform1f(pp.u('EXTRA'),level);gl.uniform1f(pp.u('G'),1)
   points(1)
  },
  ()=>{
   use(po,null,{A:srcR16,L1:srcR16,L3:srcR16,L5:srcR16,Z:srcR16,DOTS:srcR16,veilMap:srcRGBA8})
   gl.viewport(0,0,2,2)
   gl.uniform1f(po.u('focus'),0);gl.uniform1f(po.u('light'),0);gl.uniform1f(po.u('BLUE'),0)
   gl.uniform1f(po.u('still'),1);gl.uniform1f(po.u('K'),1);gl.uniform1f(po.u('T'),8)
   gl.uniform1f(po.u('day'),0);gl.uniform1f(po.u('strength'),0);gl.uniform2f(po.u('S'),.5,.5)
   tri()
   gl.viewport(0,0,W,H);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT)
  },
  ()=>{
   use(veilP,tRGBA8,{})
   gl.uniform2f(veilP.u('css'),2,2);gl.uniform2f(veilP.u('stepUV'),.5,.5)
   gl.uniform1i(veilP.u('nw'),0);gl.uniform1i(veilP.u('nl'),0)
   gl.uniform1f(veilP.u('T'),8);gl.uniform1f(veilP.u('fog'),0);tri()
  },
  ()=>{
   use(driftP,tRGBA32,{P:srcP,V:srcV,S:srcS,state:srcRGBA32,air:srcRG16})
   gl.uniformMatrix4fv(driftP.u('M'),false,idM);gl.uniformMatrix4fv(driftP.u('OLD'),false,idM)
   gl.uniform2f(driftP.u('grid'),2,2);gl.uniform1f(driftP.u('dt'),dt)
   gl.uniform1f(driftP.u('ambient'),0);gl.uniform1i(driftP.u('tick'),0);tri()
  },
  ()=>{
   use(dotsP,tR16,{state:srcRGBA32})
   gl.uniform1i(dotsP.u('tick'),0);gl.uniform2f(dotsP.u('grid'),2,2)
   gl.uniform2f(dotsP.u('res'),2,2);gl.uniform1f(dotsP.u('scale'),1);points(1)
   use(stirP,tRGBA16,{P:srcP,V:srcV,S:srcS})
   gl.uniformMatrix4fv(stirP.u('M'),false,idM);gl.uniformMatrix4fv(stirP.u('OLD'),false,idM)
   gl.uniform2f(stirP.u('grid'),2,2);gl.uniform1f(stirP.u('dt'),dt)
   gl.uniform1f(stirP.u('ambient'),0);points(1)
  },
  ()=>{
   use(pd,tR16,{A:srcR16});gl.uniform2f(pd.u('S'),.5,.5);tri()
   use(haloP,tR16,{B1:srcR16,B2:srcR16,B3:srcR16,B4:srcR16,B5:srcR16,Z:srcR16})
   gl.uniform2f(haloP.u('S'),.5,.5);gl.uniform1f(haloP.u('rise'),1);gl.uniform1f(haloP.u('fall'),1);tri()
  },
  ()=>{
   use(advectP,tRG16,{A:srcRG16,B:srcRGBA16})
   gl.uniform1f(advectP.u('GUST'),0);gl.uniform1f(advectP.u('T'),8);gl.uniform1f(advectP.u('dt'),dt);tri()
   use(curlP,tR16,{A:srcRG16});gl.uniform1f(curlP.u('dt'),dt);tri()
  },
  ()=>{
   use(confineP,tRG16,{A:srcRG16,B:srcR16});gl.uniform1f(confineP.u('dt'),dt);tri()
   use(divergenceP,tR16,{A:srcRG16});gl.uniform1f(divergenceP.u('dt'),dt);tri()
  },
  ()=>{
   use(solveP,tR16,{A:srcR16,B:srcR16});gl.uniform1f(solveP.u('dt'),dt);tri()
   use(projectP,tRG16,{A:srcRG16,B:srcR16});gl.uniform1f(projectP.u('dt'),dt);tri()
  },
  ()=>{
   for(const [dst,src] of [[tRG16,srcRG16],[tR16,srcR16],[tRGBA32,srcRGBA32]]){
    use(migrate,dst,{old:src})
    gl.uniform2f(migrate.u('stepUV'),.5,.5);gl.uniform2f(migrate.u('ratio'),1,1);tri()
   }
  }
 ]
 try{
  for(const run of steps){
   run()
   gl.flush()
   await nextFrame()
   checkAbort()
  }
 }finally{
  if(!lost&&!gl.isContextLost()){
   for(const l of [tR16,tRG16,tRGBA16,tRGBA32,tRGBA8])free(l)
   for(const t of mrtT)gl.deleteTexture(t)
   gl.deleteFramebuffer(mrtF)
  }
 }
}

function breathe(M,T,gust,ambient){
 const [P,V,S]=body[turn].t
 function cloth(p){
  gl.uniformMatrix4fv(p.u('M'),false,M);gl.uniformMatrix4fv(p.u('OLD'),false,previous||M)
  gl.uniform2fv(p.u('grid'),grid);gl.uniform1f(p.u('dt'),dt)
  gl.uniform1f(p.u('ambient'),ambient)
 }
 use(stirP,forced,{P,V,S});cloth(stirP);points(quality.stir)
 function pass(p,l,a,b){
  use(p,l,b?{A:a.t,B:b.t}:{A:a.t});gl.uniform1f(p.u('dt'),dt);tri()
 }
 use(advectP,temp,{A:air.t,B:forced.t});gl.uniform1f(advectP.u('GUST'),gust);gl.uniform1f(advectP.u('T'),T);gl.uniform1f(advectP.u('dt'),dt);tri()
 pass(curlP,spinMap,temp);pass(confineP,air,temp,spinMap);pass(divergenceP,div,air)
 for(let i=0;i<quality.solves;i++)pass(solveP,pressure[1-i%2],pressure[i%2],div)
 pass(projectP,temp,air,pressure[0]);[air,temp]=[temp,air]
 tick++
 use(driftP,grains[tick&1],{P,V,S,state:grains[1-(tick&1)].t,air:air.t})
 cloth(driftP);gl.uniform1i(driftP.u('tick'),tick);tri()
 previous=M
}

const sub=(a,b)=>a.map((v,i)=>v-b[i]),cr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],nm=a=>{const l=Math.hypot(...a);return a.map(v=>v/l)},dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0)
// sx, sy slide the picture off the axis, roll leans it
function view(e,t,fov,roll,sx,sy){const z=nm(sub(e,t)),x0=nm(cr([0,1,0],z)),y0=cr(z,x0),C=Math.cos(roll),N=Math.sin(roll),x=x0.map((v,i)=>v*C+y0[i]*N),y=y0.map((v,i)=>v*C-x0[i]*N),f=1/Math.tan(fov/2),a=W/H,n=.02,r=40
 const m=[f/a,0,0,0,0,f,0,0,-sx,-sy,-(r+n)/(r-n),-1,0,0,-2*r*n/(r-n),0],v=[x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,e),-dot(y,e),-dot(z,e),1],o=new Float32Array(16)
 for(let i=0;i<4;i++)for(let j=0;j<4;j++)for(let k=0;k<4;k++)o[i*4+j]+=m[k*4+j]*v[i*4+k];return o}
const ss=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t

let bootMs=0
try{
 const compiled=await compileAll()
 stirP=compiled[stir];advectP=compiled[advect];curlP=compiled[curl];confineP=compiled[confine]
 divergenceP=compiled[divergence];solveP=compiled[solve];projectP=compiled[project]
 driftP=compiled[drift];dotsP=compiled[dots];haloP=compiled[halo];veilP=compiled[veil]
 pp=compiled[ppId];pb=compiled[pbId];pd=compiled[pdId];po=compiled[poId];migrate=compiled[migrateId]
 gl.bindVertexArray(gl.createVertexArray())
 await checkBlend(compiled[probeId])
 await allocateAll()
 await warmUp()
 await first
 checkAbort()
 resize()
 bootMs=performance.now()-bootStart
}catch(error){
 worker?.terminate();worker=null
 canvas.removeEventListener('webglcontextlost',onLost)
 throw error
}
let clock=0,elapsed=0,due=0,spin=.2,angle=0,px=0,py=0,snap=true,frames=0
let breath=0,drawn=0,steps=0,wasStill=false,held=0
const directions=[[0,1,.24],[.94,.18,0],[-.65,.32,.82],[.28,-.85,.5],
 [-.96,.14,0],[.04,.1,1],[.3,.96,.08],[.94,-.35,.2],[-.26,.78,.72]]
const clamp=x=>Math.min(1,Math.max(0,x))
const wordData=new Float32Array(24),lampData=new Float32Array(12),flames=new Float32Array(3),defaultGaze=[.55,.55,.55,.55]
function draw(delta,state){
 if(lost||gl.isContextLost())return
 let {from,to=from,u=0,hold=0,place=[.5,.5,.75],light=1,words=[],lamps=[],
      push=0,turn:turning=0,stir=0,hover=0,pointer=[0,0],gaze=defaultGaze,still=false}=state
 const index=forms.indexOf(to)
 pendingStill=null
 wanted[0]=from;wanted[1]=to;wanted[2]=forms[index+1]
 load()
 if(still&&(!ready(from)||!ready(to))){
  pendingStill=state
  return
 }
 if(!ready(from)&&!ready(to))return
 if(!ready(from))from=to
 if(!ready(to))to=from
 if(from===to)u=0
 u=clamp(u)
 const i=forms.indexOf(from),j=forms.indexOf(to)
 const a=slots.find(s=>s.name===from)||slots[0],b=slots.find(s=>s.name===to)||slots[0]
 const go=directions[Math.min(i,j)%directions.length]
 const weight=id=>mix(+(i===id),+(j===id),u)
 const flight=4*u*(1-u),skirt=weight(3),empty=weight(7),audience=weight(8)

 const gust=still?0:.6*Math.tanh(push*1.3)
 if(still!==wasStill){snap=true;fresh=true;previous=null;due=0;tick=-1}
 wasStill=still
 if(!still){
  elapsed+=Math.max(0,delta)
  breath+=Math.max(0,Math.min(.1,delta))
  due+=Math.max(0,Math.min(.05,delta))
 }
 const ticks=still?0:Math.floor(due/dt+1e-6)
 due-=ticks*dt
 held+=(hold-held)*(still||snap?1:1-Math.exp(-ticks*dt*14))
 hold=held
 const fog=weight(9)*(1-ss(.01,.98,hold))
 const [cx,cy,heightFraction]=place
 const size=Math.max(.001,heightFraction)
 let M,T
 function camera(){
  // Turn comes from the scroll alone, so a figure rests where the hand left it. Nothing swings back.
  const dive=i===0||j===0?0:flight
  const yaw=.1*(1-weight(0))*(still?0:px)+(still?0:turning)
  const pitch=.09*(still?0:py)+(.82-.56*hold)*skirt+.12*dive*go[1]
  const dist=3.2-dive*(1.38+.36*go[2])
  const eye=[dist*Math.sin(yaw)*Math.cos(pitch),dist*Math.sin(pitch),dist*Math.cos(yaw)*Math.cos(pitch)]
  return view(eye,[0,0,0],2*Math.atan(1/(3.2*size)),-.06*skirt,2*cx-1,1-2*cy)
 }
 // A still evaluation writes the analytic equilibrium directly. It never
 // integrates a spring, advances the pressure field or reads the old halo.
 for(let n=0;n<Math.max(ticks,+(still||snap));n++){
  if(!still&&ticks){
   clock+=dt*(.35+1.2*stir);steps++
   px+=(pointer[0]-px)*.055;py+=(pointer[1]-py)*.055
   const target=.05+.6*stir+1.7*gust
   spin+=(target-spin)*(1-Math.exp(-dt/(Math.abs(target)>Math.abs(spin)?.55:1.5)))
   angle+=spin*dt
   count+=.12*(quality.points-count)
  }
  T=still?8:8+clock
  M=camera()
  const src=body[turn]
  turn^=1
  use(pb,body[turn],{A0:a.a,L0:a.l,A1:b.a,L1:b.l,P:src.t[0],V:src.t[1]})
  gl.uniform1i(pb.u('From'),i);gl.uniform1i(pb.u('To'),j)
  gl.uniform3fv(pb.u('GO'),go);gl.uniform4fv(pb.u('gaze'),gaze??defaultGaze)
  const F=(n,v)=>gl.uniform1f(pb.u(n),v)
  F('ROOM',W/H/size);F('T',T);F('U',u);F('HOLD',hold);F('TURN',still?.4:angle);F('SPIN',still?.2:spin)
  F('GUST',gust);F('STIR',still?0:stir);F('SNAP',+(still||snap))
  F('DRAW',still?7:6.9*clamp(elapsed/1.76+.06))
  tri();snap=false
  if(!still&&ticks)breathe(M,T,gust,.025+.92*empty+.62*fog)
 }
 T=still?8:8+clock
 M??=camera()
 const N=Math.round(still?quality.points:count)
 const k=W/width
 const haze=Math.max(flight,.45*skirt,fog)
 use(pp,lev[0],{P:body[turn].t[0],S:body[turn].t[2]})
 gl.uniformMatrix4fv(pp.u('M'),false,M)
 gl.uniform1f(pp.u('T'),T);gl.uniform1f(pp.u('BREATH'),still?0:1)
 gl.uniform1f(pp.u('B'),breath);gl.uniform4f(pp.u('HOVER'),2*pointer[0],-2*pointer[1],still?0:hover,W/H)
 gl.uniform1f(pp.u('PX'),H/900*1.25)
 gl.uniform1f(pp.u('K'),Math.max(.66,H/900*size/.8))
 gl.uniform1f(pp.u('EXTRA'),level)
 gl.uniform1f(pp.u('G'),.30*(2.5e6/N)*Math.sqrt(W*H/(1440*900))*(H>W?1.35:1)*(1-.28*haze)*Math.min(1.55,Math.max(.27,size/.77)**1.5))
 drawn=audience===1?11842:N
 points(drawn)
 for(let n=1;n<lev.length;n++){
  use(pd,lev[n],{A:lev[n-1].t});gl.uniform2f(pd.u('S'),1/lev[n].w,1/lev[n].h);tri()
 }
 const z=trail[tail],next=trail[tail^=1]
 use(haloP,next,{B1:lev[3].t,B2:lev[4].t,B3:lev[5].t,B4:lev[6].t,B5:lev[7].t,Z:z.t})
 gl.uniform2f(haloP.u('S'),1/next.w,1/next.h)
 gl.uniform1f(haloP.u('rise'),fresh||still?1:1-Math.exp(-9*ticks*dt))
 gl.uniform1f(haloP.u('fall'),fresh||still?1:1-Math.exp(-1.5*ticks*dt));tri();fresh=false
 if(!still&&tick>=0&&audience<1){
  const g=grains[tick&1]
  use(dotsP,ink,{state:g.t});gl.uniform1i(dotsP.u('tick'),tick);gl.uniform2fv(dotsP.u('grid'),grid)
  gl.uniform2f(dotsP.u('res'),ink.w,ink.h);gl.uniform1f(dotsP.u('scale'),ink.w/width);points(g.w*g.h)
 }
 const nw=Math.min(6,words.length),nl=Math.min(3,lamps.length)
 for(let n=0;n<nw;n++)wordData.set(words[n],n*4)
 for(let n=0;n<nl;n++){
  const lm=lamps[n],o=n*4
  lampData[o]=lm[0];lampData[o+1]=lm[1];lampData[o+2]=lm[2];lampData[o+3]=lm[3];flames[n]=lm[4]
 }
 use(veilP,mask,{})
 gl.uniform2f(veilP.u('css'),width,height);gl.uniform2f(veilP.u('stepUV'),1/mask.w,1/mask.h)
 gl.uniform1i(veilP.u('nw'),nw);gl.uniform1i(veilP.u('nl'),nl)
 gl.uniform4fv(veilP.u('words[0]'),wordData);gl.uniform4fv(veilP.u('lamps[0]'),lampData)
 gl.uniform3fv(veilP.u('flames'),flames);gl.uniform1f(veilP.u('T'),T);gl.uniform1f(veilP.u('fog'),fog)
 tri()
 use(po,null,{A:lev[0].t,L1:lev[1].t,L3:lev[3].t,L5:lev[5].t,Z:next.t,DOTS:ink.t,veilMap:mask.t})
 const F=(n,v)=>gl.uniform1f(po.u(n),v)
 F('focus',.36-.26*weight(0)-.26*audience+.45*fog);F('BLUE',weight(6)+weight(9))
 F('strength',clamp(light));F('day',weight(5))
 F('light',still?0:(1-audience)*(.18+.82*Math.max(empty,haze))*(1-.62*weight(0))*ss(0,20,tick))
 F('still',1-ss(.05,.9,haze));F('K',k);F('T',T);gl.uniform2f(po.u('S'),1/W,1/H);tri()
 frames++
}
return {
 draw,resize,ready,
 level(n){
  if(lost||!levels[n]||n===level)return
  level=n;quality=levels[n];resize()
 },
 stats:()=>({level,points:drawn,steps,frames,width:W,height:H,grid:[...grid],solves:quality.solves,
  woven:slots.map(s=>s.name),loading,failed:[...failed],lost,parallel:!!parallel,bootMs:Math.round(bootMs)})
}
}
