import * as THREE from './three.module.min.js';
const canvas=document.querySelector('#rail-world'),stage=canvas.parentElement,reduce=matchMedia('(prefers-reduced-motion: reduce)');
let renderer;try{renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'low-power'});}catch{stage.dataset.webgl='fallback';}
if(renderer){
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setClearColor(0x1a1720,1);
const scene=new THREE.Scene();scene.fog=new THREE.FogExp2(0x1a1720,.031);
const camera=new THREE.PerspectiveCamera(39,1,.1,100);const world=new THREE.Group();scene.add(world);
scene.add(new THREE.AmbientLight(0xe9e1f6,1.8));const key=new THREE.DirectionalLight(0xe9e1f6,3.8);key.position.set(-4,10,6);scene.add(key);const rim=new THREE.DirectionalLight(0xc7aaff,2.2);rim.position.set(5,3,-5);scene.add(rim);
const grid=new THREE.GridHelper(36,36,0x50465f,0x302936);grid.position.y=-.75;world.add(grid);
const shell=new THREE.MeshStandardMaterial({color:0x53475e,roughness:.42,metalness:.32}),top=new THREE.MeshStandardMaterial({color:0xc9b7e3,roughness:.46,metalness:.18}),lineMat=new THREE.MeshBasicMaterial({color:0xd8ed44}),dimMat=new THREE.MeshBasicMaterial({color:0x957eb7}),paper=new THREE.MeshStandardMaterial({color:0xeee7f7,roughness:.35}),black=new THREE.MeshStandardMaterial({color:0x201a28,roughness:.32,metalness:.5});
const box=(w,h,d,mat,x=0,y=0,z=0)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);return m;};
const tube=(pts,r,mat)=>new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p))),64,r,8,false),mat);
const ledgers=[];for(const [x,z] of [[-4.5,1.4],[4.5,1.4],[0,-4.5]]){const g=new THREE.Group();g.position.set(x,0,z);for(let i=0;i<4;i++)g.add(box(2.15,.22,1.7,i===3?top:shell,0,.08+i*.32,0));for(let j=0;j<4;j++)g.add(box(1.6,.025,.055,black,0,1.165,-.52+j*.33));world.add(g);ledgers.push(g);}
const hub=new THREE.Group();hub.add(box(3.05,.32,2.85,shell,0,.12,0),box(2.75,.14,2.55,top,0,.38,0));for(let i=0;i<4;i++){const r=new THREE.Mesh(new THREE.TorusGeometry(1.02+i*.18,.037,8,64),i===0?lineMat:dimMat);r.rotation.x=Math.PI/2;r.position.y=.49;hub.add(r)}const core=box(1.1,.85,1.1,black,0,.97,0);hub.add(core);hub.add(box(.85,.07,.85,lineMat,0,1.43,0));world.add(hub);
const paths=[[[ -4.5,.28,1.4],[-3,.28,1.4],[-2,.28,.7],[-1.4,.28,0]],[[1.4,.28,0],[2,.28,.7],[3,.28,1.4],[4.5,.28,1.4]],[[0,.28,-1.4],[0,.28,-2.5],[0,.28,-4.5]]];const lines=paths.map(p=>{const t=tube(p,.045,dimMat);world.add(t);return t});const curves=paths.map(p=>new THREE.CatmullRomCurve3(p.map(v=>new THREE.Vector3(...v))));const packet=new THREE.Mesh(new THREE.BoxGeometry(.37,.37,.37),lineMat);world.add(packet);
// Abstract record plates, spatial geometry rather than a flat illustration.
const archive=new THREE.Group();archive.position.set(0,.6,-1.7);for(let i=0;i<5;i++){const plate=box(2.3,.065,1.55,paper,0,i*.24,0);archive.add(plate);for(let k=0;k<3;k++)archive.add(box(1.65-k*.2,.018,.035,black,0,i*.24+.045,-.35+k*.28))}world.add(archive);
const gate=new THREE.Group();gate.add(box(.15,2.2,2.8,black,0,1.1,0));gate.add(box(.19,2.05,.1,lineMat,0,1.08,-1.33),box(.19,2.05,.1,lineMat,0,1.08,1.33),box(.19,.08,2.8,lineMat,0,2.15,0));gate.position.set(-2.1,.15,.6);world.add(gate);
let visible=false,paused=reduce.matches,lost=false,raf=0,current=0,target=window.railProgress||0;
function resize(){const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.clearViewOffset();if(w>900)camera.setViewOffset(w,h,-Math.round(w*.18),0,w,h);camera.updateProjectionMatrix();draw(true);}
function draw(force=false){if(lost)return;current=force||paused?target:current+(target-current)*.085;const p=current;const t=p*2;const angle=.5+p*.95;const distance=19.8-p*.8;camera.position.set(Math.sin(angle)*distance,11.5-p*.6,Math.cos(angle)*distance);camera.lookAt(0,.4,-.5);world.position.x=0;world.scale.setScalar(stage.clientWidth<600?.92:1);hub.rotation.y=p*.8;gate.scale.y=1-Math.min(1,p*3)*.18;gate.position.y=.15;archive.position.y=.6+Math.max(0,(p-.55)*3);archive.visible=p>.42;for(let i=0;i<lines.length;i++)lines[i].material=(p>.22&&i<2)||(p>.65&&i===2)?lineMat:dimMat;const n=Math.min(2,Math.floor(p*3)),v=p===1?1:(p*3)%1;packet.position.copy(curves[n].getPointAt(v));packet.position.y+=.22;packet.rotation.y=p*5;renderer.render(scene,camera);}
function tick(){raf=0;if(!visible||document.hidden||paused||lost)return;draw();if(Math.abs(target-current)>.001)raf=requestAnimationFrame(tick);}
function wake(){if(visible&&!document.hidden&&!paused&&!lost&&!raf)raf=requestAnimationFrame(tick)}
new ResizeObserver(resize).observe(stage);new IntersectionObserver(es=>{visible=es[0].isIntersecting;if(visible){draw(true);wake()}else if(raf){cancelAnimationFrame(raf);raf=0}}).observe(stage);
window.addEventListener('rail-scroll',e=>{target=e.detail;if(paused){draw(true)}else wake()});window.addEventListener('rail-motion',e=>{paused=e.detail;if(paused){if(raf)cancelAnimationFrame(raf);raf=0;draw(true)}else wake()});document.addEventListener('visibilitychange',wake);
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;stage.dataset.webgl='fallback';if(raf)cancelAnimationFrame(raf);raf=0});canvas.addEventListener('webglcontextrestored',()=>{lost=false;stage.dataset.webgl='ready';resize();wake()});
stage.dataset.webgl='ready';resize();
}
