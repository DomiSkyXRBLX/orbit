(()=>{
/* The laptop as a real 3D model (needs three.custom.js).
   orbitLaptop(stage) returns null without WebGL, otherwise:
   pose({w,y,x,pitch,yaw,open})  w = width in px at the hinge, x/y = hinge position in px, angles in degrees
   place(el)                     lays a page element exactly onto the display
   at(u,v)                       page position of a point on the display (0..1) */
window.orbitLaptop=stage=>{try{return build(stage)}catch(e){console.warn('3D laptop off:',e);return null}};
function build(stage){
const T=window.THREE;if(!T)return null;
const canvas=document.createElement('canvas');canvas.id='gl';canvas.setAttribute('aria-hidden','true');
let R;try{R=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'})}catch{return null}
R.toneMapping=T.NeutralToneMapping;R.toneMappingExposure=1.0;
const W=3.04,D=2.12,H=.088,LT=.05,RAD=.17,REAR=.12,SINK=.07,FOV=24;
const scene=new T.Scene(),cam=new T.PerspectiveCamera(FOV,1,10,20000);

/* light: a soft studio, reflected by the metal */
{const s=new T.Scene(),add=(g,c,k,x,y,z,b)=>{const m=new T.Mesh(g,new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(k),side:b?T.BackSide:T.DoubleSide}));m.position.set(x,y,z);s.add(m);m.lookAt(0,0,0);return m};
 add(new T.SphereGeometry(20,24,16),'#c3d0e4',.95,0,0,0,true);
 add(new T.PlaneGeometry(16,9),'#ffffff',4.2,-3,11,3);
 add(new T.PlaneGeometry(5,12),'#ffffff',3.4,-12,3,5);
 add(new T.PlaneGeometry(4,10),'#dbe9ff',2.4,12,4,2);
 add(new T.PlaneGeometry(14,3),'#ffffff',1.6,0,3,13);
 add(new T.PlaneGeometry(24,24),'#3d74e6',.5,0,-9,0);
 const p=new T.PMREMGenerator(R);scene.environment=p.fromScene(s,.03).texture;p.dispose()}
const sun=new T.DirectionalLight('#ffffff',.9);sun.position.set(-3,6,5);scene.add(sun);

const alu=new T.MeshStandardMaterial({color:'#dfe2e7',metalness:.78,roughness:.38}),
 aluIn=new T.MeshStandardMaterial({color:'#cdd1d8',metalness:.75,roughness:.42}),
 dark=new T.MeshStandardMaterial({color:'#15171c',metalness:.4,roughness:.5}),
 keyM=new T.MeshStandardMaterial({color:'#17191e',metalness:.05,roughness:.62}),
 glass=new T.MeshPhysicalMaterial({color:'#050608',metalness:0,roughness:.12,clearcoat:.3,clearcoatRoughness:.05,envMapIntensity:.16});

/* rounded rectangle; r for the corners at -y, q for those at +y */
function rr(w,h,r,q=r,n=24){const p=new T.Shape(),x=w/2,y=h/2,k=(X,Y,c,a)=>{for(let i=0;i<=n;i++){const t=a+i/n*Math.PI/2;p[p.curves.length||p.z?'lineTo':'moveTo'](X+c*Math.cos(t),Y+c*Math.sin(t));p.z=1}};
 k(x-r,r-y,r,-Math.PI/2);k(x-q,y-q,q,0);k(q-x,y-q,q,Math.PI/2);k(r-x,r-y,r,Math.PI);return p}
/* slab lying flat: top face at y=0, soft edges all round */
function slab(w,d,t,r,b,seg=5,cs=18,q=r){const g=new T.ExtrudeGeometry(rr(w-2*b,d-2*b,Math.max(.001,r-b),Math.max(.001,q-b),cs),{depth:t-2*b,bevelEnabled:true,bevelSize:b,bevelThickness:b,bevelSegments:seg,curveSegments:cs});g.rotateX(-Math.PI/2);g.translate(0,-t+b,0);return g}
const flat=(w,d,r,m,y,z,x=0)=>{const g=new T.ShapeGeometry(rr(w,d,r),12);g.rotateX(-Math.PI/2);const o=new T.Mesh(g,m);o.position.set(x,y,z);return o};
function paint(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t}

const root=new T.Group(),model=new T.Group();root.add(model);scene.add(root);model.position.z=0;
const body=new T.Group();body.position.z=0;model.add(body);
body.add(new T.Mesh(slab(W,D,H,RAD,.03,5,18,REAR),alu));
/* thumb notch at the front edge */
{const n=new T.Mesh(slab(.42,.05,.022,.02,.006),new T.MeshStandardMaterial({color:'#9aa0ab',metalness:.8,roughness:.5}));n.position.set(0,.0015,D/2-.022);body.add(n)}
/* keyboard */
const U=.187,RH=.182,rows=[[1.5,...Array(12).fill(1),1],[...Array(13).fill(1),1.5],[1.5,...Array(13).fill(1)],[1.8,...Array(11).fill(1),1.7],[2.35,...Array(10).fill(1),2.15],[1,1,1,1.25,5,1.25,1,1,1,1]];
const cap=[['esc','F1','F2','F3','F4','F5','F6','F7','F8','F9','F10','F11','F12',''],['`',...'1234567890','-','=','delete'].slice(0,14),['tab',...'QWERTYUIOP','[',']','\\'],['caps',...'ASDFGHJKL',';',"'",'return'],['shift',...'ZXCVBNM',',','.','/','shift'],['fn','ctrl','opt','cmd','','cmd','opt','\u2039','\u2022','\u203A']];
const KZ=-D/2+.27,KW=14.5*U,by={},labels=[];
rows.forEach((r,ri)=>{const tot=r.reduce((a,b)=>a+b),k=14.5/tot;let x=-KW/2;r.forEach((u,i)=>{const w=u*U*k;(by[w.toFixed(4)]??=[]).push([x+w/2,KZ+ri*RH]);labels.push([cap[ri][i]||'',x+w/2,KZ+ri*RH]);x+=w})});
{const bed=flat(KW+.045,RH*6+.045,.05,new T.MeshStandardMaterial({color:'#aab0ba',metalness:.6,roughness:.6}),.0012,KZ+RH*2.5);body.add(bed)}
for(const w in by){const g=slab(+w-.022,RH-.022,.009,.03,.0035,2,5),m=new T.InstancedMesh(g,keyM,by[w].length),x=new T.Matrix4();by[w].forEach((q,i)=>m.setMatrixAt(i,x.makeTranslation(q[0],.0095,q[1])));m.frustumCulled=false;body.add(m)}
{const PX=640,tw=Math.round(KW*PX),th=Math.round(RH*6*PX),t=paint(tw,th,(c)=>{c.fillStyle='#e9edf4';c.textAlign='center';c.textBaseline='middle';labels.forEach(([s,x,z])=>{c.font=`500 ${s.length>1?25:38}px Geist,Arial,sans-serif`;c.fillText(s,(x+KW/2)*PX,(z-KZ+RH/2)*PX)})});
 const g=new T.PlaneGeometry(KW,RH*6);g.rotateX(-Math.PI/2);const m=new T.Mesh(g,new T.MeshBasicMaterial({map:t,transparent:true,opacity:.85,depthWrite:false}));m.position.set(0,.0105,KZ+RH*2.5);body.add(m)}
/* trackpad */
const PZ=D/2-.42;
body.add(flat(1.32,.72,.055,new T.MeshStandardMaterial({color:'#8e95a2',metalness:.6,roughness:.6}),.0011,PZ));
body.add(flat(1.306,.706,.05,new T.MeshStandardMaterial({color:'#d6dae0',metalness:.7,roughness:.3}),.0018,PZ));
/* hinge: a dark slot along the back edge, the lid drops in behind it */
body.add(flat(W-2*REAR-.02,.03,.004,dark,.0012,-D/2+.02));

/* lid: turns at the back edge and sinks behind the base while it opens, like the real thing */
const lid=new T.Group();model.add(lid);
const LD=D,shell=new T.Mesh(slab(W,LD,LT,RAD,.018,5,24,REAR),alu);shell.position.set(0,LT,LD/2);lid.add(shell);
const RIM=.016;
{const g=new T.ShapeGeometry(rr(W-2*RIM,LD-2*RIM,REAR-RIM,RAD-RIM),24);g.rotateX(Math.PI/2);const m=new T.Mesh(g,glass);m.position.set(0,-.0012,LD/2);lid.add(m)}
/* display area inside the black border */
const EDGE=.062,SW=W-2*EDGE,SZ0=SINK+.085,SH=LD-SZ0-EDGE,SR=RAD-EDGE; /* same centre as the outer corner, so both curves run parallel */
{const t=paint(512,512,(c,w)=>{c.translate(w/2,w/2);c.scale(w/40,w/40);c.translate(-20,-20);c.lineWidth=3;c.strokeStyle=c.fillStyle='#fff';c.beginPath();c.arc(20,20,15.5,0,7);c.stroke();c.beginPath();c.arc(20,20,6.5,0,7);c.fill();c.globalCompositeOperation='destination-out';c.beginPath();c.arc(31,9,7.4,0,7);c.fill();c.globalCompositeOperation='source-over';c.beginPath();c.arc(31,9,4.6,0,7);c.fill()});
 const g=new T.PlaneGeometry(.5,.5);g.rotateX(-Math.PI/2);const m=new T.Mesh(g,new T.MeshStandardMaterial({color:'#7d8695',metalness:.95,roughness:.16,alphaMap:t,transparent:true}));m.position.set(0,LT+.0015,LD/2);lid.add(m)}
/* contact shadow */
const sh=(()=>{const t=paint(512,400,(c,w,h)=>{c.filter='blur(26px)';c.fillStyle='#03103a';c.beginPath();c.roundRect(78,72,w-156,h-144,30);c.fill()});
 const g=new T.PlaneGeometry(W*512/356,D*400/256);g.rotateX(-Math.PI/2);const m=new T.Mesh(g,new T.MeshBasicMaterial({map:t,transparent:true,opacity:.6,depthWrite:false}));m.position.set(0,-H-.03,.05);m.renderOrder=-1;model.add(m);return m})();

let vw=1,vh=1,camD=1,key='';const v=new T.Vector3();
function resize(){vw=stage.clientWidth;vh=stage.clientHeight;R.setPixelRatio(Math.min(devicePixelRatio||1,2));R.setSize(vw,vh);camD=vh/2/Math.tan(FOV*Math.PI/360);cam.aspect=vw/vh;cam.near=camD*.2;cam.far=camD*4;cam.position.z=camD;cam.updateProjectionMatrix();key=''}
function pose(o){
 const k=[o.w,o.x,o.y,o.pitch,o.yaw,o.open].map(n=>n.toFixed(2)).join();if(k===key)return;key=k;
 const a=o.pitch*Math.PI/180;let s=o.w/W,f=1;
 for(let i=0;i<5;i++){f=camD/(camD+D/2*Math.cos(a)*s);s=o.w/W/f}
 root.scale.setScalar(s);root.rotation.x=a;model.rotation.y=o.yaw*Math.PI/180;
 root.position.set((o.x-vw/2)/f,(vh/2-o.y)/f-D/2*Math.sin(a)*s,0);
 const c=Math.min(1,Math.max(0,(o.open-25)/65)),t=c*c*(3-2*c);lid.position.set(0,.004-(SINK+.004)*t,-D/2-.004*t);lid.rotation.x=-o.open*Math.PI/180;
 scene.updateMatrixWorld(true);R.render(scene,cam);
}
const at=(u,t)=>{v.set((u-.5)*SW,-.002,SZ0+(1-t)*SH).applyMatrix4(lid.matrixWorld).project(cam);return[(v.x+1)/2*vw,(1-v.y)/2*vh]};
/* square-to-quad mapping, so the page element sits on the display in true perspective */
function place(el){
 const w=el.offsetWidth,h=el.offsetHeight,[x0,y0]=at(0,0),[x1,y1]=at(1,0),[x2,y2]=at(1,1),[x3,y3]=at(0,1);
 const area=(x1-x0)*(y3-y0)-(y1-y0)*(x3-x0),vis=area>w*4;el.style.visibility=vis?'visible':'hidden';if(!vis)return;
 const dx1=x1-x2,dx2=x3-x2,dy1=y1-y2,dy2=y3-y2,sx=x0-x1+x2-x3,sy=y0-y1+y2-y3,d=dx1*dy2-dx2*dy1,g=(sx*dy2-dx2*sy)/d,q=(dx1*sy-sx*dy1)/d;
 const m=[(x1-x0+g*x1)/w,(y1-y0+g*y1)/w,0,g/w,(x3-x0+q*x3)/h,(y3-y0+q*y3)/h,0,q/h,0,0,1,0,x0,y0,0,1];
 const q0=(SR/SW*w).toFixed(2),q1=(.02/SW*w).toFixed(2);el.style.borderRadius=`${q0}px ${q0}px ${q1}px ${q1}px`;
 el.style.transform=`matrix3d(${m.map(n=>n.toFixed(9)).join()})`;
}
resize();
return{canvas,resize,pose,place,at,ratio:SH/SW,screen:SW/W,lidH:(LD-SINK)/W,redraw(){key=''}};
}
})();
