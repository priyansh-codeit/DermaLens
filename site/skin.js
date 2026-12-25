try{if(location.hash=="#poster")throw Error("Poster");
const canvas=document.querySelector('canvas');
const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,failIfMajorPerformanceCaveat:true});
if(!gl)throw Error('Use the static preview without hardware acceleration');
const debug=gl.getExtension('WEBGL_debug_renderer_info');
if(debug && /swiftshader|llvmpipe|software rasterizer/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL)))throw Error('Software rendering');
const T=THREE,scene=new T.Scene(),cam=new T.OrthographicCamera(-8,8,5,-5,.1,100),renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true});
cam.position.z=24;
let group=new T.Group();scene.add(group);
let seed=22,R=()=> (seed=seed*16807%2147483647)/2147483647;
const sin=Math.sin,cos=Math.cos;
function mesh(g,c){let m=new T.Mesh(g,new T.MeshStandardMaterial({color:c,roughness:.57,side:T.DoubleSide}));group.add(m);return m}
scene.add(new T.HemisphereLight(0xffede4,0xff8580,1.65));
for(let [x,y,z,c,i] of [[-6,9,5,0xffe7d0,2.25],[6,3,-5,0xff8055,3.2],[5,0,4,0xffddd4,.55]]){let l=new T.DirectionalLight(c,i);l.position.set(x,y,z);scene.add(l)}
function wave(x,z){return .17*sin(1.42*x+.4*z)+.09*cos(2.35*x-z)+.035*sin(5*x+z)+.03*sin(8*x-3*z)}
function layer(h,b,color,top=false){
let geo=new T.PlaneGeometry(36,1,360,top?90:10),p=geo.attributes.position;
for(let i=0;i<p.count;i++){let x=p.getX(i),v=p.getY(i)+.5,z=top?-v*9:0,y=wave(x,z)+h-(1-v)*b;if(!top)z=.035*sin(x*5+v);p.setXYZ(i,x,y,z)}
geo.computeVertexNormals();let m=mesh(geo,color);
let a=document.createElement('canvas');a.width=512;a.height=512;let q=a.getContext('2d');q.fillStyle='#eee';q.fillRect(0,0,512,512);
for(let i=0;i<5500;i++){q.fillStyle='rgba(85,20,10,'+R()*.19+')';q.beginPath();q.ellipse(R()*512,R()*512,1+R()*3,1+R(),R()*3,0,7);q.fill()}
let tex=new T.CanvasTexture(a);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(9,top?3:1);m.material.map=tex;m.material.bumpMap=tex;m.material.bumpScale=.055}
layer(0,0,0xffaf86,true);layer(0,.15,0xffbb91);layer(-.14,.75,0xca4f4a);layer(-.87,2.65,0xf68a7b);layer(-3.5,8,0xc26a3a);
function cells(list){let inst=new T.InstancedMesh(new T.SphereGeometry(1,9,6),new T.MeshStandardMaterial({roughness:.49}),list.length),o=new T.Object3D();list.forEach(([x,y,z,a,b,d,c],i)=>{o.position.set(x,y,z);o.scale.set(a,b,d);o.rotation.z=R()*.45-.22;o.updateMatrix();inst.setMatrixAt(i,o.matrix);inst.setColorAt(i,new T.Color(c).multiplyScalar(.74+R()*.32))});group.add(inst)}
let dots=[];
for(let x=-15;x<15;x+=.18)for(let j=0;j<4;j++)dots.push([x+R()*.06,wave(x,0)-.22-j*.18-.05*R(),.04,.108,.115,.075,['#ff9c82','#fc7874','#df505a','#ad3445'][j]]);
for(let x=-15;x<15;x+=.52)for(let j=0;j<11;j++){let r=.25+R()*.19;dots.push([x+.22*R(),wave(x,0)-3.64-j*.46-R()*.19,.09+R()*.24,r,r*.9,r,'#ffbe51'])}
for(let i=0;i<450;i++){let x=R()*30-15;dots.push([x,wave(x,0)-1-R()*2.4,.04,.078,.027,.025,'#ffb9a1'])}cells(dots);
function tube(path,r,c){mesh(new T.TubeGeometry(new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p))),Math.max(14,path.length*3),r,8,false),c)}
for(let k=0;k<2;k++){let path=[],c=k?0x673e75:0xb41d37;for(let x=-16;x<16;x+=.23)path.push([x,-3.08+.23*sin(x*2+3*k),.48+.15*cos(x*2+3*k)]);tube(path,.106,c);
for(let x=-13+k;x<14;x+=2.2){let s=k?1:-1;tube([[x,-3.08+.23*sin(x*2+3*k),.48],[x+.22*s,-2.55,.3],[x-.09*s,-1.95,.26],[x+.26*s,wave(x,0)-1.12,.2]],.042,c)}}
for(let x=-12;x<14;x+=3.5){
let y=wave(x,0);tube([[x,y-.04,.12],[x+.25,-1,.18],[x+.7,-2.3,.17]],.235,0xbe4944);
tube([[x+.7,-2.32,.39],[x+.4,-1.61,.4],[x,y,.38],[x-.44,y+1.25,.24],[x-1.15,y+2.13,.06]],.066,0x491e22);
let p=[];for(let i=0;i<70;i++)p.push([x+1.75+.22*sin(i*.52),-2.65+i*.012+.15*cos(i*.52),.28+.14*sin(i*.26)]);p.push([x+1.9,-1.2,.21],[x+1.64,-.65,.2],[x+1.7,wave(x+1.7,0),.13]);tube(p,.048,0xffd3a6)}
for(let i=0;i<54;i++){let x=R()*28-14,z=-R()*8,y=wave(x,z),h=.45+R()*1.1;tube([[x,y-.08,z],[x-.21,y+h*.6,z],[x-.65,y+h,z-.22]],.026,0x521e20)}
let px=0,py=0,split=0;
onpointermove=e=>{px=e.clientX/innerWidth-.5;py=e.clientY/innerHeight-.5};
function resize(){let w=innerWidth,h=innerHeight;renderer.setPixelRatio(Math.min(1,Math.sqrt(1500000/(w*h))));renderer.setSize(w,h,false);cam.right=5*w/h;cam.left=-cam.right;cam.updateProjectionMatrix()}
resize();addEventListener('resize',resize);
function draw(t){let mobile=innerWidth<700;group.rotation.set(.28+.075*sin(t)+py*.12,.11*cos(t)+px*.26,.39+.035*sin(t),'ZXY');group.position.set(.4*sin(t),mobile?-2.5:-1.25+.17*cos(t),0);renderer.render(scene,cam);document.getElementById("fallback").hidden=true}
let raf; function frame(){cancelAnimationFrame(raf);if(!document.querySelector('main').hidden)return;draw(performance.now()/2200);if(!paused)raf=requestAnimationFrame(frame)}
window.draw=draw;window.frame=frame;frame()}catch(e){pause.hidden=true;document.querySelector('canvas').hidden=true} 
