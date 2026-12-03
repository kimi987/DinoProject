import {scene, exhibits} from './park-scene.mjs';
import {createRenderer} from './park-renderer.mjs';
import {createControls} from './park-controls.mjs';

const get = id => document.getElementById(id);
const canvas = get('park'), pins = get('pins'), notices = get('notice');
const colors=['#ffd085','#ffab81','#a7e6df','#c4e49b'];
const descriptions=['沿游客步道看三角龙、喂食槽和饮水池。原型开放第一人称游览。','沿环路俯瞰砂岩层台和剑龙背板。步行游览暂未开放。','从上空看水塘、芦苇和栈道之间的鸭嘴龙。步行游览暂未开放。','环绕观察高树和腕龙的轮廓。步行游览暂未开放。'];
const buttons=[];
let picked = 0, mode='overview', renderer, controls, prev=0, lastView='';
function select(index, move) {
  if(mode==='walk') return;
  picked=index;
  for(let i=0;i<buttons.length;i++)for(const element of buttons[i])element.setAttribute('aria-pressed',String(i===picked));
  get('selectedTag').textContent='EXHIBIT '+String(index+1).padStart(2,'0');
  get('selectedName').textContent=exhibits[index].name;
  get('selectedDesc').textContent=descriptions[index];
  get('walk').disabled=index!==0 || !controls;
  get('walk').textContent=index===0?'步行游览':'步行游览未开放';
  if(move)controls?.focus(exhibits[index].center);
}
function onModeChange(next){
  mode=next;
  const walking=mode==='walk';
  document.body.classList.toggle('walking',walking);
  get('cameraMode').textContent=walking?'第一人称 · 三角龙林地':'全园俯视';
  get('shortcuts').textContent=walking?'WASD 或方向键移动 · 拖动看向四周 · Esc 返回':'拖动旋转 · 滚轮缩放 · 点击展区定位';
  for(const id of ['pad','back','crosshair'])get(id).hidden=!walking;
  for(const id of ['orbit','pins','list','walk','compass'])get(id).hidden=walking;
  if(walking)canvas.focus({preventScroll:true});
  else get('rotateRight').focus({preventScroll:true});
}
exhibits.forEach((z,i)=>{
  const elements=[document.createElement('button'),document.createElement('button')];
  elements.forEach((b,j)=>{
    b.type='button';b.className=j?'card':'pin';b.style.setProperty('--chip',colors[i]);
    b.setAttribute('aria-label',`${j?'选择':'定位到'}${z.name}`);
    const num=document.createElement('b'), label=document.createElement(j?'span':'small');
    num.textContent=String(i+1).padStart(2,'0');label.textContent=z.name;b.append(num,label);b.onclick=()=>select(i,true);
    (j?get('list'):pins).append(b);
  });
  buttons.push(elements);
});
try{
 renderer=createRenderer(canvas,scene);
 controls=createControls(canvas,{onModeChange,keyboardScope:get('pad')});
 const frame=time=>{
   const dt=prev?Math.min(.05,(time-prev)/1000):0;prev=time;
   controls.step(dt);
   const camera=controls.getCamera(), key=JSON.stringify([camera,canvas.clientWidth,canvas.clientHeight,devicePixelRatio]);
   if(key!==lastView){
     lastView=key;renderer.draw(camera);
     if(mode!=='walk'){
       const [tx,ty,tz]=camera.target, center=renderer.project([tx,ty,tz]), north=renderer.project([tx,ty,tz-1]);
       get('compass').style.transform='rotate('+Math.atan2(north.x-center.x,center.y-north.y)+'rad)';
       for(let i=0;i<exhibits.length;i++){
         const [x,y,z]=exhibits[i].center, p=renderer.project([x,y+.45,z+4]), b=buttons[i][0];
         b.hidden=!p.visible;if(p.visible){b.style.left=p.x+'px';b.style.top=p.y+'px';}
       }
     }
   }
   requestAnimationFrame(frame);
 };
 // First draw synchronously so WebGL diagnostics cannot falsely report ready.
 renderer.draw(controls.getCamera());
 requestAnimationFrame(frame);
 canvas.dataset.ready='true';
 canvas.dataset.renderer=renderer.backend || 'webgl';
}catch(err){
 console.error('3D initialization failed',err);
 notices.hidden=false;notices.textContent='当前浏览器无法启动 WebGL。可用支持 WebGL 的浏览器重新打开。';
 get('orbit').hidden=true;pins.hidden=true;
}
canvas.addEventListener('webglcontextlost',()=>{notices.hidden=false;notices.textContent='3D 显示已中断，请刷新页面恢复。';});
get('rotateLeft').onclick=()=>controls?.rotate(-Math.PI/5);
get('rotateRight').onclick=()=>controls?.rotate(Math.PI/5);
get('reset').onclick=()=>controls?.reset();
get('walk').onclick=()=>controls?.walk();
get('back').onclick=()=>controls?.overview();
get('pad').addEventListener('click',e=>{const b=e.target.closest('button');if(b){controls?.nudge(+b.dataset.dx,+b.dataset.dz);canvas.focus({preventScroll:true});}});
select(0,false);
