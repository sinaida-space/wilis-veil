// Will-o’-the-wisps: a flock of lights with weight. Each has its own phrase of gathering, gliding and nearly stopping.
// Distances are in picture half-heights. Times are in seconds.
const SPRING=4.4, DRAG=2.35, WAVE=.76, SPEED_LAG=.38;
const RISE=[1,2], FALL=[2,4];
const hash=i=>{const x=Math.sin(i*91.7+3.1)*43758.5;return x-Math.floor(x);};
const smooth=x=>x*x*(3-2*x);
const duration=(range,o)=>range[0]+o*(range[1]-range[0]);

export function createFlock(n,groups=4){
  const vec=()=>new Float32Array(3*n), scalar=()=>new Float32Array(n);
  const P=vec(),V=vec(),A=vec(),target=vec(),B=scalar(),life=scalar(),energy=scalar();
  const centre=Array.from({length:groups},()=>[0,0,0,0]);
  const traits=Array.from({length:n},(_,i)=>({
    rank:hash(i),delay:.055+WAVE*hash(i+80),phase:6.283*hash(i+220),
    rate:.67+.51*hash(i+301),sign:hash(i+500)<.52?1:-1,
    rise:duration(RISE,hash(i+110)),fall:duration(FALL,hash(i+430))
  }));
  let time=0;
  function seed(goal){
    for(let i=0;i<n;i++){
      const g=goal[i%groups],a=i*3;
      target[a]=g.x; target[a+1]=g.y; target[a+2]=g.z;
      P[a]=g.x+(hash(i+201)-.5)*g.r*1.6;
      P[a+1]=g.y+(hash(i+311)-.5)*g.r;
      P[a+2]=g.z+(hash(i+401)-.5)*g.r*.6;
      // The first group is already burning when the curtain opens.
      life[i]=traits[i].rank<g.on?1:0;
      energy[i]=.32;
    }
  }
  function step(dt,goal,hand,pull=1,scroll=0){
    time+=dt;
    A.fill(0);
    for(const c of centre)c.fill(0);
    for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){
      const a=i*3,b=j*3,dx=P[a]-P[b],dy=P[a+1]-P[b+1],dz=P[a+2]-P[b+2];
      const d2=dx*dx+dy*dy+dz*dz;
      if(d2>.038)continue;
      const d=Math.sqrt(d2+.000001),repel=Math.max(0,.067-d)*12/d;
      const align=i%groups===j%groups?.065*(1-d/.2):0;
      for(let k=0;k<3;k++){
        const f=(P[a+k]-P[b+k])*repel+(V[b+k]-V[a+k])*align;
        A[a+k]+=f; A[b+k]-=f;
      }
    }
    for(let i=0;i<n;i++){
      const a=i*3,g=goal[i%groups],tr=traits[i],c=centre[i%groups];
      const phase=time*tr.rate+tr.phase, pulse=.5+.5*Math.sin(phase);
      const q=phase-.91*Math.cos(phase);
      const f=1-Math.exp(-dt/tr.delay);
      target[a]+=(g.x-target[a])*f;
      target[a+1]+=(g.y-target[a+1])*f;
      target[a+2]+=(g.z-target[a+2])*f;
      const k=SPRING*(.72+.43*pulse)*Math.sqrt(pull);
      A[a]+=k*(target[a]-P[a]+g.r*.83*Math.sin(q))+scroll*.53*tr.sign;
      A[a+1]+=k*(target[a+1]-P[a+1]+g.r*.59*Math.cos(q*1.31))+scroll*(1.15-tr.delay);
      A[a+2]+=k*(target[a+2]-P[a+2]+g.r*.33*Math.cos(q*.81));
      if(hand.on){
        const dx=hand.x-P[a],dy=hand.y-P[a+1];
        const force=hand.on*tr.sign*12*Math.exp(-(dx*dx+dy*dy)/.118);
        A[a]+=dx*force; A[a+1]+=dy*force;
      }
      const drag=Math.exp(-dt*DRAG*(.91+.19*tr.delay));
      for(let j=a;j<a+3;j++){
        V[j]=(V[j]+dt*A[j])*drag;
        P[j]+=dt*V[j];
      }
      const speed=Math.hypot(V[a],V[a+1],V[a+2]);
      energy[i]+=(speed/(speed+.17)-energy[i])*(1-Math.exp(-dt/SPEED_LAG));
      life[i]=Math.max(0,Math.min(1,life[i]+(tr.rank<g.on?dt/tr.rise:-dt/tr.fall)));
      const b=B[i]=smooth(life[i])*(.47+.5*energy[i]+.07*pulse);
      for(let j=0;j<3;j++)c[j]+=P[a+j]*b;
      c[3]+=b;
    }
    for(const c of centre){
      const sum=c[3]||1;
      for(let j=0;j<3;j++)c[j]/=sum;
      c[3]*=groups/n;
    }
  }
  return {n,P,V,B,centre,step,seed};
}
