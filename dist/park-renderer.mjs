// Dependency-free, static-batched WebGL renderer. World units are metres, Y up.
const TAU = 2 * Math.PI;
const dot = (a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const sub = (a,b) => a.map((v,i)=>v-b[i]);
const unit = a => {const l = Math.hypot(...a) || 1;return a.map(v=>v/l);};
const paint = source => {
  const val = parseInt(/^#[0-9a-f]{6}$/i.test(source) ? source.slice(1) : '94a991', 16);
  return [val>>16,(val>>8)&255,val&255].map(v=>Math.pow(v/255,2.2));
};

function shape(kind,coarse=false){
  const v=[];
  function tri(a,b,c,an,bn,cn){
    const n=unit(cross(sub(b,a),sub(c,a)));
    v.push([a,an||n],[b,bn||n],[c,cn||n]);
  }
  if(kind==='box'){
    const p=[[-.5,-.5,.5],[.5,-.5,.5],[.5,.5,.5],[-.5,.5,.5],[-.5,-.5,-.5],[.5,-.5,-.5],[.5,.5,-.5],[-.5,.5,-.5]];
    for(const [a,b,c,d] of [[0,1,2,3],[5,4,7,6],[1,5,6,2],[4,0,3,7],[3,2,6,7],[4,5,1,0]]){
      tri(p[a],p[b],p[c]);tri(p[a],p[c],p[d]);
    }
  }else if(kind==='sphere'){
    const around=coarse?8:10,bands=coarse?5:7;
    const p=(i,j)=>{const y=Math.cos(j*Math.PI/bands),r=Math.sin(j*Math.PI/bands),a=i*TAU/around;return [.5*r*Math.cos(a),.5*y,.5*r*Math.sin(a)];};
    const t=(a,b,c)=>tri(a,b,c,unit(a),unit(b),unit(c));
    for(let j=0;j<bands;j++)for(let i=0;i<around;i++){
      const a=p(i,j),b=p(i+1,j),c=p(i+1,j+1),d=p(i,j+1);
      if(j>0)t(a,b,c);
      if(j+1<bands)t(a,c,d);
    }
  }else{
    const tip=kind==='cone', count=coarse?8:(tip?9:12);
    const p=(i,y)=>[.5*Math.cos(i*TAU/count),y,.5*Math.sin(i*TAU/count)];
    for(let i=0;i<count;i++){
      const l=p(i,-.5),r=p(i+1,-.5),a=p(i,.5),b=p(i+1,.5);
      tri([0,-.5,0],l,r);
      if(tip){tri(l,[0,.5,0],r);}
      else {tri(l,a,b);tri(l,b,r);tri([0,.5,0],b,a);}
    }
  }
  return v;
}

function rotate([x,y,z],r){
  const [rx,ry,rz]=r??[0,0,0];
  let a=Math.cos(rx),b=Math.sin(rx);
  [y,z]=[a*y-b*z,b*y+a*z];
  a=Math.cos(ry); b=Math.sin(ry);
  [x,z]=[a*x+b*z,a*z-b*x];
  a=Math.cos(rz);b=Math.sin(rz);
  return [a*x-b*y,b*x+a*y,z];
}

function bake(scene){
  const templates = Object.fromEntries(['box','sphere','cylinder','cone'].map(k=>[k,shape(k)]));
  let count=0;
  for(const model of scene) count+=templates[model.kind]?.length||0;
  const vertices=new Float32Array(count*9);
  let i=0;
  for(const model of scene){
    const mesh=templates[model.kind];
    if(!mesh) continue;
    const {position,scale,rotation}=model;
    const color=paint(model.color);
    for(const [p,n] of mesh){
      const q=rotate(p.map((x,a)=>x*scale[a]),rotation);
      const m=unit(rotate(n.map((x,a)=>x/(scale[a]||1)),rotation));
      vertices.set(q.map((x,a)=>x+position[a]),i);vertices.set(m,i+3);vertices.set(color,i+6);i+=9;
    }
  }
  return vertices;
}

function matrices(camera,aspect){
  const {eye,target}=camera;
  const z=unit(sub(eye,target));
  if(Math.hypot(...z)<.9) throw new Error('3D camera must look at a point away from its eye.');
  let hint=camera.up??[0,1,0];
  if(Math.hypot(...cross(hint,z))<.00001)hint=[0,0,-1];
  if(Math.hypot(...cross(hint,z))<.00001)hint=[1,0,0];
  const x=unit(cross(hint,z)), y=cross(z,x);
  const view=[x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1];
  const n=.08,f=360;
  let proj;
  if(camera.orthoSize>0){
    const h=camera.orthoSize, w=h*aspect;
    proj=[2/w,0,0,0,0,2/h,0,0,0,0,-2/(f-n),0,0,0,-(f+n)/(f-n),1];
  }else{
    const d=1/Math.tan((camera.fov??Math.PI/3)*.5);
    proj=[d/aspect,0,0,0,0,d,0,0,0,0,(f+n)/(n-f),-1,0,0,2*f*n/(n-f),0];
  }
  const vp=new Float32Array(16);
  for(let c=0;c<4;c++)for(let r=0;r<4;r++)for(let k=0;k<4;k++)vp[c*4+r]+=proj[k*4+r]*view[c*4+k];
  return vp;
}

const vsSource=`
attribute vec3 aPosition;
attribute vec3 aNormal;
attribute vec3 aColor;
uniform mat4 uViewProjection;
varying vec3 vPosition;
varying vec3 vNormal;
varying vec3 vColor;
void main(void){
  vPosition=aPosition;
  vColor=aColor;
  vNormal=aNormal;
  gl_Position=uViewProjection*vec4(aPosition,1.0);
}`;
const fsSource=`
precision mediump float;
uniform vec3 uEye;
varying vec3 vPosition;
varying vec3 vNormal;
varying vec3 vColor;
void main(void){
  vec3 n=normalize(vNormal);
  vec3 sun=normalize(vec3(-0.56,0.84,-0.42));
  float lambert=max(dot(n,sun),0.0);
  float sky=n.y*0.5+0.5;
  vec3 light=mix(vec3(0.48,0.47,0.46),vec3(0.60,0.68,0.73),sky)+vec3(0.53,0.43,0.33)*lambert;
  vec3 direction=normalize(uEye-vPosition);
  vec3 halfVector=normalize(sun+direction);
  float sunGlint=pow(max(dot(n,halfVector),0.0),28.0)*lambert*0.035;
  vec3 lit=pow(max(vec3(0.0),vColor*light+sunGlint*vec3(1.0,0.83,0.64)),vec3(0.454545));
  float fog=smoothstep(48.0,180.0,distance(uEye,vPosition))*0.38;
  gl_FragColor=vec4(mix(lit,vec3(0.73,0.84,0.80),fog),1.0);
}`;

export function createRenderer(canvas,scene){
  const gl=canvas.getContext('webgl',{alpha:false,antialias:true,depth:true,powerPreference:'low-power'});
  if(!gl) return createSoftwareRenderer(canvas,scene);
  function compile(type,source){
    const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){
      const err=gl.getShaderInfoLog(s);gl.deleteShader(s);throw new Error(err||'WebGL shader failed.');
    }
    return s;
  }
  const program=gl.createProgram(), vs=compile(gl.VERTEX_SHADER,vsSource), fs=compile(gl.FRAGMENT_SHADER,fsSource);
  gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);
  gl.deleteShader(vs);gl.deleteShader(fs);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program)||'WebGL program failed.');
  gl.useProgram(program);
  const vertices=bake(scene);
  const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
  const vCount=vertices.length/9;
  ['aPosition','aNormal','aColor'].forEach((name,i)=>{
    const attr=gl.getAttribLocation(program,name);
    gl.enableVertexAttribArray(attr);gl.vertexAttribPointer(attr,3,gl.FLOAT,false,36,12*i);
  });
  const matrix=gl.getUniformLocation(program,'uViewProjection'), eye=gl.getUniformLocation(program,'uEye');
  gl.enable(gl.DEPTH_TEST);
  gl.clearColor(.73,.84,.80,1);
  let vp, w=0, h=0;
  return {
    backend:'webgl',
    draw(camera){
      const rect=canvas.getBoundingClientRect();
      w=rect.width;h=rect.height;
      if(w<=0||h<=0||gl.isContextLost())return;
      const requestedDpr=Math.min(1.65,globalThis.devicePixelRatio||1);
      const dpr=Math.min(requestedDpr,Math.sqrt(3600000/(w*h)));
      const px=Math.max(1,Math.round(w*dpr)), py=Math.max(1,Math.round(h*dpr));
      if(canvas.width!==px||canvas.height!==py){canvas.width=px;canvas.height=py;}
      vp=matrices(camera,w/h);
      gl.viewport(0,0,px,py);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.uniformMatrix4fv(matrix,false,vp);
      gl.uniform3fv(eye,camera.eye);
      gl.drawArrays(gl.TRIANGLES,0,vCount);
    },
    project([x,y,z]){
      if(!vp||w<=0||h<=0)return {x:0,y:0,visible:false};
      const c=[0,1,2,3].map(i=>vp[i]*x+vp[i+4]*y+vp[i+8]*z+vp[i+12]);
      if(c[3]<=0)return {x:0,y:0,visible:false};
      const [nx,ny,nz]=c.map(v=>v/c[3]);
      return {x:(nx*.5+.5)*w,y:(.5-ny*.5)*h,visible:Math.abs(nx)<=1&&Math.abs(ny)<=1&&Math.abs(nz)<=1};
    }
  };
}

// Software path for browser sessions without a usable WebGL context. Geometry
// still uses the same 3D models, world-space camera, and perspective projection.
function createSoftwareRenderer(canvas,scene){
  const ctx=canvas.getContext('2d',{alpha:false});
  if(!ctx) throw new Error('无法启动 3D 渲染。请尝试启用浏览器的硬件加速。');
  const mesh=Object.fromEntries(['box','sphere','cylinder','cone'].map(k=>[k,shape(k,true)]));
  const triangles=[], sun=unit([-.56,.84,-.42]);
  for(const model of scene){
    const vertices=mesh[model.kind];
    if(!vertices)continue;
    const {position,scale,rotation}=model;
    const color=paint(model.color);
    const painted=vertices.map(([p,n])=>[
      rotate(p.map((x,i)=>x*scale[i]),rotation).map((x,i)=>x+position[i]),
      unit(rotate(n.map((x,i)=>x/(scale[i]||1)),rotation))
    ]);
    // These fixed, nearly flat terrain features are layered before props to
    // avoid long planar triangles erroneously covering nearby visible props.
    const terrain=(Math.max(scale[0],scale[2])>=9 && position[1]<.2 && scale[1]<.3)
      ||(scale[0]>45&&scale[2]>40&&position[1]<0);
    for(let i=0;i<painted.length;i+=3){
      const [[a,an],[b,bn],[c,cn]]=painted.slice(i,i+3);
      const norm=unit(cross(sub(b,a),sub(c,a)));
      const smooth=unit(an.map((v,j)=>v+bn[j]+cn[j]));
      const diffuse=Math.max(0,dot(smooth,sun)), sky=smooth[1]*.5+.5;
      const lit=color.map((v,j)=>Math.min(255,Math.round(255*Math.pow(v*([.48,.47,.46][j]+[.12,.21,.27][j]*sky+[.53,.43,.33][j]*diffuse),.454545))));
      triangles.push({a,b,c,norm,terrain,y:position[1],color:'rgb('+lit.join(',')+')'});
    }
  }
  let vp,w=0,h=0,oldKey='';
  function clipPoint([x,y,z]){
    return [0,1,2,3].map(i=>vp[i]*x+vp[i+4]*y+vp[i+8]*z+vp[i+12]);
  }
  function outcode([x,y,z,s]){
    return (x < -s?1:0)|(x>s?2:0)|(y < -s?4:0)|(y>s?8:0)|(z < -s?16:0)|(z>s?32:0);
  }
  function clipPolygon(poly){
    // Homogeneous clipping, including the near plane, so polygons crossing
    // the eye do not extrapolate out into arbitrarily large 2D coordinates.
    for(const [axis,sign] of [[2,1],[2,-1],[0,1],[0,-1],[1,1],[1,-1]]){
      if(!poly.length)break;
      let a=poly[poly.length-1],da=a[3]+sign*a[axis];
      const next=[];
      for(const b of poly){
        const db=b[3]+sign*b[axis];
        if((da>=0)!==(db>=0)){
          const t=da/(da-db);
          next.push(a.map((v,i)=>v+t*(b[i]-v)));
        }
        if(db>=0)next.push(b);
        a=b;da=db;
      }
      poly=next;
    }
    return poly;
  }
  return {
    backend:'canvas3d',
    draw(camera){
      const rect=canvas.getBoundingClientRect();
      w=rect.width;h=rect.height;
      if(w<=0||h<=0)return;
      // CSS stretches the backing surface modestly on oversized displays.
      const dpr=Math.min(1,Math.sqrt(1250000/(w*h)));
      const px=Math.max(1,Math.round(w*dpr)),py=Math.max(1,Math.round(h*dpr));
      const key=[w,h,px,py,...camera.eye,...camera.target,...(camera.up??[]),camera.fov??null,camera.orthoSize??null].join(',');
      if(oldKey===key&&canvas.width===px&&canvas.height===py)return;
      oldKey=key;
      if(canvas.width!==px||canvas.height!==py){canvas.width=px;canvas.height=py;}
      vp=matrices(camera,w/h);
      const ortho=camera.orthoSize>0, eye=camera.eye;
      const look=ortho?sub(eye,camera.target):null, faces=[];
      for(const t of triangles){
        const n=t.norm;
        if((look?dot(n,look):n[0]*(eye[0]-t.a[0])+n[1]*(eye[1]-t.a[1])+n[2]*(eye[2]-t.a[2]))<=0)continue;
        let points=[clipPoint(t.a),clipPoint(t.b),clipPoint(t.c)];
        const a=outcode(points[0]),b=outcode(points[1]),c=outcode(points[2]);
        if(a&b&c)continue;
        if(a|b|c)points=clipPolygon(points);
        if(points.length<3)continue;
        let d=0;
        for(let i=0;i<points.length;i++){
          const [x,y,z,s]=points[i];
          d+=ortho?z/s:s;
          points[i]=[(x/s*.5+.5)*px,(.5-y/s*.5)*py];
        }
        faces.push([t,points,d/points.length]);
      }
      faces.sort((a,b)=>{
        const ta=a[0],tb=b[0];
        if(ta.terrain!==tb.terrain)return ta.terrain?-1:1;
        if(ta.terrain&&Math.abs(ta.y-tb.y)>.0001)return ta.y-tb.y;
        return b[2]-a[2];
      });
      ctx.fillStyle='#bacfcc';ctx.fillRect(0,0,px,py);
      ctx.lineWidth=.45;ctx.lineJoin='round';
      let currentColor;
      for(const [t,points] of faces){
        ctx.beginPath();ctx.moveTo(...points[0]);
        for(let i=1;i<points.length;i++)ctx.lineTo(...points[i]);
        ctx.closePath();
        if(currentColor!==t.color){currentColor=t.color;ctx.fillStyle=t.color;ctx.strokeStyle=t.color;}
        ctx.fill();ctx.stroke();
      }
    },
    project(point){
      if(!vp||w<=0||h<=0)return {x:0,y:0,visible:false};
      const [x,y,z,s]=clipPoint(point);
      if(s<=0)return {x:0,y:0,visible:false};
      return {x:(x/s*.5+.5)*w,y:(.5-y/s*.5)*h,visible:Math.abs(x)<=s&&Math.abs(y)<=s&&Math.abs(z)<=s};
    }
  };
}
