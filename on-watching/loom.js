import {picture} from './weave.js'
const ss=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)},lum=(r,g,b)=>.3*r+.5*g+.2*b

const cross=(x,y)=>(x>45&&x<335&&y>440&&y<800)||(x>1185&&x<1372&&y>468&&y<790&&x>1000+(y-330)*.52+12)||(x>440&&x<530&&y>655&&y<815)
function landscape(name,w,h,day){
 return {src:'img/'+name+'.webp',depth:'img/'+name+'-depth-hq.webp',
  full:w,crop:[0,0,w,h],W:day?1280:1060,centre:[w/2,h/2],unit:2/h,
  tone:(r,g,b)=>Math.max(0,(lum(r,g,b)-(day?.25:.19))/.78)**(day?1.5:1.7),
  inside:()=>true,cloth:(x,y)=>.02,
  fade:(x,y)=>ss(1.02,.62,Math.hypot((x/w-.5)*2,(y/h-.5)*2)+.07*Math.sin(x*.021+y*.013)+.05*Math.sin(y*.037-x*.009)),
  zero:.5,relief:.78,ref:3.2,grain:1,fine:1.2,base:0,long:0,short:.16,exact:.9,crisp:1.1,gain:day?6.5:5}
}

self.onmessage=async({data:{name,ROWS,LEN}})=>{
 const forms={
 village:landscape('village',1845,939,true),
 forest:landscape('clearing-detail',1140,860,false),
 score:{src:'src/score.webp',full:945,crop:[95,165,775,480],W:1100,tone:(r,g,b)=>Math.min(1,Math.max(0,(.74-lum(r,g,b))*2.4)),inside:(x,y)=>x>110&&x<850&&y>178,exact:.62,fine:1.3,cloth:()=>.0,centre:[480,405],unit:1/345,relief:0,grain:1,base:0,short:.55,long:0,k:1,form:0},
 grisi:{src:'src/grisi.webp',depth:'src/grisi-depth.webp',full:879,crop:[112,155,626,600],W:860,island:[420,500],tone:(r,g,b)=>Math.pow(Math.max(0,(lum(r,g,b)-.20)/.70),1.9),
  inside:(x,y,d)=>d>.215&&x>190&&x<682&&y>295&&y<740&&!(x<337&&y>555)&&!(x>587&&y<385),
  cloth:(x,y)=>ss(-12,45,(x-318)*.62+(y-470)*.78+(x>395&&y<470?(x-395)*.35:0))*(1-ss(570,600,y)*ss(490,530,x)*.9),leave:(x,y)=>ss(395,545,x+(y-560)*.25),
  centre:[430,505],unit:1/255,relief:2.0,zero:.40,ref:3.2,flatFace:true,wind:[.97,-.10],free:.30,k:.62,exact:.55,crisp:1.3,calm:2,grain:4,face:(x,y)=>ss(52,30,Math.hypot(x-292,(y-358)*.85))},
 cover:{src:'src/cover.webp',depth:'src/cover-depth.webp',full:1456,crop:[30,0,1400,816],W:1400,tone:(r,g,b)=>{const t=Math.max(0,r*1.05-.06);return .8*Math.pow(t,1.35)+1.25*Math.pow(t,4)},
  inside:(x,y,d,l)=>cross(x,y)?l>.05:l>.004&&(y<330?x>520&&x<1112:x>(y>520?448:585)&&x<Math.max(y<470?1100:0,1000+(y-330)*.52)),
  cloth:(x,y)=>cross(x,y)?.05:ss(105,210,Math.hypot(x-745,(y-130)*.9))*(1-.9*ss(210,110,Math.hypot((x-660)*.75,y-600))),leave:(x,y)=>ss(880,1100,x+y*.1),
  centre:[815,420],unit:1/390,relief:1.0,zero:.5,ref:3.2,even:4,wind:[.85,.32],free:.16,k:1.0,loose:.34,trail:.16,exact:.72,crisp:2.4,smooth:1,calm:3,grain:5,fade:(x,y)=>cross(x,y)?2.1*(1-ss(690,800,y)):(1-ss(715,814,y))*(1+.9*ss(330,250,y)*Math.max(ss(890,960,x),ss(650,610,x))),face:(x,y)=>cross(x,y)?1:Math.max(ss(125,85,Math.hypot(x-745,y-135)),ss(125,85,Math.hypot((x-760)*.95,y-560)),ss(135,95,Math.hypot((x-540)*.9,y-650))),guide:(x,y)=>{const dx=x-742,dy=y-10,l=Math.hypot(dx,dy)||1,fl=ss(150,70,Math.hypot((x-745)*.9,y-560))+ss(110,60,Math.hypot(x-520,y-650));return[dx/l*.8,dy/l,.85*(1-Math.min(1,fl))*ss(60,200,l)]}}
 }
 const f=forms[name]
 // Cap peak worker memory, especially for the two wide prints.
 f.W=Math.min(f.W,ROWS<2000?700:ROWS<4000?940:1280)
 const [a,b]=await picture(f,ROWS,LEN)
 if(f.gain)for(let i=3;i<a.length;i+=4)a[i]*=f.gain*(ROWS>4000?1.7:1)
 self.postMessage([a,b],[a.buffer,b.buffer])
}
