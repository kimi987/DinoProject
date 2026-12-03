// Procedural low-poly concept geometry. Meters, +Y up, +Z park entrance.
export const exhibits = [
  {id:'triceratops',name:'三角龙林地',center:[-13,0,-10],accent:'#ffc376',description:'穿过林地入口，在橙色观景窗前观察三角龙、水池和树荫。'},
  {id:'stegosaurus',name:'剑龙岩谷',center:[13,0,-10],accent:'#fa9c72',description:'赤砂岩围成晒台与小径，剑龙背板在暖色岩壁前十分醒目。'},
  {id:'hadrosaur',name:'鸭嘴龙湿地',center:[-13,0,11],accent:'#81e5d4',description:'沿木栈道观察浅水、芦苇和鸭嘴龙。'},
  {id:'brachiosaur',name:'腕龙森林',center:[13,0,11],accent:'#afe78b',description:'松林与高树之间留有开阔地，方便观察长颈的腕龙。'}
];
export const scene = [];
const {PI,hypot,cos,sin,asin,atan2,sqrt}=Math;
const add=(kind,position,scale,color,rotation)=>scene.push({kind,position,scale,color,...(rotation?.some(x=>x!==0)?{rotation}:{})});
const box=(x,y,z,w,h,d,c,a=0)=>add('box',[x,y,z],[w,h,d],c,[0,a,0]);
const oval=(x,y,z,w,h,d,c,rx=0,ry=0,rz=0)=>add('sphere',[x,y,z],[w,h,d],c,[rx,ry,rz]);
const disk=(x,y,z,w,h,d,c)=>add('cylinder',[x,y,z],[w,h,d],c);
function rod(a,b,width,color,kind='cylinder',depth=width) {
  const v=b.map((n,i)=>n-a[i]),l=hypot(...v); if(l<1e-6)return;
  const r=[atan2(v[2],v[1]),0,-asin(v[0]/l)];
  add(kind,a.map((n,i)=>(n+b[i])/2),[width,l,depth],color,r);
}
function rail(a,b,y,thick,color,height=thick) {
  const dx=b[0]-a[0],dz=b[1]-a[1];
  box((a[0]+b[0])/2,y,(a[1]+b[1])/2,hypot(dx,dz),height,thick,color,-atan2(dz,dx));
}
const sand='#e8bd85', railWood='#ac693f',postColor='#405c37',orange='#e88041';
const patch=(x,z,w,d,c)=>oval(x,.014,z,w,.07,d,c);
const seed=(()=>{let x=9327;return()=>((x=(1664525*x+1013904223)>>>0)/4294967296)})();
const range=(a,b)=>a+(b-a)*seed();
// Exposed land layer and shallows. A thin beach rim sets the island apart at a glance.
box(0,-1.68,0,130,.12,112,'#167f83');
box(0,-1.58,0,69,.12,54,'#279f9b');
box(0,-.83,0,62,1.5,48,'#8d634c');
box(0,-.18,0,62.4,.26,48.4,'#cb9d65');
box(0,-.09,0,61.8,.18,47.8,'#80a85c');
const path=(x,z,w,d)=>box(x,.025,z,w,.05,d,sand);
path(0,0,6.2,47);path(0,0,60.6,5);path(0,-20,56,2.9);path(0,20,56,2.9);path(-27.6,0,2.85,42.2);path(27.6,0,2.85,42.2);
disk(0,.06,0,12,.12,12,'#d5a578');disk(0,.139,0,11.35,.14,11.35,'#f0c991');
disk(0,.24,0,3.7,.23,3.7,'#c79165');disk(0,.379,0,3.4,.1,3.4,'#6e9b53');
for(let i=0;i<8;i++){
  const a=i*PI/4;
  oval(1.22*cos(a),.53,1.22*sin(a),.72,.4,.65,i%2?'#87a950':'#527743');
  if(i%2===0){box(4.3*cos(a),.34,4.3*sin(a),2.2,.21,.48,railWood,-a+PI/2);}
}
function tree(x,z,k=1,style=0) {
 if(style===1){
   rod([x,0,z],[x,.83*k,z],.30*k,'#875c38');
   [[.62,2.3,1.54,'#446d4d'],[1.15,1.54,1.27,'#5a854d'],[1.7,.96,1.1,'#6d9c59']].forEach(([y,d,h,c])=>add('cone',[x,k*y,z],[k*d,k*h,k*d],c));
   return;
 }
 const roots=[x,0,z],stem=[x+.2*k,1.45*k,z-.10*k];rod(roots,stem,.44*k,'#865538');
 [[-.7,1.8,.23,1.68],[.32,2.57,-.15,2.25],[1.08,2.09,-.2,1.52]].forEach(([dx,y,dz,d],i)=>{
   const tip=[x+dx*k,y*k,z+dz*k];rod(stem,tip,.26*k,'#9b6842');
   oval(...tip,d*k,(.71+i*.06)*k,d*.8*k,['#71924b','#85a652','#618644'][i]);
 });
}
function stones(x,z,k=1,pal=['#a99074','#b7a587','#8d7c69']) {
 [[0,0,1.35,.96,1.2],[.97,.31,.87,.58,.8],[-.79,.44,.68,.47,.75]].forEach(([dx,dz,w,h,d],i)=>
  oval(x+dx*k,h*.37*k,z+dz*k,w*k,h*k,d*k,pal[i],-.07,i*.53,.16-i*.11));
}
function pond(x,z,k=1) {
 oval(x,.06,z,4.65*k,.32,3.0*k,'#cfa477',0,.22);
 oval(x,.17,z,4.32*k,.24,2.72*k,'#e3b67e',0,.22);
 oval(x,.29,z,3.96*k,.044,2.39*k,'#4dbba8',0,.22);
 oval(x+.33*k,.316,z+.11*k,1.38*k,.022,.093*k,'#8fdfca',0,.22);
}
function trough(x,z) {
 box(x,.38,z,2.3,.17,1.13,'#9a582e');
 for(const dx of [-.94,.94])for(const dz of [-.41,.41])box(x+dx,.23,z+dz,.23,.46,.22,'#a45d33');
 for(const dz of [-.51,.51])box(x,.59,z+dz,2.46,.42,.13,'#c87b41');
 for(const dx of [-1.14,1.14])box(x+dx,.59,z,.13,.42,1.0,'#d38a46');
 for(let i=0;i<8;i++){const a=i*.78; oval(x+.31*cos(a),.58,z+.22*sin(a),.59,.15,.27,i%2?'#a1bc52':'#6c993e',0,a,.11);}
}
function gate(x,z){
 for(const dx of [-1.34,1.34])box(x+dx,.87,z,.33,1.70,.36,postColor);
 box(x,.76,z,2.48,1.35,.2,'#94a259');
 for(const y of [.17,1.33])box(x,y,z+.133,2.55,.17,.089,'#dec295');
 rod([x-1.05,.24,z+.14],[x+1.07,1.31,z+.14],.17,'#e3c992','box');
}
function windowAt(x,z) {
 const w=3.45; for(const dx of [-w/2,w/2]){
   box(x+dx,1.04,z,.19,2.16,.25,orange);
   box(x+dx,.095,z,.53,.19,.63,'#a96643');
 }
 for(const y of [.56,2.14])box(x,y,z,w+.18,.16,.23,orange);
 // Open center: the viewing aperture remains unobstructed for first-person sight lines.
}
function fence(cx,cz,frontZ) {
 const xL=cx-9.2,xR=cx+9.2,backZ=frontZ-13.25;
 const railsBetween=(a,b,n)=>{for(let i=0;i<n;i++){
   const p=a.map((v,j)=>v+(b[j]-v)*i/n),q=a.map((v,j)=>v+(b[j]-v)*(i+1)/n);
   for(const y of [.48,.98])rail(p,q,y,.17,railWood,.17);
   box(p[0],.69,p[1],.32,1.40,.32,postColor);
 }};
 railsBetween([xL,backZ],[cx-1.31,backZ],3);gate(cx,backZ);railsBetween([cx+1.31,backZ],[xR,backZ],3);
 railsBetween([xR,backZ],[xR,frontZ],5);
 railsBetween([xR,frontZ],[cx+1.73,frontZ],3);
 windowAt(cx,frontZ);railsBetween([cx-1.73,frontZ],[xL,frontZ],3);
 railsBetween([xL,frontZ],[xL,backZ],5);
}
for(const e of exhibits) {
 const [x,,z]=e.center;
 const p=e.id==='stegosaurus'?'#c78d58':e.id==='hadrosaur'?'#75985a':'#789d56';
 box(x,.003,z,18.6,.031,13.5,p);
 fence(x,z,z+7);
}
tree(-19.8,-13.6,1.72);tree(-19.8,-8.15,.72);tree(-7,-13.6,.99);stones(-6.1,-12,1.28);
patch(-13.1,-9.4,11,8.8,'#b5ac70');pond(-7.45,-6.65,1.02);trough(-17.05,-5.6);
patch(12.9,-9.4,13.6,10.2,'#d7a06b');stones(17.7,-13.2,2.1,['#bf7951','#d28c61','#a76f4a']);
stones(8,-12.8,1.41,['#b97051','#d58d60','#ac724b']);stones(18.7,-6.9,1.43,['#bd7d54','#d69860','#ae6e50']);stones(6.4,-5.4,.77,['#bd7d54','#d69860','#ae6e50']);
pond(-18.2,10.6,1.3);pond(-7.2,14.3,1.22);
for(const [x,z] of [[-20.4,11.8],[-18.7,9.2],[-9.2,12.9],[-6.4,15.2],[-20.2,9.25]]) {
 for(let i=0;i<5;i++){
  const dx=range(-.44,.44),dz=range(-.4,.4),h=range(.39,.86);rod([x+dx,.1,z+dz],[x+dx*.76,h,z+dz*.76],.058,'#597e48');
 }
}
box(-18.26,.31,14.4,4.18,.19,1.4,'#b67a4b');box(-16.85,.31,15.38,1.4,.19,2.65,'#c48b57');
for(const [x,z,k,style] of [[19,7.5,1.39,1],[16,6.7,1.31,1],[7.1,10,1.5,1],[19.2,13,1.55,0],[19.6,16,1.35,1],[6.8,15.1,.93,0],[9,7.7,.9,1]])tree(x,z,k,style);
stones(16,9,1.3);stones(17.8,15.2,.82);rod([7,.31,15.82],[10.2,.29,16.3],.56,'#a77148','cylinder');
// Dinosaur building blocks use local +Z forward and get transformed as one character.
function creature(cx,cz,yaw,build){
 const p=(x,y,z)=>[cx+x*cos(yaw)+z*sin(yaw),y,cz-x*sin(yaw)+z*cos(yaw)];
 const ell=(x,y,z,w,h,d,c,rx=0)=>add('sphere',p(x,y,z),[w,h,d],c,[rx,yaw,0]);
 const cone=(a,b,d,c)=>rod(p(...a),p(...b),d,c,'cone');
 const limb=(x,z,r,h,c,foot)=>{ell(x,h*.55,z,r,h,r*1.11,c);ell(x,.21,z+.11,r*1.08,.36,r*1.20,foot);};
 return build({ell,cone,limb});
}
const sage='#8fa85e', sageL='#a9b975', darkSage='#617849', tan='#e8c38e', tooth='#fff2c8', rust='#dc8454';
creature(-13.0,-7.15,.23,({ell,cone,limb})=>{
 for(const x of [-.81,.81])for(const z of [-1.03,.99])limb(x,z,.67,1.64,z<0?darkSage:sage,tan);
 ell(0,1.38,-.03,2.42,1.84,3.45,sage);ell(0,.93,.15,1.93,1.11,2.77,sageL);
 cone([0,1.43,-1.43],[0,1.02,-3.07],1.08,darkSage);
 ell(0,1.88,1.39,1.57,1.49,.59,'#a95d42');ell(0,2.00,1.54,2.45,1.88,.51,rust);
 for(let i=0;i<7;i++){const a=i*PI/6;ell(cos(a)*1.17,2.08+sin(a)*.84,1.57,.26,.28,.23,tan);}
 ell(0,1.55,1.91,1.48,1.13,1.25,sageL);ell(0,1.31,2.28,1.02,.61,.67,sage);
 ell(0,1.19,2.62,.61,.34,.57,tan);
 for(const s of [-1,1]){
  ell(s*.60,1.72,2.25,.22,.23,.24,'#4c4029');ell(s*.64,1.77,2.34,.077,.076,.076,tooth);
  cone([s*.43,1.95,2.13],[s*.55,2.36,2.93],.36,tooth);
 }
 cone([0,1.55,2.53],[0,1.87,2.94],.37,tooth);
});
creature(12.7,-8.5,-.68,({ell,cone,limb})=>{
 for(const x of [-.68,.68]) for(const z of [-.91,1.04])limb(x,z,z<0?.63:.52,z<0?1.52:1.16,'#75804a',darkSage);
 ell(0,1.48,0,2.07,1.87,3.49,'#9fa459',.16);
 ell(0,1.08,1.65,.91,.66,.95,'#859556');ell(0,.97,1.94,.73,.34,.68,'#aeb878');
 for(const s of [-1,1])ell(s*.35,1.18,1.9,.16,.17,.19,'#403923');
 cone([0,1.53,-1.23],[0,1.04,-3.48],1.1,darkSage);
 for(let i=0;i<7;i++){const z=1.08-i*.55,y=2.28+.25*sin(i*.6);cone([0,y-.22,z],[0,y+.66,z-.20],.67+(i%2)*.19,i%2?'#e89b58':'#cf7647');}
 for(const side of [-1,1])for(let i=0;i<2;i++)cone([0,1.23,-2.9-i*.35],[side*.57,1.7,-3.28-i*.36],.24,tan);
});
creature(-12.95,10.35,.97,({ell,cone,limb})=>{
 for(const x of [-.63,.63]){limb(x,-.1,.61,1.75,'#ae7b43','#765336');ell(x,.96,1.0,.22,.92,.27,'#b9864d',-.35);}
 ell(0,1.64,-.18,1.72,1.41,3.0,'#c99655',-.22);cone([0,1.8,-1.22],[0,1.20,-3.37],.88,'#b48455');
 ell(0,1.36,1.48,.87,1.61,.91,'#ca9e5d',-.57);
 ell(0,2.07,1.54,.91,.73,1.09,'#ddb374');ell(0,1.96,1.99,.69,.35,.7,'#a56d40');
 ell(0,2.45,1.19,.39,.50,1.29,rust,.40);
 for(const s of [-1,1])ell(s*.40,2.15,1.78,.14,.17,.16,'#4c382c');
});
creature(13.3,11.85,-.48,({ell,cone,limb})=>{
 for(const x of [-.83,.83])for(const z of [-.88,1.10])limb(x,z,.65,z>0?2.11:1.75,z>0?'#869775':'#798469','#536d54');
 ell(0,1.92,-.10,2.3,1.72,3.9,'#95a584',-.13);cone([0,1.52,-1.68],[0,.91,-4.02],.98,'#75896a');
 ell(0,2.47,1.18,1.16,2.19,1.04,'#9cac87',-.28);ell(0,3.52,1.46,.84,2.49,.83,'#acb28b',-.27);
 ell(0,4.66,1.79,.83,.73,1.3,'#aab68b');ell(0,4.54,2.17,.72,.49,.81,'#b9be92');
 for(const s of [-1,1])ell(s*.37,4.76,2.03,.13,.126,.13,'#3d4c38');
});
// Entrance, bridge, lamps and shoreline accents. These stay outside the walk corridor.
box(0,-.12,24,5.25,.35,7.1,'#bd936c');
for(let i=0;i<9;i++)box(0,.077,22.05+i*.53,5.15,.06,.48,'#ddba87');
for(const x of [-2.52,2.52]){
 box(x,1.14,21.15,.56,2.3,.62,'#ab704d');
 box(x,2.35,21.15,.85,.35,.81,'#e7ab6a');
}
box(0,2.26,21.15,5.2,.39,.56,'#c47e55');
for(const x of [-3.7,3.7])for(const z of [15.9,21])
 {box(x,.82,z,.12,1.65,.12,'#46605a');box(x,1.68,z,.28,.28,.27,'#ffdb8d');box(x,1.86,z,.40,.08,.40,'#46605a');}
for(let i=0;i<18;i++){
 const x=range(-27,27),z=(i%2?-1:1)*range(21.9,22.75);
 if(Math.abs(x)<4 && z>0)continue;
 const k=range(.45,.86);oval(x,.24,z,k,.47*k,k*.84,i%3===0?'#71954d':'#588548');
}
