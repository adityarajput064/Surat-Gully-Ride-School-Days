// Local WebGL driving world. Coordinates are metres, Y is up.
const $=id=>document.getElementById(id), canvas=$('scene');
const gl=canvas.getContext('webgl',{antialias:true,alpha:true});
const names=['Aditya','Sadik','Sahil','Vinit','Kundan','Jagdish','Ganesh','Jaydip','Siddharth','Parv','Saurav'];
const places=['G.P. Navsari','S.S. Gandhi College','K.J. Polytechnic','Gandhi Agriculture University','Surat Bazaar'];
const zones=['Old Surat','Adajan–Pal','Vesu–Dumas','Katargam','Hazira','City Light','Khajod','Sarthana'];
// District centres on the compressed game grid.
const districtCentres=[[0,1],[-2,1], [2,-2],[1,3],[-3,0],[1,-1],[0,-3],[3,2]];
const districtColors=[0xb6a780,0x9eae8d,0xdac293,0xb5a48c,0x9c9c8e,0xb6b6a8,0xaaa89f,0x829e68];
const homeBlocks=[[-1,-1],[0,2],[2,0],[-2,0],[1,2],[-1,2],[2,-1],[0,-2],[-3,1],[3,1],[1,-3]];
const friends=names.map((name,i)=>({name,x:homeBlocks[i][0]*100+30,z:homeBlocks[i][1]*100+30,said:-100}));
const lines=[
 ['Arre bhai, chai peene chale?','Aaj ka ride kaisa chal raha hai?'],
 ['Kem chho bhai! Sab majama?','Kal milte hain, ride sambhal ke!'],
 ['Bhai, college ka kya plan hai?','Aaj market mein kaafi rush hai.'],
 ['Sun, break mein milte hain.','Weather mast hai aaj!'],
 ['Bhai, thoda dheere chalana.','Chal, ek round aur lagate hain.'],
 ['Arey dost, kidhar ja raha hai?','Aaj chai meri taraf se!'],
 ['Kem chhe! Ghar pe aa jana.','Bhai, delivery ho gayi?'],
 ['Bhai, kya scene hai aaj?','Aaj road pe traffic zyada hai.'],
 ['Hey dost, sab theek?','Chal garden ke paas milte hain.'],
 ['Bhai, baad mein baat karte hain.','Aaj ka din mast hai!'],
 ['Arey bhai, ride safe!','Milte hain market mein.']
];
let selectedVehicle='bike',walking=false,lastTalk=-100,talkTimer;
let cameraMode='chase';
$('cameraSelect').onchange=()=>{cameraMode=$('cameraSelect').value;cameraYaw=bike.yaw};
let parkedKinds=['bike','scooter','car','suv','auto','truck','bus'];
function parkedAt(i,j){
 let n=((i*3+j*11)%7+7)%7;
 return {x:i*100+12,z:j*100+12,kind:parkedKinds[n]};
}
function nearbyParked(){
 let i=Math.round((bike.x-12)/100),j=Math.round((bike.z-12)/100),p=parkedAt(i,j);
 return Math.hypot(p.x-bike.x,p.z-bike.z)<8?p:null;
}
function toggleMount(){
 if(!playing)return;
 if(walking){
  let p=nearbyParked();
  if(!p){$('friendTalk').textContent='Parked vehicle ke paas jaakar Enter dabao.';$('friendTalk').hidden=false;clearTimeout(talkTimer);talkTimer=setTimeout(()=>{$('friendTalk').hidden=true},3500);return}
  selectedVehicle=p.kind;$('vehicleSelect').value=p.kind;bike.x=p.x;bike.z=p.z;
 }
 walking=!walking;bike.v=0;keys.clear();
 $('dismount').textContent=walking?'🏍️ Enter vehicle':'🚶 Get off';
 $('exitVehicle').textContent=walking?'🏍️ Enter vehicle':'🚶 Get off vehicle';
}
$('dismount').onclick=$('exitVehicle').onclick=toggleMount;
addEventListener('keydown',e=>{if(e.key==='Enter'&&playing&&!['INPUT','SELECT','BUTTON'].includes(e.target.tagName))toggleMount()});
$('vehicleSelect').onchange=()=>{selectedVehicle=$('vehicleSelect').value;keys.clear();bike.v=0;walking=false;$('dismount').textContent='🚶 Get off';$('exitVehicle').textContent='🚶 Get off vehicle'};
$('volume').oninput=()=>{if(masterAudio&&ctx)masterAudio.gain.setTargetAtTime(sound?Number($('volume').value)/100:0,ctx.currentTime,.08)};
function talkToFriend(t){
 if(!playing||t-lastTalk<4)return;
 let nearby=friends.map((f,i)=>({f,i,pos:friendPos(f,i,t)})).filter(v=>Math.hypot(v.pos[0]-bike.x,v.pos[1]-bike.z)<11).sort((a,b)=>Math.hypot(a.pos[0]-bike.x,a.pos[1]-bike.z)-Math.hypot(b.pos[0]-bike.x,b.pos[1]-bike.z))[0];
 if(!nearby)return;
 let {f,i}=nearby;if(t-f.said<18)return;
 let msg=lines[i][Math.floor(t/18)%2];f.said=t;lastTalk=t;
 $('friendTalk').textContent=f.name+': '+msg;$('friendTalk').hidden=false;
 clearTimeout(talkTimer);talkTimer=setTimeout(()=>{$('friendTalk').hidden=true},4500);
 if(sound&&$('voice').checked&&window.speechSynthesis){speechSynthesis.cancel();let u=new SpeechSynthesisUtterance(f.name+'. '+msg);u.lang='hi-IN';u.volume=Number($('volume').value)/100;speechSynthesis.speak(u)}
}
function friendPos(f,i,t){return [f.x-16+Math.sin(t*.35+i)*3,f.z+Math.cos(t*.3+i)*3]}
function homeAt(i,j){return friends.find(f=>Math.floor(f.x/GRID)===i&&Math.floor(f.z/GRID)===j)}
function friendHome(f,i){
 let x=f.x,z=f.z,col=[0xd39367,0x91a8a0,0xc9ad77,0xb68479][i%4];
 box(x,.03,z,17,.25,17,0xc0ae8d);
 box(x,.28,z,10,3.4,9,col);
 box(x,3.68,z,10.8,.3,9.8,0x936d53);
 box(x-2,4,z,4,2.6,5,col);box(x-2,6.6,z,4.5,.25,5.5,0x91684f);
 box(x,.3,z-4.55,1.5,2.4,.12,0x735342);
 for(let dx of [-3.5,3.5])box(x+dx,1.5,z-4.56,1.5,1.3,.12,0x52717a);
 signFront(x,3,z-4.65,5,.65,f.name+' HOME',0x277568);
 tree(x+7,z+4);
}
function animal(x,z,id,t){
 let dog=id%3===0,col=dog?0xa67a4c:0x827e6f;
 let w=Math.sin(t*2+id)*.1;
 oval(x,.65,z,.28,.33,.66,col,7,4);
 oval(x,.9,z+.55,.23,.27,.25,col,7,4);
 for(let dx of [-.18,.18])for(let dz of [-.4,.4])
  limb([x+dx,.55,z+dz],[x+dx,.08,z+dz+Math.sign(dx)*w],.065,col);
 limb([x,.72,z-.58],[x,.9+w,z-.95],.06,col);
 if(!dog)for(let dx of [-.12,.12])limb([x+dx,1.05,z+.55],[x+dx*1.4,1.32,z+.61],.055,0xd5c8a8);
}
// Compressed game coordinates, in 100 m blocks. These are not GPS coordinates.
const landmarks=[
 ['Surat Castle','Chowk Bazar',0,1,'fort'],
 ['Dumas Beach','Dumas',-2,-3,'beach'],
 ['Dutch Garden','Nanpura',-1,0,'garden'],
 ['Sardar Patel Museum','Athwalines',0,0,'museum'],
 ['Gopi Talav','Gopipura',1,0,'lake'],
 ['Science Centre','City Light',1,-1,'science'],
 ['Jagdishchandra Bose Aquarium','Pal',-2,1,'aquarium'],
 ['Sarthana Nature Park','Sarthana Jakatnaka',3,2,'garden'],
 ['Sneh Rashmi Botanical Garden','Ugat',-2,2,'garden'],
 ['Tapi Riverfront','Adajan / Athwalines',-1,1,'river'],
 ['Shri Ambika Niketan Mandir','Parle Point',0,-1,'temple'],
 ['ISKCON Temple Surat','Jahangirpura',-2,3,'temple'],
 ['Chintamani Jain Temple','Shahpore',1,1,'temple'],
 ['Surat Clock Tower','Bhagal',2,1,'clock'],
 ['Tomb of Khudawand Khan','Sayedpura',2,2,'tomb'],
 ['British Cemetery','Katargam',1,3,'garden'],
 ['Anuvrat Dwar','Vesu / VIP Road',2,-2,'gate'],
 ['Suvali Beach','Hazira',-3,0,'beach'],
 ['Surat Diamond Bourse','Khajod',0,-3,'office'],
 ['VR Surat','Magdalla',1,-2,'mall']
].map(([name,area,bx,bz,type],id)=>({id,name,area,bx,bz,type,x:bx*100+4,z:bz*100+30}));
let selectedLandmark=0;
let timeOfDay='afternoon',raining=false;
const lightPresets={
 morning:{sky:[.64,.78,.85],level:.92},
 afternoon:{sky:[.56,.76,.84],level:1},
 sunset:{sky:[.89,.58,.39],level:.78},
 night:{sky:[.055,.085,.16],level:.34}
};
$('timeOfDay').onchange=()=>{timeOfDay=$('timeOfDay').value};
$('rainToggle').onclick=()=>{raining=!raining;wet=raining;$('rainToggle').textContent=raining?'🌧 Rain on':'🌧 Rain off';$('weather').textContent=wet?'🌧️ Wet road':'☀️ Dry road'};
function landmarkAtBlock(i,j){return landmarks.find(l=>l.bx===i&&l.bz===j)}
function areaAt(x,z){
 let l=landmarkAtBlock(Math.floor(x/GRID),Math.floor(z/GRID));
 if(l)return [0,2,0,0,0,5,1,7,1,1,2,1,3,0,3,3,2,4,6,2][l.id];
 let best=0,score=Infinity;
 districtCentres.forEach(([i,j],n)=>{
  let d=(x/GRID-i-.5)**2+(z/GRID-j-.5)**2;
  if(d<score){score=d;best=n}
 });
 return best;
}
function areaName(x,z){return zones[areaAt(x,z)]}
function coastArea(a){return a===2||a===4}
function highwayArea(a){return a===4||a===6}
if(!gl){$('desc').textContent='Is browser mein WebGL available nahi hai. WebGL enabled browser mein kholo.';$('start').disabled=true;throw Error('WebGL unavailable')}
function shader(type,src){let s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
let program=gl.createProgram();
gl.attachShader(program,shader(gl.VERTEX_SHADER,`
attribute vec3 pos; attribute vec3 color;
uniform vec3 eye, right, up, forward;
uniform float aspect, daylight;
varying vec3 tint;
varying vec3 world;
void main(){
 world=pos;
 vec3 d=pos-eye;
 float x=dot(d,right), y=dot(d,up), z=dot(d,forward);
 gl_Position=vec4(x*1.55/aspect,y*1.55,z*1.0005-0.2,z);
 float fog=clamp((z-85.0)/210.0,0.0,0.83);
 tint=mix(color*daylight,vec3(0.62,0.77,0.80)*daylight,fog);
}`));
gl.attachShader(program,shader(gl.FRAGMENT_SHADER,`
precision highp float;
varying vec3 tint;
varying vec3 world;
uniform vec3 eye;
uniform float wetness;
uniform float nightness;
uniform vec3 lampDir;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
void main(){
 vec2 p=world.xz;
 float grain=hash(floor(p*18.0))-.5;
 float fine=hash(floor(p*3.0))-.5;
 float asphalt=step(abs(world.y-.035),.012);
 float fade=1.0-smoothstep(18.0,65.0,length(world-eye));
 vec3 col=tint*(1.0+asphalt*(grain*.19+fine*.08)*fade);
 float surface=1.0-smoothstep(.06,.12,abs(world.y));
 float broad=hash(floor(p*.7))-.5;
 col*=1.0+surface*fade*(fine*.045+broad*.045);
 // Warm distance haze and a subtle cooler shadow tone.
 col=col*vec3(1.025,1.005,.98)+vec3(.008,.012,.017)*(1.0-col);
 col=mix(col,col*vec3(.76,.82,.88)+vec3(.035,.045,.055),wetness*surface*.7);
 vec3 ray=world-eye;
 // Wet asphalt catches a broken, view-dependent reflection.
 vec3 viewDir=normalize(eye-world);
 vec3 reflected=reflect(-normalize(vec3(.35,.8,-.45)),vec3(0.0,1.0,0.0));
 float shine=pow(max(dot(viewDir,reflected),0.0),24.0);
 float streak=.55+.45*hash(floor(vec2(p.x*2.0,p.y*9.0)));
 col+=vec3(.46,.53,.57)*shine*streak*wetness*surface;
 float beam=smoothstep(.92,.985,dot(normalize(ray),lampDir));
 float falloff=1.0-smoothstep(3.0,42.0,length(ray));
 col+=vec3(1.0,.83,.52)*beam*falloff*nightness*.6;
 col+=vec3(.55,.43,.25)*beam*falloff*nightness*wetness*surface*streak;
 gl_FragColor=vec4(col,1.0);
}`));
gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
gl.useProgram(program);gl.enable(gl.DEPTH_TEST);
let loc={};for(let n of ['eye','right','up','forward','aspect','daylight','wetness','nightness','lampDir'])loc[n]=gl.getUniformLocation(program,n);
let ap=gl.getAttribLocation(program,'pos'),ac=gl.getAttribLocation(program,'color');
// Three.js owns the render loop. Keep the existing procedural world geometry.
let renderer3,scene3,camera3,material3,static3,dynamic3,rapierWorld=null,rapierBall=null;
function initGraphics(){
 if(!window.THREE)return;
 let sources=gl.getAttachedShaders(program);
 let vs=gl.getShaderSource(sources.find(s=>gl.getShaderParameter(s,gl.SHADER_TYPE)===gl.VERTEX_SHADER));
 let fs=gl.getShaderSource(sources.find(s=>gl.getShaderParameter(s,gl.SHADER_TYPE)===gl.FRAGMENT_SHADER));
 renderer3=new THREE.WebGLRenderer({canvas,context:gl,antialias:true,alpha:true});
 renderer3.autoClear=true;renderer3.setSize(canvas.width,canvas.height,false);
 scene3=new THREE.Scene();camera3=new THREE.Camera();
 let uniforms={};
 for(let n of ['eye','right','up','forward','lampDir'])uniforms[n]={value:new THREE.Vector3()};
 for(let n of ['aspect','daylight','wetness','nightness'])uniforms[n]={value:0};
 material3=new THREE.RawShaderMaterial({vertexShader:vs,fragmentShader:fs,uniforms,side:THREE.DoubleSide,depthTest:true});
 static3=new THREE.Mesh(new THREE.BufferGeometry(),material3);
 dynamic3=new THREE.Mesh(new THREE.BufferGeometry(),material3);
 static3.frustumCulled=dynamic3.frustumCulled=false;
 scene3.add(static3,dynamic3);
}
function geometry3(data){
 let pos=[],col=[];
 for(let i=0;i<data.length;i+=6){pos.push(data[i],data[i+1],data[i+2]);col.push(data[i+3],data[i+4],data[i+5])}
 let g=new THREE.BufferGeometry();
 let positions=new THREE.Float32BufferAttribute(pos,3);
 g.setAttribute('position',positions);
 g.setAttribute('pos',positions);
 g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));return g;
}
function syncStatic3(){
 if(!static3)return;
 static3.geometry.dispose();static3.geometry=geometry3(verts);
}
function syncPhysics(cx,cz){
 if(!window.RAPIER||!rapierReady)return;
 if(rapierWorld)rapierWorld.free();
 rapierWorld=new RAPIER.World({x:0,y:-9.81,z:0});rapierBall=new RAPIER.Ball(.65);
 for(let i=cx-3;i<=cx+3;i++)for(let j=cz-3;j<=cz+3;j++){
  let x=i*GRID,z=j*GRID;
  rapierWorld.createCollider(RAPIER.ColliderDesc.cuboid(32,3,32).setTranslation(x+50,3,z+50));
  if(Math.abs(i*7+j*11)%9===0&&Math.abs(x)>1)
   rapierWorld.createCollider(RAPIER.ColliderDesc.cylinder(.35,3.8).setTranslation(x,.35,z));
 }
 rapierWorld.step();
}
let rapierReady=false;
let verts=[],buffer=gl.createBuffer(),staticBuffer=gl.createBuffer(),staticCount=0,chunk='';
const sin=Math.sin,cos=Math.cos,abs=Math.abs,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rnd=n=>{let v=sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v)};
function rgb(hex,k=1){return [((hex>>16)&255)/255*k,((hex>>8)&255)/255*k,(hex&255)/255*k]}
function tri(a,b,c,col,k=1){let v=rgb(col,k);for(let p of [a,b,c])verts.push(...p,...v)}
function quad(a,b,c,d,col,k=1){tri(a,b,c,col,k);tri(a,c,d,col,k)}
function slab(x,z,w,d,y,col){quad([x-w/2,y,z-d/2],[x+w/2,y,z-d/2],[x+w/2,y,z+d/2],[x-w/2,y,z+d/2],col)}
function box(x,y,z,w,h,d,col,ang=0){
 let c=cos(ang),s=sin(ang);
 const p=(a,b,e)=>[x+a*c+e*s,y+b,z-a*s+e*c];
 let a=p(-w/2,0,-d/2),b=p(w/2,0,-d/2),e=p(w/2,0,d/2),f=p(-w/2,0,d/2);
 let A=p(-w/2,h,-d/2),B=p(w/2,h,-d/2),E=p(w/2,h,d/2),F=p(-w/2,h,d/2);
 quad(A,B,E,F,col,1.1);quad(a,b,B,A,col,.72);quad(b,e,E,B,col,.9);
 quad(e,f,F,E,col,.86);quad(f,a,A,F,col,.65);
}
function oval(x,y,z,rx,ry,rz,col,segments=9,rings=5){
 function p(i,j){let a=i*2*Math.PI/segments,b=-Math.PI/2+j*Math.PI/rings;
  return [x+rx*cos(b)*cos(a),y+ry*sin(b),z+rz*cos(b)*sin(a)]}
 for(let j=0;j<rings;j++)for(let i=0;i<segments;i++){
  let shade=.72+.19*j/rings+.09*cos(i*2*Math.PI/segments-1);
  quad(p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1),col,shade);
 }
}
function limb(a,b,r,col){
 let d=b.map((v,i)=>v-a[i]),len=Math.hypot(...d);if(!len)return;
 d=d.map(v=>v/len);
 let u=Math.abs(d[1])<.9?[d[2],0,-d[0]]:[1,0,0];
 let ul=Math.hypot(...u);u=u.map(v=>v/ul);
 let v=[d[1]*u[2]-d[2]*u[1],d[2]*u[0]-d[0]*u[2],d[0]*u[1]-d[1]*u[0]];
 function p(c,t){return c.map((n,i)=>n+r*(u[i]*cos(t)+v[i]*sin(t)))}
 for(let j=0;j<6;j++){let t=j*Math.PI/3,q=(j+1)*Math.PI/3;
  quad(p(a,t),p(a,q),p(b,q),p(b,t),col,.83+.14*cos(t));
 }
}
function shadow(x,z,rx,rz,y=.075){
 for(let i=0;i<12;i++){
  let a=i*Math.PI/6,b=(i+1)*Math.PI/6;
  tri([x,y,z],[x+rx*cos(a),y,z+rz*sin(a)],[x+rx*cos(b),y,z+rz*sin(b)],0x4e5148);
 }
}
// Small baked signs are geometry, so they stay attached to buildings in 3D.
let signCanvas=document.createElement('canvas');signCanvas.width=128;signCanvas.height=20;
let signCtx=signCanvas.getContext('2d',{willReadFrequently:true}),signMasks=new Map();
function signMask(label){
 if(signMasks.has(label))return signMasks.get(label);
 signCtx.clearRect(0,0,128,20);signCtx.fillStyle='white';signCtx.font='bold 15px sans-serif';
 signCtx.textAlign='center';signCtx.fillText(label,64,15,124);
 let data=signCtx.getImageData(0,0,128,20).data,mask=[];
 for(let y=0;y<20;y+=2)for(let x=0;x<128;x+=2){
  let n=(y*128+x)*4+3;if(data[n]>110)mask.push([x,y]);
 }
 signMasks.set(label,mask);return mask;
}
function signFront(x,y,z,w,h,label,bg=0x267568){
 quad([x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z],bg);
 for(let [a,b] of signMask(label)){
  let l=x-w/2+a*w/128,r=l+2*w/128,top=y+h-b*h/20,bot=top-2*h/20;
  quad([l,bot,z-.012],[r,bot,z-.012],[r,top,z-.012],[l,top,z-.012],0xffe6ad);
 }
}
function tree(x,z,palm=false){
 shadow(x+.7,z+.4,1.9,1.4);
 box(x,0,z,.32,palm?5:2.7,.32,0x88603a);
 if(palm){
  for(let i=0;i<7;i++){let a=i*2*Math.PI/7;
   let tip=[x+sin(a)*2.5,4.65,z+cos(a)*2.5];
   quad([x,5,z],[x+sin(a+.45)*1.15,5.25,z+cos(a+.45)*1.15],tip,
    [x+sin(a-.45)*1.15,5.25,z+cos(a-.45)*1.15],0x51894a);
  }
 }else{
  for(let i=0;i<4;i++){let a=i*1.57;
   oval(x+sin(a)*.8,3.6+(i%2)*.5,z+cos(a)*.8,1.25,1.3,1.25,i%2?0x628844:0x73984e,7,4);
  }
 }
}
function roadsideDetail(x,z,area,id){
 // Pavement joints, drainage grates and boundary walls.
 for(let k=0;k<6;k++)slab(x+10,z+17+k*11,1.6,.045,.074,0x998c73);
 slab(x+8.3,z+37,.5,1.1,.075,0x414747);
 for(let k=0;k<4;k++)slab(x+8.3,z+36.6+k*.25,.45,.06,.078,0x85877d);
 if(area===0||area===3){
  box(x+16,0,z+49,.22,.95,51,0xb69874);
  box(x+16,.95,z+49,.32,.14,51,0xd4c1a0);
 }else if(coastArea(area)){
  // Promenade railing and benches.
  box(x+15,1.05,z+48,.07,.07,53,0x8c8268);
  for(let k=0;k<8;k++)box(x+15,0,z+22+k*7,.07,1.1,.07,0x8c8268);
 }else{
  box(x+11,0,z+72,.45,.42,5,0xb3ac91);
 }
 if(area===0||area===3||area===4){
  // Overhead utility lines and crossarms along the street.
  let xx=x-10,zz=z+24;
  box(xx,0,zz,.22,6.4,.22,0x746d5c);
  box(xx,5.9,zz,1.8,.12,.13,0x5c5d51);
  for(let side of [-.7,.7]){
   box(xx+side,6.02,zz,.12,.24,.12,0xaaa291);
   for(let j=0;j<6;j++){
    let t=j/6,u=(j+1)/6;
    let a=[xx+side,6.24-Math.sin(t*Math.PI)*.5,zz+t*100];
    let b=[xx+side,6.24-Math.sin(u*Math.PI)*.5,zz+u*100];
    quad(a,b,[b[0]+.025,b[1],b[2]],[a[0]+.025,a[1],a[2]],0x4e514a);
   }
  }
 }
}
function building(x,z,id){
 let area=areaAt(x,z),kind=Math.floor(rnd(id+31)*4);
 let sizes=[[11,13,6],[23,18,11],[15,22,24],[24,24,8]];
 let [w,d,h]=sizes[kind];h+=rnd(id+3)*2;
 if(coastArea(area)){h=4+kind*1.4;w=14+kind*2;d=14}
 if(area===3){h=4+kind*1.2;w=12+kind*2;d=13}
 if(area===4){h=5+kind;w=24;d=23}
 if(area===5){h=9+kind*3;w=22;d=19}
 if(area===6){h=8+kind*3;w=25;d=22}
 if(area===7){h=4+kind;w=14;d=15}
 let colors=[0xe1b376,0xd88868,0xe1c894,0x94b4a4,0xc6a0a0];
 let col=colors[Math.floor(rnd(id+4)*5)];
 box(x,0,z,w,h,d,col);box(x,h,z,w+.5,.45,d+.5,0x976a4b);
 if(kind===0||coastArea(area)){
  let y=h+.45;
  quad([x-w/2-.5,y,z-d/2-.5],[x,y+2.2,z-d/2-.5],[x,y+2.2,z+d/2+.5],[x-w/2-.5,y,z+d/2+.5],0xa75d40);
  quad([x,y+2.2,z-d/2-.5],[x+w/2+.5,y,z-d/2-.5],[x+w/2+.5,y,z+d/2+.5],[x,y+2.2,z+d/2+.5],0xb86a49);
 }else if(kind===2){
  for(let y=3.2;y<h-1;y+=3.2)box(x,y,z-d/2-.5,w*.85,.19,1.3,0xd8c8a7);
 }else if(kind===3){box(x,h+.45,z,w*.65,1.7,d*.65,0x9b9d89)}
 if(highwayArea(area))box(x,2.8,z-d/2-.8,w+1,.24,2,0x398879);
 if(id%3===0)box(x,h+.45,z,w*.55,1.6,d*.55,col);
 if(id%4===1)box(x,h+.45,z,w*.25,1.5,d*.3,0x9a9c93);
 for(let y=2;y<h-1;y+=3.2){
  for(let dx=-w/2+1.4;dx<w/2-1;dx+=3.8){
   let xx=x+dx,zz=z-d/2-.03;
   quad([xx-.75,y,zz],[xx+.75,y,zz],[xx+.75,y+1.4,zz],[xx-.75,y+1.4,zz],0x416774);
   zz=z+d/2+.03;
   quad([xx-.75,y,zz],[xx+.75,y,zz],[xx+.75,y+1.4,zz],[xx-.75,y+1.4,zz],0x537783);
  }
  for(let dz=-d/2+1.4;dz<d/2-1;dz+=3.8){
   let zz=z+dz;
   for(let xx of [x-w/2-.03,x+w/2+.03])
    quad([xx,y,zz-.75],[xx,y,zz+.75],[xx,y+1.4,zz+.75],[xx,y+1.4,zz-.75],0x416774);
  }
 }
 box(x,2.1,z-d/2-.2,w+.3,.35,1.1,id%2?0xb75f40:0x37847a);
 // Recessed-looking window frames, sills and balcony railings.
 for(let y=3.8;y<h-1;y+=3.2){
  let zz=z-d/2-.12;
  for(let dx=-w/2+1.4;dx<w/2-1;dx+=3.8){
   let xx=x+dx;
   box(xx,y-.12,zz,1.8,.12,.35,0xd7c8a7);
   quad([xx-.045,y,zz-.02],[xx+.045,y,zz-.02],[xx+.045,y+1.4,zz-.02],[xx-.045,y+1.4,zz-.02],0xb8b4a1);
   quad([xx-.75,y+.85,zz-.02],[xx+.75,y+.85,zz-.02],[xx+.75,y+.92,zz-.02],[xx-.75,y+.92,zz-.02],0x849494);
  }
  if(kind===2){
   let rz=z-d/2-1.05;
   box(x,y+.85,rz,w*.85,.07,.07,0x737c75);
   for(let dx=-w*.4;dx<=w*.4;dx+=1.1)box(x+dx,y,rz,.06,.9,.06,0x737c75);
  }
 }
 shadow(x+1,z+1,w*.56,d*.56,.025);
 let labels=[['SURAT HOTEL','CHAI CORNER','GANDHI SCHOOL','CITY BAZAAR'],
 ['RING ROAD','SERVICE','TRUCK STOP','CITY MALL'],
 ['DUMAS CAFE','BEACH SHACK','COAST ROAD','JUICE BAR'],
 ['KATARGAM','SOCIETY','LOCAL SHOP','KIRANA'],
 ['HAZIRA PORT','WAREHOUSE','TRUCK DEPOT','INDUSTRIAL'],
 ['SCIENCE CENTRE','CITY LIGHT','ART GALLERY','CAFE'],
 ['KHAJOD','Bourse','BUSINESS PARK','TRADE CENTRE'],
 ['SARTHANA','NATURE PARK','GARDEN','GREEN CAFE']];
 signFront(x,2.65,z-d/2-.08,Math.min(w-1,9),1.15,labels[area][kind]);
 if(area===0||coastArea(area)){
  let gu=['સુરત હોટેલ','ચા ની દુકાન','ગાંધી સ્કૂલ','બજાર'];
  signFront(x,1.35,z-d/2-.12,Math.min(w-1,6),.65,gu[kind],0x735039);
 }
}
function landmarkModel(l){
 let x=l.bx*GRID+50,z=l.bz*GRID+50,t=l.type;
 // Give individual landmarks recognizable silhouettes in the game world.
 if(t==='science'||t==='mall'||t==='office'){
  let w=t==='office'?56:43,d=30,h=t==='office'?11:8;
  box(x,0,z,w,h,d,0x829caa);
  for(let y=1.4;y<h;y+=2.2){
   box(x,y,z-d/2-.1,w+.2,.19,.45,0xd1c9b6);
   box(x-w/2-.1,y,z,.45,.19,d,0xd1c9b6);
  }
  if(t==='science'){oval(x,h+2,z,7,4,7,0xa8b7bd);box(x+15,h,z,5,2,8,0x8e9c9f)}
  if(t==='mall')box(x,h,z,w*.7,1.6,d*.8,0xc3af96);
  signFront(x,2,z-d/2-.2,Math.min(w-2,25),1.6,l.name.toUpperCase());
  return;
 }
 if(t==='clock'){
  box(x,0,z,23,5,19,0xb48b60);box(x,5,z,9,15,9,0xc49d6a);
  box(x,19.5,z,10,1,10,0x98734c);oval(x,21,z,4,2.8,4,0x96734f);
  oval(x,15,z-4.6,2.3,2.3,.12,0xe7d5a1,12,4);
  box(x,15,z-4.8,.16,1.6,.12,0x393b35);return;
 }
 if(t==='river'){
  slab(x,z,72,66,.09,0x5897a5);
  box(x,0,z-28,72,.2,12,0xc0aa86);
  for(let dx=-34;dx<35;dx+=5){
   box(x+dx,.2,z-23,.1,1.1,.1,0x777d72);
   if(dx<30)box(x+dx+2.5,1.2,z-23,5,.1,.1,0x777d72);
   if(dx%2===0)tree(x+dx,z-32);
  }
  return;
 }
 if(t==='beach'){
  slab(x,z+7,70,55,.09,0x53a1af);
  slab(x,z-24,70,15,.11,0xd9bc86);
  for(let k=0;k<8;k++){
   tree(x-31+k*9,z-20,true);
   if(k%2===0)districtFeature(x-27+k*8,z-28,2,k);
  }
  return;
 }
 if(t==='lake'){
  slab(x,z,70,65,.09,0xc5aa78);
  slab(x,z,53,47,.11,0x579ca8);
  for(let k=0;k<7;k++)tree(x-29+k*9,z-29);
  box(x,.12,z-25,55,.3,2,0xb9a183);return;
 }
 if(t==='garden'){
  slab(x,z,68,68,.09,0x719653);
  slab(x,z,4,65,.12,0xc2ad85);
  for(let i=0;i<24;i++){
   let dx=(rnd(l.id*50+i)*2-1)*30;
   if(abs(dx)>4)tree(x+dx,z-30+rnd(l.id*50+i+30)*60);
  }
  return;
 }
 if(t==='beach'||t==='lake'||t==='river'||t==='aquarium'){
  slab(x,z,64,60,.09,0x53a1af);
  for(let i=0;i<6;i++)tree(x-29+i*11,z-27,t==='beach');
  if(t==='aquarium')box(x,0,z+18,34,9,12,0x43858c);
 }else if(t==='garden'){
  slab(x,z,68,68,.09,0x719653);
  for(let i=0;i<18;i++)tree(x-28+rnd(l.id*50+i)*56,z-28+rnd(l.id*50+i+30)*56);
 }else if(t==='fort'||t==='tomb'){
  box(x,0,z,45,8,36,0xb78b5b);
  for(let dx of [-21,21])for(let dz of [-16,16]){
   box(x+dx,0,z+dz,5,12,5,0x9d734e);
   for(let k=-1;k<=1;k++)box(x+dx+k*1.5,12,z+dz,1,1,4,0xb89066);
  }
  if(t==='tomb')oval(x,9,z,8,5,8,0xd0b395);
 }else if(t==='temple'||t==='clock'||t==='gate'){
  box(x,0,z,34,6,22,0xc9a87a);
  if(t==='gate'){box(x-14,0,z,4,13,6,0xc9a87a);box(x+14,0,z,4,13,6,0xc9a87a);box(x,11,z,32,2,6,0xc9a87a)}
  else{box(x,6,z,10,8,10,0xb68d5c);oval(x,14,z,4,4,4,0xc8a26e)}
 }else{
  box(x,0,z,44,13,35,0x82a3aa);
  for(let y=2;y<13;y+=3)box(x,y,z-17.6,43,.25,.3,0xc4c7b9);
 }
 signFront(x,2,l.bz*GRID+12,30,2,l.name.toUpperCase());
}
const GRID=100,ROAD=8;
// Elevated bypass on the north-south corridor. Heights are in metres.
function bypassHeight(x,z){
 if(abs(x)>3.4)return 0;
 let t=((z-300)%800+800)%800;
 return 6*clamp(Math.min(t/85,(360-t)/85),0,1);
}
function bypassDeck(z){return bypassHeight(0,z)}
function onBypass(x,z){return abs(x)<3.25&&bypassDeck(z)>.03}
function bypass(cx,cz){
 if(abs(cx)>3)return;
 let start=Math.floor((cz*GRID-300)/800)*800+300;
 for(let z0 of [start,start+800]){
  for(let d=0;d<360;d+=5){
   let z=z0+d,zn=z+5;
   if(abs(z-cz*GRID)>400)continue;
   let a=bypassHeight(0,z),b=bypassHeight(0,zn);
   quad([-3.4,a+.12,z],[3.4,a+.12,z],[3.4,b+.12,zn],[-3.4,b+.12,zn],0x555b60);
   for(let x of [-3.4,3.4]){
    quad([x,a-.15,z],[x,b-.15,zn],[x,b+.65,zn],[x,a+.65,z],0xbdb5a0);
   }
   if(d%10===0&&a>2)box(0,0,z,1.2,a-.12,1.2,0xa49e8a);
   if(d%10===0)quad([-.07,a+.14,z],[.07,a+.14,z],[.07,b+.14,zn],[-.07,b+.14,zn],0xe9dcb9);
  }
 }
}
function roundabout(x,z){
 // Low circular island, leaving the surrounding intersection drivable.
 for(let i=0;i<24;i++){
  let a=i*Math.PI/12,b=(i+1)*Math.PI/12;
  let p=(r,t,y)=>[x+r*cos(t),y,z+r*sin(t)];
  tri([x,.22,z],p(3.4,a,.22),p(3.4,b,.22),0x6d884e);
  quad(p(3.4,a,.07),p(3.4,b,.07),p(3.4,b,.22),p(3.4,a,.22),i%2?0xe1d1ad:0x777a6c);
 }
 oval(x,.55,z,1.8,.5,1.8,0x71934f,8,3);
}
function signal(x,z){
 box(x,0,z,.18,4.6,.18,0x68736b);
 box(x,3.5,z-.14,.5,1.25,.38,0x343b39);
 for(let k=0;k<3;k++){
  let phase=Math.floor(clock/12)%3;
  let col=k===phase?[0xee493b,0xe6b743,0x45b86b][k]:[0x583b35,0x5b5032,0x344b38][k];
  oval(x,4.48-k*.37,z-.36,.16,.15,.065,col,8,3);
 }
}
function shopStall(x,z,id){
 box(x,0,z,2.1,.92,.95,0x96683e);
 box(x,.92,z,2.3,.12,1.1,0xc4a475);
 for(let dx of [-1,1])box(x+dx,0,z,.07,2.5,.07,0x78664b);
 box(x,2.42,z,2.6,.14,1.55,id%2?0xb7603d:0x328079);
 for(let k=0;k<4;k++)oval(x-.7+k*.45,1.13,z-.15,.13,.13,.13,0xb9bbb0,6,3);
 signFront(x,2.05,z-.78,2.4,.35,'ચા • TEA',0x735039);
}
function districtFeature(x,z,area,id){
 if(area===0){
  // Heritage arch and compact market awnings.
  for(let dx of [-2.2,2.2])box(x+dx,0,z,.7,3.8,.85,0xb89065);
  box(x,3.5,z,5.2,.8,1,0xc69d73);
  for(let k=0;k<4;k++)box(x-2+k*1.3,3.15,z-.7,1.25,.13,1.1,k%2?0xb15e45:0xdfbd83);
 }else if(area===1){
  // Society entrance and garden seating.
  for(let dx of [-3,3])box(x+dx,0,z,.65,2.8,.65,0xb7ac92);
  box(x,2.6,z,6.7,.34,.75,0xa4977a);
  box(x+5,.55,z,2.1,.15,.65,0x947248);
  for(let dx of [4.3,5.7])box(x+dx,0,z,.14,.55,.5,0x697568);
 }else if(area===2){
  // Promenade umbrellas and palms.
  for(let dx of [-3,3]){
   box(x+dx,0,z,.08,2.7,.08,0x9c805e);
   oval(x+dx,2.65,z,1.55,.44,1.55,dx<0?0xd58350:0x4e9293,8,3);
  }
 }else if(area===3){
  box(x,0,z,5,.85,.3,0xb6a68b);
  for(let dx=-2;dx<=2;dx+=.5)box(x+dx,.85,z,.07,1.1,.07,0x737b70);
 }else if(area===4){
  // Port containers and loading gantry.
  for(let k=0;k<3;k++){
   box(x+k*2,0,z,1.7,1.8,4.6,[0xa36346,0x597e85,0x929358][k]);
   for(let j=0;j<5;j++)box(x+k*2-.85,.18,z-1.8+j*.9,.06,1.4,.07,0x747d72);
  }
 }else if(area===5){
  oval(x,2,z,2.6,1.8,2.6,0x95acb1,10,4);
  box(x,0,z,5,.8,5,0xb9ac90);
 }else if(area===6){
  box(x,0,z,6,.4,3,0xbab8a7);
  for(let dx=-2;dx<=2;dx+=2)box(x+dx,.4,z,.2,3.1,.2,0x8c9791);
  box(x,3.4,z,6.8,.4,3.5,0x9daeb0);
 }else if(area===7){
  for(let k=0;k<3;k++)tree(x-3+k*3,z);
  box(x,.55,z-3,3,.15,.6,0x97754b);
 }
}
function build(cx,cz){
 verts=[];
 slab(cx*GRID,cz*GRID,1050,1050,-.08,0xbca978);
 for(let i=cx-2;i<=cx+2;i++){
  let x=i*GRID;
  slab(x,cz*GRID,22,800,0,0xc7b28d);
  slab(x,cz*GRID,ROAD*2,800,.025,0x555b60);
  for(let j=cz-2;j<=cz+2;j++){
   let z=j*GRID;
   slab(x,z,16,16,.065,0x575d61);
  }
 }
 for(let j=cz-2;j<=cz+2;j++){
  let z=j*GRID;
  slab(cx*GRID,z,800,22,.005,0xc7b28d);
  slab(cx*GRID,z,800,ROAD*2,.035,0x555b60);
 }
 for(let i=cx-2;i<=cx+2;i++)for(let j=cz-2;j<=cz+2;j++){
  let x=i*GRID,z=j*GRID,id=i*79+j*113+9001;
  let area=areaAt(x,z);
  if((abs(i*7+j*11)%9)===0&&abs(x)>1)roundabout(x,z);
  // Signals are drawn dynamically so their phase can change.
  for(let d=15;d<90;d+=9){
   slab(x,z+d,.17,3,.055,0xf1dfb1);
   slab(x+d,z,3,.17,.055,0xf1dfb1);
  }
  for(let k=-3;k<=3;k++){
   slab(x+k*1.9,z+11,1.1,2.2,.06,0xe9dfc7);
   slab(x+11,z+k*1.9,2.2,1.1,.06,0xe9dfc7);
  }
  // Street-side buildings surround each block, leaving space for sidewalks.
  let home=homeAt(i,j);
  if(home){friendHome(home,friends.indexOf(home));continue}
  let landmark=landmarkAtBlock(i,j);
  if(landmark){landmarkModel(landmark);continue}
  let beach=coastArea(area)&&((i%3)+3)%3===0;
  if(beach){
   slab(x+52,z+50,73,74,.02,0x57a5b1);
   for(let k=0;k<6;k++)tree(x+15+k*12,z+15,true);
  }else{
  slab(x+50,z+50,76,76,.01,districtColors[area]);
   for(let a=0;a<2;a++)for(let b=0;b<2;b++){
    let xx=x+30+a*39,zz=z+30+b*39;
   if((id+a*3+b)%6===0||area===7&&(a+b)%2===0){for(let k=0;k<3;k++)tree(xx-8+k*8,zz,coastArea(area))}
    else building(xx,zz,abs(id+a*11+b*7));
   }
  }
  for(let k=0;k<3;k++){tree(x+14,z+23+k*23,coastArea(area));box(x-10,0,z+22+k*25,.18,5,.18,0x797e76);box(x-9.5,4.8,z+22+k*25,1.2,.18,.35,0xe3cf97)}
  roadsideDetail(x,z,area,id);
  districtFeature(x-13,z+32,area,id);
  if((area===0||area===3)&&abs(id)%2===0)shopStall(x-12,z+45,id);
  if(area===1||highwayArea(area)||area===6){
   // Divided-road median, with a gap at each intersection.
   box(x,.06,z+50,.65,.24,70,0xc4b79b);
   box(x+50,.06,z,70,.24,.65,0xc4b79b);
   for(let k=0;k<6;k++)box(x,.3,z+23+k*10,.55,.38,.85,0x6f914e);
  }
  if(((i%3)+3)%3===0){
   box(x+10,0,z+16,.17,3.8,.17,0x767c73);
   signFront(x+10,3,z+15.88,5,.9,zones[area].toUpperCase(),0x267568);
  }
  // Patched asphalt and speed breakers.
  slab(x+2,z+38,2,3,.061,0x484c4e);
  if(abs(id)%3===1){
   let px=x-4,pz=z+48;
   for(let k=0;k<9;k++){
    let a=k*Math.PI*2/9,b=(k+1)*Math.PI*2/9;
    tri([px,.059,pz],[px+cos(a)*.8,.059,pz+sin(a)*1.1],[px+cos(b)*.8,.059,pz+sin(b)*1.1],0x353b3c);
   }
  }
  if((abs(id)%3)===0)for(let k=0;k<8;k++)box(x-7+k*2,.06,z+64,1.9,.09,1,k%2?0x303638:0xd9aa45);
 }
 bypass(cx,cz);
 syncStatic3();
 syncPhysics(cx,cz);
 gl.bindBuffer(gl.ARRAY_BUFFER,staticBuffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(verts),gl.STATIC_DRAW);staticCount=verts.length/6;verts=[];
}
// Bicycle model with a speed-dependent steering limit and swept collision checks.
let bike={x:0,z:-35,yaw:0,v:0,steer:0,lean:0}, keys=new Set(),playing=false;
let impact=0,shake=0,hitCount=0,clock=0,drops=0,target=0,trip=0,cx=0,cz=0,last=0,sound=false,ctx,osc,vol;
let order=null,orderPhase='offer',points=0,orderSeq=0,offerAt=0;
const parcels=['Chai order','College books','Grocery bag','Documents','Gift parcel','Snacks'];
function makeOffer(){
 let n=orderSeq++,pickup=landmarks[(n*3+5)%landmarks.length],f=friends[(n*3+1)%friends.length];
 let customer={name:f.name,area:'Friend home',x:Math.floor(f.x/GRID)*GRID+4,z:f.z,id:'friend-'+n};
 order={pickup,customer,item:parcels[n%parcels.length],reward:100+(n%5)*25};
 orderPhase='offer';navKey='';updateOrderUI();
}
function orderTarget(){return orderPhase==='pickup'?order.pickup:orderPhase==='deliver'?order.customer:null}
function updateOrderUI(){
 let panel=$('orderPanel');panel.hidden=!playing||!order;
 if(!order)return;
 let offer=orderPhase==='offer',dest=orderTarget();
 $('acceptOrder').hidden=$('declineOrder').hidden=!offer;
 $('actionOrder').hidden=offer;
 $('actionOrder').textContent=orderPhase==='pickup'?'📦 Pick up parcel':'🤝 Deliver parcel';
 $('orderInfo').textContent=offer
  ?'New order · '+order.item+' · '+order.pickup.name+' → '+order.customer.name+' · +'+order.reward+' points'
  :(orderPhase==='pickup'?'Pickup at ':'Deliver to ')+dest.name+' · '+order.item+' · +'+order.reward+' pts';
}
$('acceptOrder').onclick=()=>{if(orderPhase!=='offer')return;orderPhase='pickup';navKey='';updateOrderUI();beep(550)};
$('declineOrder').onclick=()=>{if(orderPhase!=='offer')return;order=null;offerAt=clock+3;updateOrderUI()};
$('actionOrder').onclick=()=>{
 let d=orderTarget();if(!d||Math.hypot(bike.x-d.x,bike.z-d.z)>12||abs(bike.v)>1)return;
 if(orderPhase==='pickup'){orderPhase='deliver';navKey='';beep(650);updateOrderUI();return}
 if(orderPhase==='deliver'){
  drops++;points+=order.reward;beep(850);
  $('friendTalk').textContent=order.customer.name+': Thanks bhai, parcel mil gaya! +'+order.reward+' points';
  $('friendTalk').hidden=false;clearTimeout(talkTimer);talkTimer=setTimeout(()=>{$('friendTalk').hidden=true},4500);
  order=null;offerAt=clock+4;navKey='';updateOrderUI();
 }
};
let cameraYaw=0,kick=0,kickSide=0;
let wet=false,frontSpring={y:0,v:0},rearSpring={y:0,v:0},pitch=0,slip=0,accelNow=0,recovery=0,lastSafe=null;
const WHEELBASE=1.65;
$('weather').onclick=()=>{wet=!wet;$('weather').textContent=wet?'🌧️ Wet road':'☀️ Dry road';if(!wet&&raining){raining=false;$('rainToggle').textContent='🌧 Rain off'}};
function roadElevation(x,z){
 // Match the patches, potholes and raised strips in build().
 let i=Math.round(x/GRID),j=Math.floor(z/GRID),id=i*79+j*113+9001;
 let lx=x-i*GRID,lz=z-j*GRID;
 if(abs(id)%3===0&&abs(lz-64)<.8&&abs(lx)<8)
  return .09*Math.cos((lz-64)/.8*Math.PI/2);
 if(abs(id)%3===1&&Math.hypot((lx+4)/.8,(lz-48)/1.1)<1)
  return -.09;
 return .008*Math.sin(z*2.8+x*1.7)+.004*Math.sin(z*7.1-x*3.2);
}
function suspensionStep(s,ground,load,h){
 // Damped spring driven by the road profile at each wheel.
 let target=ground+load;
 s.v=clamp(s.v+((target-s.y)*105-s.v*15)*h,-3,3);
 s.y=clamp(s.y+s.v*h,-.18,.18);
}
let trafficVoices=[],noiseBuffer=null,masterAudio=null,nextHorn=8;
const keyMap={ArrowUp:'gas',w:'gas',W:'gas',ArrowDown:'brake',s:'brake',S:'brake',r:'reverse',R:'reverse',ArrowLeft:'left',a:'left',A:'left',ArrowRight:'right',d:'right',D:'right',Shift:'boost',' ':'boost'};
addEventListener('keydown',e=>{let k=keyMap[e.key];if(k&&playing&&!['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName)){e.preventDefault();keys.add(k)}});
addEventListener('keyup',e=>keys.delete(keyMap[e.key]));addEventListener('blur',()=>keys.clear());
// Track fingers independently so steering and pedals can be held together.
let touchKeys=new Map();
document.querySelectorAll('[data-key]').forEach(b=>{
 let k=b.dataset.key;
 b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);touchKeys.set(e.pointerId,k);keys.add(k);b.classList.add('pressed')};
 let release=e=>{touchKeys.delete(e.pointerId);if(![...touchKeys.values()].includes(k))keys.delete(k);b.classList.remove('pressed')};
 b.onpointerup=b.onpointercancel=b.onlostpointercapture=release;
});
function clearTouchControls(){touchKeys.clear();document.querySelectorAll('[data-key].pressed').forEach(b=>b.classList.remove('pressed'));keys.clear()}
let tiltOn=false,tiltRaw=0,tiltZero=0,tiltValue=0,tiltSeen=false;
function tiltAngle(e){
 if(e.gamma==null||e.beta==null)return null;
 let angle=screen.orientation?.angle??window.orientation??0;
 let a=angle*Math.PI/180;
 // Project device tilt onto the screen's horizontal axis.
 return Math.asin(Math.max(-1,Math.min(1,Math.sin(e.gamma*Math.PI/180)*Math.cos(a)+Math.sin(e.beta*Math.PI/180)*Math.sin(a))))*180/Math.PI;
}
function onTilt(e){
 let v=tiltAngle(e);if(v===null)return;
 tiltRaw=v;
 if(!tiltSeen){tiltZero=v;tiltSeen=true}
 let delta=v-tiltZero,range=Number($('tiltSensitivity').value);
 let normalized=Math.sign(delta)*Math.max(0,Math.abs(delta)-2)/range;
 tiltValue+=(Math.max(-1,Math.min(1,normalized))-tiltValue)*.22;
}
$('tiltEnabled').onchange=async()=>{
 if(!$('tiltEnabled').checked){tiltOn=false;tiltValue=0;removeEventListener('deviceorientation',onTilt);$('tiltStatus').textContent='Touch steering active';return}
 try{
  if(typeof DeviceOrientationEvent==='undefined')throw Error('Unavailable');
  if(typeof DeviceOrientationEvent.requestPermission==='function'&&await DeviceOrientationEvent.requestPermission()!=='granted')throw Error('Denied');
  tiltSeen=false;tiltOn=true;addEventListener('deviceorientation',onTilt);
  $('tiltStatus').textContent='Tilt enabled. Hold phone steady and calibrate.';
  setTimeout(()=>{if(tiltOn&&!tiltSeen)$('tiltStatus').textContent='No sensor signal. Use HTTPS or touch steering.'},2500);
 }catch(e){tiltOn=false;$('tiltEnabled').checked=false;$('tiltStatus').textContent='Tilt unavailable. Touch steering active.'}
};
$('calibrateTilt').onclick=()=>{tiltZero=tiltRaw;tiltValue=0;$('tiltStatus').textContent=tiltOn?'Tilt calibrated':'Enable tilt first'};
addEventListener('orientationchange',()=>{tiltSeen=false;tiltValue=0});
let hudEditing=false,hudPositions={},hudDrag=null;
const hudItems={speed:'.hud',navigation:'.nav',minimap:'#map3d',mapButton:'#openMap',getOff:'#dismount',order:'#orderPanel',steer:'.touchSteer',pedals:'.touchPedals'};
try{hudPositions=JSON.parse(localStorage.getItem('suratRideHud')||'{}')||{}}catch{}
function applyHud(){
 let stage=document.querySelector('.stage'),w=stage.clientWidth,h=stage.clientHeight;
 for(let [id,sel] of Object.entries(hudItems)){
  let el=document.querySelector(sel),p=hudPositions[id];if(!el||!p)continue;
  let x=Math.max(0,Math.min(w-el.offsetWidth,p.x*w)),y=Math.max(0,Math.min(h-el.offsetHeight,p.y*h));
  Object.assign(el.style,{left:x+'px',top:y+'px',right:'auto',bottom:'auto',transform:'none'});
 }
}
function setHudEditing(on){
 hudEditing=on;clearTouchControls();
 if(on&&!document.body.classList.contains('mobilePlay'))mobileLayout(true);
 document.body.classList.toggle('hudEditing',on);
 $('finishHud').hidden=!on;
 $('editHud').textContent=on?'✓ Save HUD':'✥ Arrange HUD';
 if(on)$('settings').open=false;
 else {hudDrag=null;try{localStorage.setItem('suratRideHud',JSON.stringify(hudPositions))}catch{}}
 applyHud();resizePlayCanvas();
}
$('editHud').onclick=()=>setHudEditing(!hudEditing);
$('finishHud').onclick=()=>setHudEditing(false);
$('resetHud').onclick=()=>{
 hudPositions={};
 for(let sel of Object.values(hudItems)){
  let el=document.querySelector(sel);if(el)for(let prop of ['left','top','right','bottom','transform'])el.style.removeProperty(prop);
 }
 try{localStorage.removeItem('suratRideHud')}catch{}
};
for(let [id,sel] of Object.entries(hudItems)){
 let el=document.querySelector(sel);if(!el)continue;
 el.addEventListener('pointerdown',e=>{
  if(!hudEditing)return;
  e.preventDefault();e.stopPropagation();
  let r=el.getBoundingClientRect(),s=document.querySelector('.stage').getBoundingClientRect();
  hudDrag={id,el,pointer:e.pointerId,dx:e.clientX-r.left,dy:e.clientY-r.top,stage:s};
  el.setPointerCapture(e.pointerId);
 },true);
 el.addEventListener('pointermove',e=>{
  if(!hudDrag||hudDrag.el!==el||hudDrag.pointer!==e.pointerId)return;
  let d=hudDrag,s=d.stage,x=Math.max(0,Math.min(s.width-el.offsetWidth,e.clientX-s.left-d.dx)),y=Math.max(0,Math.min(s.height-el.offsetHeight,e.clientY-s.top-d.dy));
  hudPositions[id]={x:x/s.width,y:y/s.height};applyHud();
 });
 let end=e=>{if(hudDrag?.el===el&&hudDrag.pointer===e.pointerId)hudDrag=null};
 el.addEventListener('pointerup',end);el.addEventListener('pointercancel',end);el.addEventListener('lostpointercapture',end);
 el.addEventListener('click',e=>{if(hudEditing){e.preventDefault();e.stopImmediatePropagation()}},true);
}
addEventListener('resize',applyHud);
addEventListener('blur',clearTouchControls);
document.addEventListener('visibilitychange',()=>{if(document.hidden)clearTouchControls()});
function mobileLayout(on){
 document.body.classList.toggle('mobilePlay',on);clearTouchControls();
 $('mobileView').textContent=on?'✕':'⛶';
 applyHud();
}
$('mobileView').onclick=()=>mobileLayout(!document.body.classList.contains('mobilePlay'));
function resizePlayCanvas(){
 let rect=canvas.getBoundingClientRect(),ratio=Math.min(window.devicePixelRatio||1,1.5);
 let w=Math.max(1,Math.round(rect.width*ratio)),h=Math.max(1,Math.round(rect.height*ratio));
 if(canvas.width!==w||canvas.height!==h){
  canvas.width=w;canvas.height=h;
  $('atmosphere').width=w;$('atmosphere').height=h;
  if(renderer3)renderer3.setSize(w,h,false);
 }
}
addEventListener('resize',resizePlayCanvas);
names.forEach(n=>{let o=document.createElement('option');o.value=n;o.textContent=n;$('rider').appendChild(o)});
function start(){
 bike={x:0,z:-35,yaw:0,v:0,steer:0,lean:0};keys.clear();impact=shake=hitCount=trip=drops=target=kick=0;deliveredHere=false;cameraYaw=0;playing=true;
 frontSpring={y:0,v:0};rearSpring={y:0,v:0};pitch=slip=accelNow=recovery=0;lastSafe={x:0,z:-35,yaw:0};
 walking=false;$('dismount').textContent='🚶 Get off';$('exitVehicle').textContent='🚶 Get off vehicle';
 points=0;orderSeq=0;offerAt=0;makeOffer();
 if(matchMedia('(pointer: coarse)').matches)mobileLayout(true);
 resizePlayCanvas();
 applyHud();
 $('screen').hidden=true;beep(550);
}
$('start').onclick=start;
function audio(){
 try{ctx??=new AudioContext();if(ctx.state==='suspended')ctx.resume();
  if(!masterAudio){masterAudio=ctx.createGain();masterAudio.gain.value=sound ? Number($('volume').value)/100 : 0;masterAudio.connect(ctx.destination)}
  if(!noiseBuffer){noiseBuffer=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);let d=noiseBuffer.getChannelData(0),v=0;
   for(let i=0;i<d.length;i++){v=(v+.035*(Math.random()*2-1))/1.035;d[i]=v*3}
  }
  if(!osc){osc=ctx.createOscillator();vol=ctx.createGain();let f=ctx.createBiquadFilter();osc.type='sawtooth';f.type='lowpass';f.frequency.value=190;vol.gain.value=0;osc.connect(f).connect(vol).connect(masterAudio);osc.start();
   let harmonic=ctx.createOscillator(),hg=ctx.createGain();harmonic.type='triangle';hg.gain.value=.32;
   harmonic.connect(hg).connect(vol);harmonic.start();osc.harmonic=harmonic;
   let noise=ctx.createBufferSource(),nf=ctx.createBiquadFilter(),ng=ctx.createGain();
   noise.buffer=noiseBuffer;noise.loop=true;nf.type='lowpass';nf.frequency.value=700;ng.gain.value=0;
   noise.connect(nf).connect(ng).connect(masterAudio);noise.start();osc.wind=ng;
  }
 }catch{}
}
function trafficAudio(){
 if(!sound||!playing||!ctx||!masterAudio)return;
 let cars=trafficAt(clock).sort((a,b)=>Math.hypot(a.x-bike.x,a.z-bike.z)-Math.hypot(b.x-bike.x,b.z-bike.z)).slice(0,4);
 while(trafficVoices.length<4){
  let o=ctx.createOscillator(),f=ctx.createBiquadFilter(),g=ctx.createGain(),pan=ctx.createStereoPanner();
  o.type='triangle';f.type='lowpass';f.frequency.value=260;g.gain.value=0;
  o.connect(f).connect(g).connect(pan).connect(masterAudio);o.start();
  trafficVoices.push({o,g,pan});
 }
 let t=ctx.currentTime;
 trafficVoices.forEach((v,i)=>{
  let car=cars[i],dist=car?Math.hypot(car.x-bike.x,car.z-bike.z):1000;
  let lateral=car?(car.x-bike.x)*cos(cameraYaw)-(car.z-bike.z)*sin(cameraYaw):0;
  v.g.gain.setTargetAtTime(.065*Math.max(0,1-dist/42)**2,t,.12);
  v.pan.pan.setTargetAtTime(clamp(lateral/12,-1,1),t,.12);
  v.o.frequency.setTargetAtTime(car&&car.truck?48+i*3:72+i*8,t,.2);
 });
 if(clock>nextHorn){
  nextHorn=clock+9+rnd(Math.floor(clock))*14;
  let car=cars[0];if(car&&Math.hypot(car.x-bike.x,car.z-bike.z)<30){
   let t=ctx.currentTime,o=ctx.createOscillator(),g=ctx.createGain(),p=ctx.createStereoPanner();
   o.type='triangle';o.frequency.value=345;g.gain.setValueAtTime(.001,t);
   g.gain.linearRampToValueAtTime(.035,t+.025);g.gain.exponentialRampToValueAtTime(.001,t+.23);
   p.pan.value=clamp(((car.x-bike.x)*cos(cameraYaw)-(car.z-bike.z)*sin(cameraYaw))/12,-1,1);
   o.connect(g).connect(p).connect(masterAudio);o.start(t);o.stop(t+.24);
  }
 }
}
function beep(f){if(!sound)return;audio();if(!ctx)return;
 let o=ctx.createOscillator(),v=ctx.createGain(),t=ctx.currentTime;o.frequency.value=f;v.gain.setValueAtTime(.05,t);v.gain.exponentialRampToValueAtTime(.001,t+.2);o.connect(v).connect(masterAudio);o.start();o.stop(t+.21);
}
$('sound').onclick=()=>{sound=!sound;$('sound').textContent=sound?'🔊 Sound':'🔇 Sound';if(sound){audio();beep(440)}
 if(masterAudio)masterAudio.gain.setTargetAtTime(sound ? Number($('volume').value)/100 : 0,ctx.currentTime,.08);
 if(!sound&&window.speechSynthesis)speechSynthesis.cancel();
};
function roadDistance(x,z){return Math.min(abs(x-Math.round(x/GRID)*GRID),abs(z-Math.round(z/GRID)*GRID))}
function obstacle(x,z){
 if(onBypass(x,z))return false;
 if(rapierWorld&&rapierWorld.intersectionWithShape(
  {x,y:.65,z},{x:0,y:0,z:0,w:1},rapierBall
 ))return true;
 // Buildings occupy the inner block; allow travel on roads and sidewalks.
 let ax=((x%GRID)+GRID)%GRID,az=((z%GRID)+GRID)%GRID;
 let i=Math.round(x/GRID),j=Math.round(z/GRID);
 if(abs(i*7+j*11)%9===0&&abs(i*GRID)>1&&Math.hypot(x-i*GRID,z-j*GRID)<3.8)return true;
 if(abs(x)<3.4&&bypassDeck(z)>2)return true;
 return ax>18&&ax<82&&az>18&&az<82;
}
function trafficAt(t){
 let cars=[];
 for(let i=cx-2;i<=cx+2;i++)for(let j=0;j<6;j++){
  let dir=j%2?1:-1,x=i*GRID+dir*3.6;
  let z=dir*((t*(7+j*1.4)+j*137+i*53)%900+900)%900;
  z+=Math.round((bike.z-z)/900)*900;
  if(abs(x-bike.x)<250&&abs(z-bike.z)<300)
   cars.push({x,z,yaw:dir>0?0:Math.PI,col:[0xe6dfcc,0x427a58,0xa94934,0x507c9d][j%4],truck:j===2,kind:j===4?'bus':j===5?'auto':j===3?'scooter':'car'});
 }
 return cars;
}
function physics(dt){
 let b=bike,gas=keys.has('gas'),brake=keys.has('brake'),turn=(keys.has('right')?1:0)-(keys.has('left')?1:0);
 if(tiltOn&&tiltSeen&&!turn&&!walking)turn=tiltValue;
 if(walking){
  b.v=0;b.yaw+=turn*dt*2.4;
  let dir=gas?1:keys.has('reverse')?-1:0,nx=b.x+sin(b.yaw)*dir*1.7*dt,nz=b.z+cos(b.yaw)*dir*1.7*dt;
  if(!obstacle(nx,nz)){b.x=nx;b.z=nz;trip+=Math.abs(dir*1.7*dt)}
  b.lean=0;return;
 }
 if(recovery>0){
  recovery=Math.max(0,recovery-dt);b.v=0;
  impact=Math.max(0,impact-dt*1.4);shake=Math.max(0,shake-dt*1.8);kick=Math.max(0,kick-dt*1.4);
  if(recovery===0&&lastSafe){b.x=lastSafe.x;b.z=lastSafe.z;b.yaw=lastSafe.yaw;b.steer=b.lean=0}
  return;
 }
 let mu=wet ? .48 : .9,limit=.57/(1+b.v*.085);
 b.steer+=(turn*limit-b.steer)*Math.min(1,dt*5);
 let lateral=b.v*b.v*Math.tan(b.steer)/WHEELBASE;
 let grip=mu*9.81,gripScale=Math.min(1,grip/Math.max(.01,abs(lateral)));
 let remaining=Math.sqrt(Math.max(0,grip*grip-(lateral*gripScale)**2));
 let accel=brake?-Math.min(8.2,Math.max(2,remaining)):gas?Math.min(keys.has('boost')?6:3.8,Math.max(1,remaining)):-.55-b.v*b.v*.0015;
 let oldV=b.v;
 if(keys.has('reverse'))b.v=b.v>0?Math.max(0,b.v-9*dt):Math.max(-4,b.v-3*dt);
 else if(b.v<0)b.v=Math.min(0,b.v+(gas||brake?8:2)*dt);
 else b.v=clamp(b.v+accel*dt,0,keys.has('boost')?32:23);
 accelNow=(b.v-oldV)/Math.max(dt,.001);
 slip+=(1-gripScale-slip)*Math.min(1,dt*6);
 let n=Math.max(1,Math.ceil(abs(b.v)*dt/.35)),h=dt/n;
 for(let i=0;i<n;i++){
  // Positive yaw turns right when facing +Z.
  b.yaw+=b.v/WHEELBASE*Math.tan(b.steer)*gripScale*h;
  let nx=b.x+sin(b.yaw)*b.v*h,nz=b.z+cos(b.yaw)*b.v*h;
  let collision=trafficAt(clock).some(v=>abs(nx-v.x)<1.1&&abs(nz-v.z)<(v.truck?3.3:2.4));
  if(obstacle(nx,nz)||collision){
   if(impact<=0){impact=.9;shake=.7;hitCount++;kick=.4;kickSide=turn||1;beep(135)}
   b.v*=.08;b.yaw+=kickSide*.08;recovery=1.2;break;
  }
  b.x=nx;b.z=nz;trip+=abs(b.v)*h;
  if(roadDistance(b.x,b.z)<ROAD-1)lastSafe={x:b.x,z:b.z,yaw:b.yaw};
  if(roadDistance(b.x,b.z)>ROAD)b.v*=Math.max(0,1-h*2);
 }
 let sx=sin(b.yaw)*WHEELBASE/2,sz=cos(b.yaw)*WHEELBASE/2;
 let sh=Math.max(1,Math.ceil(dt/.008)),step=dt/sh;
 for(let k=0;k<sh;k++){
  suspensionStep(frontSpring,roadElevation(b.x+sx,b.z+sz),-accelNow*.004,step);
  suspensionStep(rearSpring,roadElevation(b.x-sx,b.z-sz),accelNow*.004,step);
 }
 pitch+=(clamp((rearSpring.y-frontSpring.y)/WHEELBASE,-.2,.2)-pitch)*Math.min(1,dt*12);
 let desired=clamp(Math.atan(b.v*b.v*Math.tan(b.steer)*gripScale/(WHEELBASE*9.81)),-.7,.7);
 b.lean+=(desired-b.lean)*Math.min(1,dt*5);
 impact=Math.max(0,impact-dt*1.4);shake=Math.max(0,shake-dt*1.8);
 kick=Math.max(0,kick-dt*1.4);
}
function destination(n){return orderTarget()||landmarks[selectedLandmark]}
function vehicle(x,z,yaw,col,truck=false,kind='car'){
 // Car and truck meshes were authored facing local -Z; driving uses +Z.
 if(kind==='car'||kind==='suv'||truck)yaw+=Math.PI;
 let c=cos(yaw),s=sin(yaw);
 function part(dx,y,dz,w,h,d,color){box(x+dx*c+dz*s,y,z-dx*s+dz*c,w,h,d,color,yaw)}
 function point(dx,y,dz){return [x+dx*c+dz*s,y,z-dx*s+dz*c]}
 function face(a,b,c,d,color){quad(point(...a),point(...b),point(...c),point(...d),color)}
 if(kind==='scooter'){
  part(0,.26,0,.23,.25,1.65,0x343a3a);
  part(0,.48,-.32,.54,.37,.92,col);
  part(0,.81,-.33,.48,.12,.69,0x383d3a);
  part(0,.55,.53,.38,.54,.26,col);
  part(0,1.07,.52,.78,.07,.12,0x505c5b);
  for(let dz of [-.7,.72])for(let i=0;i<10;i++){
   let a=i*Math.PI/5,b=(i+1)*Math.PI/5;
   tri(point(0,.24,dz),point(0,.24+sin(a)*.23,dz+cos(a)*.23),point(0,.24+sin(b)*.23,dz+cos(b)*.23),0x252a2a);
  }
  shadow(x,z,.5,1);return;
 }
 if(kind==='bus'){
  part(0,.48,0,2.35,2.5,8.3,0x397a85);
  part(0,2.95,0,2.4,.2,8.4,0xb9c7be);
  for(let side of [-1,1]){
   for(let dz=-3.3;dz<3.6;dz+=1.15)part(side*1.18,1.72,dz,.04,.94,.95,0x435f6b);
   for(let dz of [-2.7,2.7])part(side*1.12,.12,dz,.3,.8,.8,0x292c2c);
  }
  part(0,1.65,4.17,2.05,1.1,.05,0x435f6b);shadow(x,z,1.6,4.5);return;
 }
 if(kind==='auto'){
  part(0,.27,0,1.3,.58,2.3,0xe4b83b);
  part(0,.83,-.25,1.35,.84,1.6,0x427b50);
  part(0,1.67,-.18,1.43,.14,1.75,0x353d3b);
  part(0,1.05,.64,1.15,.55,.06,0x46616b);
  for(let dx of [-.65,.65])part(dx,.1,-.65,.23,.48,.48,0x262b2b);
  part(0,.1,.87,.24,.48,.48,0x262b2b);shadow(x,z,.85,1.35);return;
 }
 function wheel(dx,dz){
  let side=dx<0?-1:1;
  for(let i=0;i<10;i++){
   let a=i*Math.PI/5,b=(i+1)*Math.PI/5;
   let p=(t,r,xx)=>point(xx,.43+sin(t)*r,dz+cos(t)*r);
   quad(p(a,.37,dx),p(b,.37,dx),p(b,.37,dx-side*.22),p(a,.37,dx-side*.22),0x25292a);
   tri(point(dx+side*.01,.43,dz),p(a,.22,dx+side*.01),p(b,.22,dx+side*.01),0x9c9f9a);
  }
 }
 if(!truck){
  // Sloping bonnet, windscreen and rear glass.
  part(0,.38,0,1.8,.48,4.1,col);
  face([-.9,.86,-2.05],[.9,.86,-2.05],[.9,1.01,-.9],[-.9,1.01,-.9],col);
  face([-.9,.86,2.05],[.9,.86,2.05],[.88,1,1.25],[-.88,1,1.25],col);
  face([-.88,1,-.9],[.88,1,-.9],[.69,1.72,-.35],[-.69,1.72,-.35],0x476574);
  face([-.88,1,1.25],[.88,1,1.25],[.69,1.72,.83],[-.69,1.72,.83],0x405965);
  face([-.69,1.72,-.35],[.69,1.72,-.35],[.69,1.72,.83],[-.69,1.72,.83],col);
  for(let side of [-1,1]){
   face([side*.88,1,-.9],[side*.69,1.72,-.35],[side*.69,1.72,.83],[side*.88,1,1.25],0x405d68);
   part(side*.8,1,.25,.08,.72,.09,col);
   part(side*.91,.91,.55,.04,.07,.26,0xb6b8aa);
   part(side*1.0,1.05,-.55,.28,.16,.26,col);
   for(let dz of [-1.28,1.28])wheel(side*.99,dz);
   part(side*.62,.64,-2.06,.48,.2,.06,0xe9ddba);
   part(side*.65,.65,2.06,.42,.2,.06,0xbe402c);
  }
  part(0,.46,-2.08,1.7,.15,.09,0x565b57);
  part(0,.51,2.09,1.7,.13,.1,0x565b57);
  shadow(x,z,1.25,2.35);return;
 }
 part(0,.38,0,1.9,.75,truck?5.8:4.1,col);
 part(0,1.12,truck?1.8:0,1.7,truck?1.4:.8,truck?1.7:2.4,0x426471);
 if(truck)part(0,1.1,-.9,2,2.2,3.6,0xb87c3e);
 for(let dx of [-.93,.93])for(let dz of [-1.35,1.35])part(dx,.12,dz,.28,.64,.7,0x272c2d);
 for(let dx of [-.65,.65])part(dx,.67,-(truck?2.9:2.05),.42,.22,.08,0xd84a32);
 shadow(x,z,1.35,truck?3.3:2.4);
 if(!truck){
  part(0,1.92,0,1.45,.08,2,0x72898d);
  for(let dx of [-.94,.94]){
   part(dx,1.17,.2,.05,.65,.09,col);
   part(dx,1.08,-.9,.3,.17,.32,col);
  }
 }
}
function human(x,z,id,t,yaw=0,moving=false){
 let type=abs(id)%6,scale=type===3 ? .72 : 1;
 let col=[0x327e80,0xb85c42,0xd3a248,0x71658a,0x6b8150,0xc18492][abs(id)%6];
 let phase=t*5.5+id,walk=moving?sin(phase)*.23:0,bob=moving?Math.abs(sin(phase))*.035:0;
 let start=verts.length;
 shadow(x,z,.35,.25);
 let bodyStart=verts.length;
 oval(x,1.34+bob,z,.23,.38,.15,col,8,4);
 oval(x,1.82+bob,z,.15,.2,.15,0xb87e58,8,4);
 oval(x,1.97+bob,z,.155,.09,.155,type===4?0xb9b8ae:0x363532,8,3);
 oval(x,1.81+bob,z+.145,.047,.055,.065,0xb87e58,6,3);
 if(type===1)oval(x,.99,z,.3,.32,.2,col,8,4);
 if(type===2){box(x,1.12,z-.2,.48,.32,.08,0xe8ce96)}
 if(type===4)box(x+.4,.1,z,.045,.95,.045,0x775437);
 if(type===5){box(x+.48,.65,z,.65,.35,.4,0xad7846);box(x+.48,1,z,.72,.08,.45,0xd3aa65)}
 for(let side of [-1,1]){
  let dx=side*.12,w=walk*side;
  let lift=moving?Math.max(0,cos(phase)*side)*.09:0;
  limb([x+dx,1.04+bob,z],[x+dx,.55+lift*.5,z+w*.55],.095,0x364951);
  limb([x+dx,.55+lift*.5,z+w*.55],[x+dx,.13+lift,z+w],.075,0x364951);
  oval(x+dx,.11+lift,z+w+.05,.085,.07,.15,0x3d3833,6,3);
  let shoulder=[x+side*.2,1.56+bob,z],elbow=[x+side*.29,1.26+bob,z-w*.65],hand=[x+side*.28,1+bob,z-w];
  limb(shoulder,elbow,.085,col);limb(elbow,hand,.057,0xb87e58);
  oval(...hand,.065,.075,.065,0xb87e58,5,3);
 }
 let c=cos(yaw),s=sin(yaw);
 for(let i=bodyStart;i<verts.length;i+=6){
  let dx=verts[i]-x,dz=verts[i+2]-z;
  verts[i]=x+dx*c+dz*s;verts[i+2]=z-dx*s+dz*c;
 }
 if(scale!==1)for(let i=start;i<verts.length;i+=6){verts[i]=x+(verts[i]-x)*scale;verts[i+1]*=scale;verts[i+2]=z+(verts[i+2]-z)*scale}
}
function activitySpot(x,z,id,t){
 let kind=abs(id)%4;
 if(kind===0){
  box(x,.6,z,2,.12,.6,0x97663e);box(x-.7,0,z,.13,.6,.45,0x63513d);
  box(x+.7,0,z,.13,.6,.45,0x63513d);
  human(x+1.3,z,id,t);
 }else if(kind===1){
  box(x+.9,0,z,1.3,.95,.65,0xa47342);box(x+.9,.95,z,1.45,.12,.8,0xe0b36e);
  box(x+.9,2.3,z,2,.17,1.3,0xb95d3d);box(x+.3,0,z,.06,2.3,.06,0x78684f);
  human(x-.5,z,id,t);
 }else if(kind===2){
  human(x,z,id,t);human(x+1.5,z+.3,id+1,t);
 }else{
  human(x,z,id,t);box(x,.95,z-.22,.42,.23,.08,0xf0d29a);
 }
}
function dynamic(t){
 verts=[];
 for(let i=cx-1;i<=cx+1;i++)for(let j=cz-1;j<=cz+1;j++){
  let p=parkedAt(i,j);
  vehicle(p.x,p.z,0,0x47888b,p.kind==='truck',p.kind==='bike'?'scooter':p.kind==='suv'?'car':p.kind);
 }
 if(timeOfDay==='night'||timeOfDay==='sunset'){
  for(let i=cx-1;i<=cx+1;i++)for(let j=cz-1;j<=cz+1;j++){
   let x=i*GRID-9.5,z=j*GRID+22;
   for(let k=0;k<3;k++){
    let zz=z+k*25;
    oval(x,4.78,zz,.53,.08,.23,0xffd787,6,3);
    if(timeOfDay==='night'){
     // Warm pools of light on the pavement.
     for(let q=0;q<12;q++){
      let a=q*Math.PI/6,b=(q+1)*Math.PI/6;
      tri([x+1,.081,zz],[x+1+cos(a)*2.8,.081,zz+sin(a)*4.1],
       [x+1+cos(b)*2.8,.081,zz+sin(b)*4.1],0x927f53);
     }
    }
   }
  }
 }
 for(let i=cx-1;i<=cx+1;i++)for(let j=cz-1;j<=cz+1;j++){
  if(abs(i*7+j*11)%3===0&&abs(i*7+j*11)%9!==0)signal(i*GRID+9,j*GRID+9);
 }
 // Moving vehicles follow the street grid.
 for(let v of trafficAt(t))vehicle(v.x,v.z,v.yaw,v.col,v.truck,v.kind);
 friends.forEach((f,i)=>{
  let [x,z]=friendPos(f,i,t);
  let yaw=Math.atan2(3*.35*cos(t*.35+i),-3*.3*sin(t*.3+i));
  if(Math.hypot(x-bike.x,z-bike.z)<150)human(x,z,i+12,t,yaw,true);
 });
 for(let i=cx-1;i<=cx+1;i++)for(let j=cz-1;j<=cz+1;j++){
  for(let k=0;k<2;k++){
   let x=i*GRID-12+Math.sin(t*.45+i+k)*1.2,z=j*GRID+32+k*32;
   if(Math.hypot(x-bike.x,z-bike.z)<65)animal(x,z,Math.abs(i*7+j*11+k),t);
  }
 }
 let marker=destination(target);
 if(orderPhase==='deliver'&&order&&Math.hypot(order.customer.x-bike.x,order.customer.z-bike.z)<140){
  human(order.customer.x,order.customer.z,31+orderSeq,t,Math.PI,false);
 }
 if(abs(marker.x-bike.x)<200&&abs(marker.z-bike.z)<250){
  for(let dx of [-4,4])box(marker.x+dx,0,marker.z, .18,4,.18,0xd5a443);
  box(marker.x,3.6,marker.z,8.2,.7,.35,0x268575);
  slab(marker.x,marker.z,7,3,.085,0xe5b54d);
 }
 for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
  let x=(cx+i)*GRID+11,z=(cz+j)*GRID+19;
  for(let k=0;k<9;k++){
   let id=(cx+i)*137+(cz+j)*29+k;
   let moving=abs(id)%6===0||abs(id)%6===3;
   let wave=t*.5+k+i;
   let zz=z+(k%3)*21+(k>=3?7:0)+(moving?sin(wave)*4:0);
   let xx=x+(k>=3?2.5:0);
   if(abs(xx-bike.x)<130&&abs(zz-bike.z)<130)human(xx,zz,id,t,moving?(cos(wave)>0?0:Math.PI):(id%4)*Math.PI/2,moving);
  }
  let ax=(cx+i)*GRID-11,az=(cz+j)*GRID+30;
  if(abs(ax-bike.x)<85&&abs(az-bike.z)<85)activitySpot(ax,az,(cx+i)*19+(cz+j)*43,t);
 }
 let b=bike,c=cos(b.yaw),s=sin(b.yaw);
 if(cameraMode==='first'&&!walking)return;
 if(walking){human(b.x,b.z,names.indexOf($('rider').value),t,b.yaw,keys.has('gas')||keys.has('reverse'));return}
 if(selectedVehicle!=='bike'){
  vehicle(b.x,b.z,b.yaw,0xd29732,selectedVehicle==='truck',selectedVehicle==='suv'?'car':selectedVehicle);
  return;
 }
 let deck=onBypass(b.x,b.z)?bypassDeck(b.z)+.13:0;
 b.lean=clamp(b.lean,-.7,.7);
 function part(dx,y,dz,w,h,d,col){
  let tilt=dx*Math.cos(b.lean)+y*Math.sin(b.lean),yy=y*Math.cos(b.lean)-dx*Math.sin(b.lean);
  let wheelLift=(frontSpring.y+rearSpring.y)*.5;
  yy+=wheelLift-dz*Math.sin(pitch);
  box(b.x+tilt*c+dz*s,yy+deck,b.z-tilt*s+dz*c,w,h,d,col,b.yaw)
 }
 function bp(dx,y,dz){
  let tilt=dx*cos(b.lean)+y*sin(b.lean),yy=y*cos(b.lean)-dx*sin(b.lean);
  return [b.x+tilt*c+dz*s,yy+deck+(frontSpring.y+rearSpring.y)*.5-dz*sin(pitch),b.z-tilt*s+dz*c];
 }
 // Separate wheels, hubs, forks and frame.
 for(let dz of [-.78,.78]){
  let wheelY=.31;
  for(let i=0;i<14;i++){
   let a=i*Math.PI/7,q=(i+1)*Math.PI/7;
   let p=(t,r,dx)=>bp(dx,wheelY+sin(t)*r,dz+cos(t)*r);
   quad(p(a,.3,-.095),p(q,.3,-.095),p(q,.3,.095),p(a,.3,.095),0x252b2b);
   for(let dx of [-.096,.096]){
    quad(p(a,.3,dx),p(q,.3,dx),p(q,.23,dx),p(a,.23,dx),0x343a39);
    tri(bp(dx,wheelY,dz),p(a,.2,dx),p(q,.2,dx),i%2?0x9ba4a0:0x6f7976);
   }
  }
  for(let dx of [-.13,.13])limb(bp(dx,.32,dz),bp(dx,.85,dz*.65),.035,0x78827e);
 }
 limb(bp(0,.4,-.65),bp(0,.78,.35),.075,0x454c49);
 limb(bp(0,.4,-.65),bp(0,.4,.55),.065,0x454c49);
 part(0,.43,-.2,.58,.42,1.25,0xd29732);
 part(0,.78,-.25,.48,.12,.7,0x334349);
 part(0,.88,-.12,.49,.6,.33,0x277c81);
 part(0,1.48,-.1,.38,.4,.38,0xeab844);
 part(0,.8,.55,.8,.09,.12,0x394c50);
 part(0,.59,-.87,.38,.18,.08,0xe04e35);
}
function render(){
 if(renderer3){
  dynamic(clock);
  dynamic3.geometry.dispose();dynamic3.geometry=geometry3(verts);
  renderer3.render(scene3,camera3);return;
 }
 gl.bindBuffer(gl.ARRAY_BUFFER,staticBuffer);
 gl.enableVertexAttribArray(ap);gl.enableVertexAttribArray(ac);
 gl.vertexAttribPointer(ap,3,gl.FLOAT,false,24,0);gl.vertexAttribPointer(ac,3,gl.FLOAT,false,24,12);
 gl.drawArrays(gl.TRIANGLES,0,staticCount);
 dynamic(clock);
 gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(verts),gl.DYNAMIC_DRAW);
 gl.vertexAttribPointer(ap,3,gl.FLOAT,false,24,0);gl.vertexAttribPointer(ac,3,gl.FLOAT,false,24,12);
 gl.drawArrays(gl.TRIANGLES,0,verts.length/6);
}
function vectorUniform(n,x,y,z){
 if(material3)material3.uniforms[n].value.set(x,y,z);
 else gl.uniform3f(loc[n],x,y,z);
}
function scalarUniform(n,v){
 if(material3)material3.uniforms[n].value=v;
 else gl.uniform1f(loc[n],v);
}
function drawMap(b,dest){
 let m=$('map3d').getContext('2d'),w=156,h=130,scale=.43,midX=w/2,midY=73;
 let px=x=>midX+(x-b.x)*scale,py=z=>midY-(z-b.z)*scale;
 let colors=['#b6a780','#9eae8d','#d6b880','#b5a48c','#9c9c8e','#b6b6a8','#aaa89f','#829e68'];
 m.fillStyle='#344b46';m.fillRect(0,0,w,h);
 m.save();m.beginPath();m.rect(0,21,w,h-21);m.clip();
 let ix=Math.floor(b.x/GRID),iz=Math.floor(b.z/GRID);
 for(let i=ix-2;i<=ix+2;i++)for(let j=iz-2;j<=iz+2;j++){
  let x=i*GRID,z=j*GRID;
  m.fillStyle=colors[areaAt(x,z)];m.fillRect(px(x),py(z+GRID),GRID*scale,GRID*scale);
  m.fillStyle='#a6ae97';m.fillRect(px(x+20),py(z+75),8,8);
 }
 m.strokeStyle='#c0c1ad';m.lineWidth=6;
 for(let i=ix-2;i<=ix+2;i++){m.beginPath();m.moveTo(px(i*GRID),21);m.lineTo(px(i*GRID),h);m.stroke()}
 for(let j=iz-2;j<=iz+2;j++){m.beginPath();m.moveTo(0,py(j*GRID));m.lineTo(w,py(j*GRID));m.stroke()}
 m.font='bold 9px system-ui';m.textAlign='left';
 for(let j=iz-2;j<=iz+2;j++){
  let z=j*GRID,label=areaName(b.x,z),y=py(z+43);
  if(y>32&&y<h-8){m.fillStyle='#20383cbd';m.fillRect(3,y-8,Math.min(94,label.length*5.4+8),12);
   m.fillStyle='#fff1cb';m.fillText(label,7,y+1)}
 }
 m.strokeStyle='#58eee0';m.lineWidth=3;m.beginPath();m.moveTo(midX,midY);
 for(let [x,z] of navRoute)m.lineTo(px(x),py(z));m.stroke();
 for(let l of landmarks)if(Math.hypot(l.x-b.x,l.z-b.z)<135){
  m.fillStyle='#ffe1a2';m.beginPath();m.arc(px(l.x),py(l.z),3,0,7);m.fill();
 }
 for(let f of friends){
  let x=px(f.x),y=py(f.z);
  if(x<4||x>w-4||y<27||y>h-4)continue;
  m.fillStyle='#faab75';m.fillRect(x-3,y-3,6,6);
  m.fillStyle='#fff3d0';m.font='bold 8px system-ui';m.fillText(f.name,x+4,y+3);
 }
 m.fillStyle='#fa7050';m.beginPath();m.arc(clamp(px(dest.x),5,w-5),clamp(py(dest.z),26,h-5),4,0,7);m.fill();
 m.save();m.translate(midX,midY);m.rotate(b.yaw);m.fillStyle='#ffdd75';m.beginPath();m.moveTo(0,-7);m.lineTo(5,5);m.lineTo(-5,5);m.closePath();m.fill();m.restore();m.restore();
 m.fillStyle='#20383c';m.fillRect(0,0,w,21);m.fillStyle='#ffe5ac';m.font='bold 12px system-ui';m.textAlign='center';m.fillText(areaName(b.x,b.z),w/2,15);
}
const cityMap=$('cityMap'),cityCtx=cityMap.getContext('2d');
let mapOpen=false,deliveredHere=false;
let navRoute=[],navKey='',navIndex=0;
function roadSnap(x,z){
 let rx=Math.round(x/GRID)*GRID,rz=Math.round(z/GRID)*GRID;
 return abs(x-rx)<abs(z-rz)?[rx,z]:[x,rz];
}
function updateRoute(b,dest){
 let start=roadSnap(b.x,b.z),end=roadSnap(dest.x,dest.z);
 // Rebuild only on destination changes or when the rider leaves the route corridor.
 let nearSegment=navRoute.some((p,i)=>{
  if(!i)return false;let a=navRoute[i-1],dx=p[0]-a[0],dz=p[1]-a[1],l=dx*dx+dz*dz;
  let t=l?clamp(((b.x-a[0])*dx+(b.z-a[1])*dz)/l,0,1):0;
  return i>=navIndex&&Math.hypot(b.x-a[0]-dx*t,b.z-a[1]-dz*t)<18;
 });
 if(navKey!==String(dest.id)||!nearSegment){
  let a=[Math.round(start[0]/GRID)*GRID,Math.round(start[1]/GRID)*GRID];
  let e=[Math.round(end[0]/GRID)*GRID,Math.round(end[1]/GRID)*GRID];
  let options=[[e[0],a[1]],[a[0],e[1]]];
  let mid=options.sort((p,q)=>Math.hypot(p[0]-b.x,p[1]-b.z)-Math.hypot(q[0]-b.x,q[1]-b.z))[0];
  navRoute=[[b.x,b.z],start,a,mid,e,end,[dest.x,dest.z]].filter((p,i,ar)=>!i||Math.hypot(p[0]-ar[i-1][0],p[1]-ar[i-1][1])>.5);
  navKey=String(dest.id);navIndex=1;
 }
 while(navIndex<navRoute.length-1&&Math.hypot(navRoute[navIndex][0]-b.x,navRoute[navIndex][1]-b.z)<10)navIndex++;
 let next=navRoute[navIndex]||[dest.x,dest.z],remaining=Math.hypot(next[0]-b.x,next[1]-b.z);
 for(let i=navIndex+1;i<navRoute.length;i++)remaining+=Math.hypot(navRoute[i][0]-navRoute[i-1][0],navRoute[i][1]-navRoute[i-1][1]);
 return {next,remaining};
}
function turnHint(b,next){
 let a=Math.atan2(next[0]-b.x,next[1]-b.z)-b.yaw;
 a=Math.atan2(sin(a),cos(a));
 return abs(a)>2.5?'U-turn':a>.35?'Turn right':a<-.35?'Turn left':'Continue straight';
}
landmarks.forEach(l=>{let opt=document.createElement('option');opt.value=l.id;opt.textContent=l.name+' — '+l.area;$('landmarkSelect').appendChild(opt)});
$('landmarkSearch').oninput=()=>{
 let q=$('landmarkSearch').value.trim().toLowerCase();
 for(let opt of $('landmarkSelect').options)opt.hidden=!opt.textContent.toLowerCase().includes(q);
 let first=landmarks.find(l=>(l.name+' '+l.area).toLowerCase().includes(q));
 if(first){$('landmarkSelect').value=first.id;selectedLandmark=first.id;drawCity()}
};
function cityPoint(x,z){return [325+x*.33,195-z*.28]}
function drawCity(){
 let m=cityCtx;m.fillStyle='#d9d4b8';m.fillRect(0,0,650,390);
 // Home markers are drawn after the street grid below.
 // Schematic neighbourhood blocks and connecting streets.
 for(let i=-9;i<=9;i++)for(let j=-7;j<=7;j++){
  let [x,y]=cityPoint(i*100,j*100);
  m.fillStyle=['#c8c4a5','#b4c39f','#dbc7a2'][Math.floor(rnd(i*31+j*19)*3)];
  m.fillRect(x+2,y-26,29,24);
  m.strokeStyle='#f2e6cc';m.lineWidth=2;m.strokeRect(x,y-28,33,28);
 }
 m.strokeStyle='#69a6b0';m.lineWidth=13;m.beginPath();
 [[-850,180],[-400,130],[-80,100],[220,170],[750,330]].forEach(([x,z],i)=>{let p=cityPoint(x,z);i?m.lineTo(...p):m.moveTo(...p)});m.stroke();
 // District labels correspond to the same regions used by the 3D world.
 districtCentres.forEach(([i,j],n)=>{
  let [x,y]=cityPoint(i*GRID+50,j*GRID+50);
  m.font='bold 11px system-ui';m.textAlign='center';
  let w=m.measureText(zones[n]).width+12;
  m.fillStyle='#20383cdd';m.fillRect(x-w/2,y-23,w,15);
  m.fillStyle='#ffe5ac';m.fillText(zones[n],x,y-12);
 });
 if(navRoute.length){
  m.strokeStyle='#247d75';m.lineWidth=3;m.beginPath();
  navRoute.forEach(([x,z],i)=>{let p=cityPoint(x,z);i?m.lineTo(...p):m.moveTo(...p)});m.stroke();
 }
 for(let f of friends){
  let [x,y]=cityPoint(f.x,f.z);
  m.fillStyle='#a64e32';m.fillRect(x-5,y-5,10,10);
  m.font='bold 9px system-ui';m.textAlign='left';m.fillStyle='#4d3026';m.fillText(f.name,x+6,y+4);
 }
 for(let l of landmarks){
  let [x,y]=cityPoint(l.x,l.z);
  m.fillStyle=l.id===selectedLandmark?'#bd5236':'#26796f';m.beginPath();m.arc(x,y,9,0,7);m.fill();
  m.fillStyle='white';m.font='bold 9px system-ui';m.textAlign='center';m.fillText(l.id+1,x,y+3);
 }
 let [x,y]=cityPoint(bike.x,bike.z);m.fillStyle='#e4a42e';m.beginPath();m.arc(clamp(x,6,644),clamp(y,6,384),5,0,7);m.fill();
}
const atmosphere=$('atmosphere'),atm=atmosphere.getContext('2d');
function drawAtmosphere(b){
 let w=atmosphere.width,h=atmosphere.height;
 atm.clearRect(0,0,w,h);
 // Soft cloud banks in the sky.
 let night=timeOfDay==='night';
 if(!night){
  for(let i=0;i<8;i++){
   let x=((i*193-clock*2-b.yaw*80)%1500+1500)%1500-150,y=35+rnd(i+7)*100;
   let g=atm.createRadialGradient(x,y,2,x,y,78);
   g.addColorStop(0,raining?'rgba(91,103,112,.45)':'rgba(255,250,230,.45)');
   g.addColorStop(1,'rgba(220,230,232,0)');atm.fillStyle=g;
   atm.save();atm.translate(x,y);atm.scale(1,.23);atm.fillRect(-80,-80,160,160);atm.restore();
  }
 }
 if(raining){
  atm.strokeStyle='rgba(192,220,230,.52)';atm.lineWidth=1.1;atm.beginPath();
  for(let i=0;i<180;i++){
   let x=((rnd(i+40)*w-clock*85)%w+w)%w,y=(rnd(i+90)*h+clock*(340+rnd(i)*180))%h;
   atm.moveTo(x,y);atm.lineTo(x-4,y+15);
  }
  atm.stroke();
 }
 if(night){
  let g=atm.createRadialGradient(w/2,h*.65,20,w/2,h*.65,w*.62);
  g.addColorStop(0,'rgba(12,19,35,0)');g.addColorStop(1,'rgba(8,13,29,.38)');
  atm.fillStyle=g;atm.fillRect(0,0,w,h);
 }
}
$('openMap').onclick=()=>{mapOpen=true;keys.clear();$('landmarkSelect').value=selectedLandmark;$('mapPanel').hidden=false;drawCity()};
$('closeMap').onclick=()=>{mapOpen=false;$('mapPanel').hidden=true};
$('landmarkSelect').onchange=()=>{selectedLandmark=Number($('landmarkSelect').value);drawCity()};
$('routeSet').onclick=()=>{selectedLandmark=Number($('landmarkSelect').value);deliveredHere=false;navKey='';mapOpen=false;$('mapPanel').hidden=true};
function frame(ms){
 if(document.body.classList.contains('mobilePlay')&&canvas.clientWidth&&Math.abs(canvas.width/canvas.height-canvas.clientWidth/canvas.clientHeight)>.025)resizePlayCanvas();
 let dt=last?Math.min(.04,(ms-last)/1000):0;last=ms;clock+=dt;
 if(playing&&!mapOpen&&!hudEditing)physics(dt);
 if(playing&&!mapOpen){
  if(!order&&clock>=offerAt)makeOffer();
  let d=orderTarget(),near=d&&Math.hypot(bike.x-d.x,bike.z-d.z)<=12&&abs(bike.v)<=1;
  $('actionOrder').disabled=!near;
  $('actionOrder').textContent=orderPhase==='pickup'?'📦 Pick up parcel':'📦 Deliver parcel';
 }
 if(playing&&!mapOpen)talkToFriend(clock);
 let ncx=Math.round(bike.x/GRID),ncz=Math.round(bike.z/GRID);
 if(ncx!==cx||ncz!==cz){cx=ncx;cz=ncz;build(cx,cz)}
 let b=bike,delta=Math.atan2(sin(b.yaw-cameraYaw),cos(b.yaw-cameraYaw));
 cameraYaw+=delta*Math.min(1,dt*(walking?9:5));
 let viewYaw=cameraYaw+(cameraMode==='front'&&!walking?Math.PI:0);
 let s=sin(viewYaw),c=cos(viewYaw),right=[c,0,-s],roll=-b.lean*.16+kick*kickSide*.3;
 let up=[right[0]*sin(roll),cos(roll),right[2]*sin(roll)];
 let camPitch=(cameraMode==='first'||walking?-.035:-.095)+pitch*.22-accelNow*.001;
 let forward=[s*Math.sqrt(1-camPitch*camPitch),camPitch,c*Math.sqrt(1-camPitch*camPitch)];
 let j=shake*sin(clock*92)*.32;
 let deck=onBypass(b.x,b.z)?bypassDeck(b.z):0;
 let distance=walking?3:cameraMode==='wide'?10:cameraMode==='front'?4.5:cameraMode==='first'?-.38:6;
 let height=walking?1.75:cameraMode==='wide'?4:cameraMode==='front'?1.7:cameraMode==='first'?1.55:2.65;
 vectorUniform('eye',b.x-s*distance+right[0]*j,height+deck+(frontSpring.y+rearSpring.y)*.3+shake*cos(clock*85)*.12,b.z-c*distance+right[2]*j);
 vectorUniform('right',...right);vectorUniform('up',...up);vectorUniform('forward',...forward);
 scalarUniform('aspect',canvas.width/canvas.height);
 let light=lightPresets[timeOfDay];
 scalarUniform('daylight',light.level*(wet ? .87 : 1));
 scalarUniform('wetness',wet?1:0);
 scalarUniform('nightness',timeOfDay==='night'?1:0);
 vectorUniform('lampDir',s,-.17,c);
 gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 let horizon=timeOfDay==='night'?'#293248':timeOfDay==='sunset'?'#e7ad80':'#d0d5c2';
 let ground=timeOfDay==='night'?'#343943':'#b5a27b';
 canvas.style.background='linear-gradient(180deg,rgb('+light.sky.map(v=>Math.round(v*255)).join(',')+'),'+horizon+' 52%,'+ground+' 75%)';
 render();
 drawAtmosphere(b);
 if(impact>0){
  let el=$('impact');el.hidden=false;
 }else $('impact').hidden=true;
 if(osc&&ctx){
  let t=ctx.currentTime,rev=playing ? b.v : 0;
  osc.frequency.setTargetAtTime(27+rev*3.6+sin(clock*19)*1.1,t,.12);
  if(osc.harmonic)osc.harmonic.frequency.setTargetAtTime(54+rev*7.2,t,.12);
  vol.gain.setTargetAtTime(sound ? (playing ? .07+rev*.002 : .025) : 0,t,.1);
  if(osc.wind)osc.wind.gain.setTargetAtTime(sound&&playing ? rev*.0018 : 0,t,.2);
  trafficAudio();
 }
 $('speed').textContent=Math.round(abs(b.v)*3.6);$('count').textContent=drops;$('rank').textContent='Lv '+(1+Math.floor(points/500));
 let stopDist=b.v*b.v/(2*(wet ? .48 : .9)*9.81)+b.v*.7;
 $('physicsStatus').textContent='Grip '+(wet?'Wet':'Dry')+' · Estimated stopping distance '+Math.round(stopDist)+' m · Lean '+Math.round(b.lean*180/Math.PI)+'° · Front '+Math.round(frontSpring.y*1000)+' mm / Rear '+Math.round(rearSpring.y*1000)+' mm'+(slip>.12?' · Grip limit':'')+(recovery>0?' · Recovering':'');
 $('board').innerHTML='<li>Points <b>'+points+'</b></li><li>Deliveries <b>'+drops+'</b></li><li>Impacts <b>'+hitCount+'</b></li><li>Distance <b>'+Math.round(trip)+' m</b></li>';
 let dest=destination(target),route=updateRoute(b,dest);
 $('dest').textContent=dest.name+' · '+dest.area;
 let dx=route.next[0]-b.x,dz=route.next[1]-b.z;
 let eta=Math.ceil(route.remaining/Math.max(5,b.v));
 $('distance').textContent=Math.round(route.remaining)+' m · '+Math.floor(eta/60)+'m '+eta%60+'s';
 $('turnHint').textContent=turnHint(b,route.next);
 let angle=Math.atan2(dx,dz)-b.yaw;angle=Math.atan2(sin(angle),cos(angle));
 $('arrow').textContent=abs(angle)>2.5?'↓':angle>.35?'↗':angle<-.35?'↖':'↑';
 drawMap(b,dest);
 requestAnimationFrame(frame);
}
initGraphics();
build(0,0);
applyHud();
if(window.RAPIER)RAPIER.init().then(()=>{rapierReady=true;syncPhysics(cx,cz)}).catch(e=>console.warn('Rapier unavailable; using road collision checks.',e));
requestAnimationFrame(frame);
