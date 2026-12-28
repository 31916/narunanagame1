import * as T from '../vendor/three/three.module.js';
import {STAGES} from './game.js';
import {animateHandover,handoverCue,jacket,wearCoat} from './handover.js';
import {duetCue,faces,actTogether} from './duet.js';
import {hairstyle} from './hair.js';
import {locomotion,recoil} from './character-motion.js';
const TAU=Math.PI*2;
const color=(v)=>new T.Color(v);
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=t=>{t=T.MathUtils.clamp(t,0,1);return t*t*(3-2*t)};
const V=(x,y,z)=>new T.Vector3(x,y,z);
export class World{
 constructor(host){this.scene=new T.Scene();this.scene.matrixWorldAutoUpdate=false;this.scene.background=color(0x0a2033);this.scene.fog=new T.FogExp2(0x0a2033,.025);this.camera=new T.PerspectiveCamera(64,innerWidth/innerHeight,.08,70);this.renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});this.renderer.setSize(innerWidth,innerHeight);this.renderer.outputColorSpace=T.SRGBColorSpace;this.renderer.toneMapping=T.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.16;host.append(this.renderer.domElement);this.meshes={};this.mats=new Map();this.room=new T.Group();this.scene.add(this.room);this.fxRoot=new T.Group();this.scene.add(this.fxRoot);this.view=new T.Group();this.camera.add(this.view);this.scene.add(this.camera);this.ambient=new T.HemisphereLight(0xc8eeff,0x6c727a,1.6);this.scene.add(this.ambient);this.key=new T.DirectionalLight(0xe5f8ff,2.15);this.key.position.set(-3,7,5);this.scene.add(this.key);this.fill=new T.PointLight(0x62d7ff,35,16,2);this.fill.position.set(0,3,-4);this.scene.add(this.fill);this.roomMaterials=[];this.roomTextures=[];this.anim=[];this.buckets=[];this.effects=[];this.quality='medium';this.bunch=this.group(this.scene);this.bouquet(this.bunch);this.batchRigid(this.bunch);this.coat=jacket(this,this.scene);this.naru=this.person(false);this.nana=this.person(true);this.scene.add(this.naru.root,this.nana.root);this.camPos=V(0,1.6,11);this.look=0;this.react=null;this.recover=null;this.selected='fish';this.makeView();this.build(0);this.resize();window.addEventListener('resize',()=>this.resize());}
 geo(kind){const light=this.quality==='low';const key=light?kind+":low":kind;if(this.meshes[key])return this.meshes[key];let g;switch(kind){case 'box':g=new T.BoxGeometry(1,1,1);break;case 'sphere':g=new T.SphereGeometry(1,light?8:16,light?6:12);break;case 'low':g=new T.IcosahedronGeometry(1,0);break;case 'cyl':g=new T.CylinderGeometry(1,1,1,light?10:16);break;case 'cone':g=new T.ConeGeometry(1,1,12);break;case 'torus':g=new T.TorusGeometry(1,.08,light?4:6,light?16:24);break;case 'capsule':g=new T.CapsuleGeometry(.5,1,4,12);break;default:throw Error(kind)}g.userData.kind=kind;return this.meshes[key]=g;}
 material(c,kind='solid'){const light=this.quality==='low';let k=String(c)+'/'+kind+'/'+light;if(this.mats.has(k))return this.mats.get(k);let m;if(kind==='glow')m=new T.MeshBasicMaterial({color:c});else if(light){const transparent=kind==='glass'||kind==='water';m=new T.MeshLambertMaterial({color:c,transparent,opacity:kind==='glass'?.19:kind==='water'?.76:1,depthWrite:!transparent,side:kind==='glass'?T.DoubleSide:T.FrontSide});m.forceSinglePass=true;}else if(kind==='glass')m=new T.MeshStandardMaterial({color:c,transparent:true,opacity:.19,roughness:.2,metalness:.05,depthWrite:false,side:T.DoubleSide});else if(kind==='water')m=new T.MeshStandardMaterial({color:c,transparent:true,opacity:.76,roughness:.22,metalness:.3,depthWrite:false});else m=new T.MeshStandardMaterial({color:c,roughness:kind==='metal'?.35:.78,metalness:kind==='metal'?.65:0});m.userData.surface={c,kind};this.mats.set(k,m);return m;}
 obj(parent,kind,c,x,y,z,sx,sy,sz,mat='solid'){let o=new T.Mesh(this.geo(kind),typeof c==='object'?c:this.material(c,mat));o.position.set(x,y,z);o.scale.set(sx,sy,sz);parent.add(o);return o;}
 box(p,c,x,y,z,w,h,d,m){return this.obj(p,'box',c,x,y,z,w,h,d,m)}
 ball(p,c,x,y,z,a,b,d,m){return this.obj(p,'sphere',c,x,y,z,a,b,d,m)}
 cyl(p,c,x,y,z,r,h,r2=r,m){return this.obj(p,'cyl',c,x,y,z,r,h,r2,m)}
 group(p,x=0,y=0,z=0){let g=new T.Group();g.position.set(x,y,z);p.add(g);return g;}
 label(parent,text,x,y,z,w=3,h=.7,angle=0,sub=''){const canvas=document.createElement('canvas');canvas.width=768;canvas.height=192;const c=canvas.getContext('2d');c.fillStyle='#092738';c.fillRect(0,0,768,192);c.strokeStyle='#438b99';c.lineWidth=4;c.strokeRect(7,7,754,178);c.fillStyle='#9ce9e5';c.font='bold 54px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(text,384,sub?72:96,690);if(sub){c.font='24px sans-serif';c.fillStyle='#c1dbe7';c.fillText(sub,384,136,680)}const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;this.roomTextures.push(tex);let m=new T.MeshBasicMaterial({map:tex});this.roomMaterials.push(m);let q=this.box(parent,m,x,y,z,w,h,.045);q.rotation.y=angle;return q;}
 floorMat(warm=false){const canvas=document.createElement('canvas');canvas.width=256;canvas.height=256;const c=canvas.getContext('2d');c.fillStyle=warm?'#786455':'#526675';c.fillRect(0,0,256,256);let seed=42;const rand=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);for(let i=0;i<2400;i++){let v=rand();c.fillStyle=v<.5?'#ffffff0b':'#0000000b';c.fillRect(rand()*256,rand()*256,2+rand()*12,1+rand()*3)}c.strokeStyle=warm?'#58483f':'#324a58';c.lineWidth=3;c.strokeRect(1,1,254,254);c.strokeStyle='#ffffff22';c.strokeRect(4,4,248,248);let tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(9,16);this.roomTextures.push(tex);let m=new T.MeshStandardMaterial({map:tex,roughness:.66,metalness:.08});this.roomMaterials.push(m);return m;}
 tailoredPart(parent,key,color,profile,depth=1){
   if(!this.meshes[key]){
     this.meshes[key]=new T.LatheGeometry(profile.map(([y,r])=>new T.Vector2(r,y)),20);
   }
   const mesh=new T.Mesh(this.meshes[key],this.material(color));
   mesh.scale.z=depth;parent.add(mesh);return mesh;
 }
 garment(parent,color,y,female){
   const key=female?'cardigan':'jacket';
   if(!this.meshes[key]){
     const profile=[[-.34,.205],[-.33,.213],[-.28,.216],[-.13,.195],[.05,.217],[.19,.245],[.23,.22],[.29,.115],[.29,.084]];
     this.meshes[key]=new T.LatheGeometry(profile.map(([h,r])=>new T.Vector2(r,h)),24);
   }
   const mesh=new T.Mesh(this.meshes[key],this.material(color));
   mesh.position.y=y;mesh.scale.z=.68;parent.add(mesh);return mesh;
 }
 person(female){const root=new T.Group(),body=this.group(root),skin=female?0xf0c2aa:0xe5b297,hair=female?0x49302d:0x282c36,shirt=female?0xc66e8e:0x9eacb5,pants=female?0x344858:0x2d3a4c;const shadow=this.ball(root,0x192a35,0,.018,0,.34,.013,.24);const hip=this.group(body,0,.80,0);this.ball(hip,pants,0,0,0,.20,.13,.13);let torso=this.garment(body,shirt,1.13,female);
 this.cyl(body,skin,0,1.49,0,.073,.15);if(!female){this.box(body,0x43596b,0,1.10,.151,.012,.52,.012);this.box(body,0xdbe9ed,-.10,1.31,.135,.065,.15,.04).rotation.z=-.2;this.box(body,0xdbe9ed,.10,1.31,.135,.065,.15,.04).rotation.z=.2;}else{this.ball(body,0xf2d6d7,0,1.37,.085,.12,.07,.08);this.box(body,0x826e56,.19,1.07,.08,.18,.25,.14);this.box(body,0xb6a18b,.14,1.32,.13,.045,.51,.03).rotation.z=.28;}
 // Give each silhouette a recognisable detail from the follower's viewpoint.
 if(female){
   const strap=this.box(body,0xc5a57f,.015,1.17,-.157,.033,.55,.022);
   strap.rotation.z=-.53;
   const satchel=this.ball(body,0xa37552,.205,.91,-.075,.097,.117,.085);
   satchel.rotation.z=-.12;
 }else{
   this.ball(body,0x536d78,0,1.38,-.095,.211,.118,.111);
   this.ball(body,0x829ba4,0,1.39,-.12,.176,.09,.097);
 }
 const eyes=[],brows=[],pupils=[],head=this.group(body,0,1.66,0);this.tailoredPart(head,'face',skin,[[-.175,.035],[-.163,.073],[-.134,.097],[-.08,.13],[-.015,.149],[.06,.148],[.13,.115],[.18,.035]],.98);for(const s of [-1,1]){this.ball(head,skin,s*.145,-.012,0,.032,.051,.033);const eye=this.group(head,s*.055,.023,.132);eyes.push(eye);this.ball(eye,0xffffff,0,0,0,.031,.018,.011);pupils.push(this.ball(eye,0x343443,0,0,.009,.015,.016,.006));let brow=this.box(head,hair,s*.054,.063,.138,.065,.012,.013);brow.rotation.z=s*.08;brows.push(brow);}
 this.ball(head,skin,0,-.016,.15,.024,.036,.028);let mouth=this.ball(head,0x9c5960,0,-.075,.134,.042,.009,.01);mouth.geometry=mouth.geometry.clone();delete mouth.geometry.userData.kind;
 const lip=mouth.geometry.attributes.position,curve=new Float32Array(lip.count*3);
 for(let n=0;n<lip.count;n++)curve[n*3+1]=1.7*lip.getX(n)**2;
 mouth.geometry.morphTargetsRelative=true;
 mouth.geometry.morphAttributes.position=[new T.BufferAttribute(curve,3)];mouth.updateMorphTargets();
 head.add(hairstyle(female));
 if(female)for(const side of [-1,1])this.ball(head,0xf2c893,side*.15,-.05,.04,.014,.025,.014);
 if(female){
   for(const side of [-1,1]){
     const loop=this.ball(head,0x6fbdae,side*.048,.014,-.194,.055,.032,.025);
     loop.rotation.z=side*.30;
   }
   this.ball(head,0xffd9ad,0,.013,-.213,.022,.021,.014);
 }
 const legs=[],arms=[];for(let s of [-1,1]){let leg=this.group(body,s*.112,.82,0);this.tailoredPart(leg,'trouser-thigh',pants,[[-.43,.068],[-.39,.085],[-.22,.097],[-.05,.106],[.035,.092]],1.04);let knee=this.group(leg,0,-.40,0);this.tailoredPart(knee,'trouser-calf',pants,[[-.34,.072],[-.315,.076],[-.15,.082],[-.045,.084],[.032,.071]],1.03);this.ball(knee,0x222c37,0,-.35,.055,.10,.071,.16);this.box(knee,0xb6c6ca,0,-.39,.055,.18,.035,.26);legs.push({leg,knee});let arm=this.group(body,s*.255,1.35,0);this.tailoredPart(arm,'sleeve',shirt,[[-.32,.068],[-.30,.075],[-.14,.087],[-.025,.096],[.045,.076],[.067,.034]]);let elbow=this.group(arm,0,-.30,0);this.tailoredPart(elbow,'forearm',female?skin:shirt,[[-.237,.046],[-.215,.055],[-.12,.064],[-.025,.072],[.026,.061]]);const hand=this.group(elbow,0,-.235,.008);
 this.ball(hand,skin,0,-.032,0,.049,.057,.027);
 for(let finger=0;finger<4;finger++)this.ball(hand,skin,(finger-1.5)*.021,-.088+Math.abs(finger-1)*.006,0,.012,.036,.013);
 this.ball(hand,skin,-s*.046,-.039,.016,.018,.033,.018).rotation.z=-s*.45;
 this.batchRigid(hand);arms.push({arm,elbow,hand});}
 const gift=this.group(arms[1].elbow,.04,-.22,.11);this.box(gift,0x72c8c7,0,0,0,.22,.23,.19);this.box(gift,0xf8d29c,0,0,.1,.035,.24,.012);this.box(gift,0xf8d29c,0,0,.1,.22,.035,.012);gift.visible=false;
 if(female){
   const pleats=new T.CylinderGeometry(.168,.252,.26,32);
   const pos=pleats.attributes.position;
   for(let i=0;i<pos.count;i++){
     const x=pos.getX(i),z=pos.getZ(i);
     const fold=1+.055*Math.cos(16*Math.atan2(x,z));
     pos.setXYZ(i,x*fold,pos.getY(i),z*fold*.77);
   }
   pleats.computeVertexNormals();const skirt=new T.Mesh(pleats,this.material(0x344858));
   skirt.position.y=.716;body.add(skirt);
 }
 this.batchRigid(head,new Set([mouth,...eyes,...brows]));
 for(const {leg,knee} of legs){this.batchRigid(knee);this.batchRigid(leg,new Set([knee]));}
 this.batchRigid(body,new Set([head,torso,...legs.map(pair=>pair.leg),...arms.map(pair=>pair.arm)]));
 return {root,body,head,eyes,brows,pupils,legs,arms,torso,shirt,mouth,shadow,gift};}
 bouquet(p){for(let i=0;i<6;i++){let x=Math.sin(i*2.4)*.095,y=.13+(i%3)*.047,z=Math.cos(i*2.4)*.065;this.cyl(p,0x3b805e,x*.4,-.015,z*.4,.014,.28).rotation.z=x*2;this.ball(p,i%2?0xf299b7:0xf4d391,x,y,z,.064,.06,.062);for(let n=0;n<5;n++){
 const a=n*TAU/5+i;
 const petal=this.ball(p,i%2?0xf6a3af:0xffda9b,x+.039*Math.sin(a),y+.039,z+.039*Math.cos(a),.039,.022,.032);
 petal.rotation.y=a;
 }this.ball(p,0xe4a166,x,y+.06,z,.021,.014,.021)}this.obj(p,'cone',0xd6bb95,0,-.05,0,.12,.28,.12).rotation.z=Math.PI;}
 fishModel(parent,c=0x73d5dc,scale=1,kind='fish'){const g=this.group(parent);this.ball(g,c,0,0,0,.31,.135,.13);let tail=this.group(g,-.30,0,0);this.obj(tail,'cone',c,-.14,0,0,.14,.29,.055).rotation.z=-Math.PI/2;this.obj(g,'cone',c,-.025,.13,0,.10,.20,.055);for(let s of [-1,1]){this.ball(g,0xffffff,.21,.035,s*.10,.035,.032,.017);this.ball(g,0x172735,.22,.036,s*.114,.018,.02,.01);let fin=this.ball(g,c,-.06,-.05,s*.14,.11,.026,.075);fin.rotation.y=s*.5;}if(kind==='shark'){this.ball(g,0xd8e4e6,0,-.07,0,.28,.07,.105);g.scale.setScalar(scale*2);}else g.scale.setScalar(scale);return {g,tail};}
 bucketModel(parent,type){let g=this.group(parent);this.cyl(g,0x7495a2,0,.22,0,.22,.44,.22,'metal');this.cyl(g,type?0x6bd8ed:0x234a55,0,.45,0,.19,.025,.19,type?'water':'solid');this.obj(g,'torus',0xb3d0d6,0,.46,0,.21,.21,.21,'metal').rotation.x=Math.PI/2;let handle=this.obj(g,'torus',0xb3c9cd,0,.41,0,.24,.24,.24,'metal');if(!type)for(let j=0;j<3;j++){let f=this.fishModel(g,0xadd5d9,.56);f.g.position.set((j-1)*.10,.45,.02);f.g.rotation.y=j*1.2;}this.batchRigid(g);return g;}
 makeView(){let arm=this.group(this.view,.50,-.40,-.82);this.ball(arm,0x374859,0,-.02,.10,.12,.11,.33);this.ball(arm,0xe5b391,-.04,.03,-.13,.11,.082,.12);this.hand=arm;this.handFish=this.fishModel(arm,0x8dcad1,.75).g;this.handFish.position.set(-.08,.09,-.22);this.handBucket=this.bucketModel(arm,1);this.handBucket.position.set(-.10,-.12,-.22);this.handBucket.scale.setScalar(.60);this.view.visible=false;}
 clearStage(){this.room.traverse(o=>{if(o.isInstancedMesh)o.dispose();});this.room.clear();this.shopDisplays=[];this.shelfPrint=null;for(let t of this.roomTextures)t.dispose();for(let m of this.roomMaterials)m.dispose();this.roomTextures=[];this.roomMaterials=[];this.buckets=[];this.anim=[];this.fxRoot.clear();this.effects=[];this.guardAt=-100;this.speaking=null;this.react=null;this.recover=null;this.naru.root.rotation.y=Math.PI;this.nana.root.rotation.y=Math.PI;this.nana.torso.material=this.material(this.nana.shirt);this.handover=null;this.lentCoat=false;this.coat.visible=false;this.bunch.visible=false;this.naru.gift.visible=false;this.naru.root.visible=true;this.nana.root.visible=true;}
 build(i){this.clearStage();this.index=i;const p=this.room;const pal=[0x446a79,0x143b57,0x312b5a,0x4a6572,0x537c91,0x887058,0x153d50,0x8a6d55][i];const warm=i===5||i===7;const bg=[0x183747,0x08263c,0x17132c,0x253b46,0x528da7,0x4b3f39,0x0a2938,0x59483f][i];this.scene.background.setHex(bg);this.scene.fog.color.setHex(bg);this.ambient.color.setHex(warm?0xffdfc5:0xc8eaff);this.fill.color.setHex(warm?0xffca83:i===2?0xbda0ff:0x59d4ff);this.fill.intensity=i===2?40:32;this.box(p,this.floorMat(warm),0,-.11,0,16,.2,26);this.box(p,pal,0,5.1,0,16,.22,26);for(let s of [-1,1]){this.box(p,pal,s*8,2.5,0,.25,5,26);this.box(p,0x203a48,s*7.78,.18,0,.18,.35,26);}this.box(p,pal,0,2.5,-13,16,5,.25);this.box(p,pal,0,2.5,13,16,5,.25);for(let z=-10;z<=10;z+=5){this.box(p,0x354953,0,4.93,z,15,.14,.45);this.box(p,warm?0xffe1b0:0xb0ecf1,0,4.81,z,4.5,.035,.13,'glow');for(let s of [-1,1])this.box(p,0x3c5362,s*7.65,2.5,z,.24,5,.36);}
 this.label(p,STAGES[i].en,0,4.18,-12.76,6.2,.75,0,STAGES[i].name);this.label(p,'EXIT  →',-5,3.8,11.7,1.65,.45,Math.PI);this.camPos.set(0,1.66,10.95);this.look=0;
 if(i===0||i===1||warm){
   const bronze=warm?0xba9063:0x6999a3,oak=warm?0x795644:0x32586a;
   for(const side of [-1,1]){
     for(let j=0;j<8;j++){
       const rib=this.box(p,oak,side*(4.25+j*.40),4.62+j*.035,0,.085,.28,24);
       rib.rotation.z=side*.12;
     }
     this.box(p,bronze,side*7.46,1.12,0,.06,.045,24,'metal');
     this.box(p,warm?0xffdb9d:0xb0f0e5,side*4.14,4.46,0,.042,.055,24,'glow');
   }
 }
 if(i===0){for(const x of [-5.2,5.2]){this.box(p,0x133747,x,.55,-2,3.5,1.10,2.0);this.box(p,0xa9c3c6,x,1.14,-2,3.8,.13,2.1);this.box(p,0x234555,x,1.5,-2,.7,.6,.16);for(let j=0;j<14;j++)this.box(p,0x486c70,x-1.62+j*.25,.52,-.98,.08,.82,.045);
 this.box(p,0xc4aa7d,x,1.02,-.965,3.5,.028,.04,'metal');
 this.label(p,'TICKETS',x,2.65,-3,3.2,.6,0,'OCEAN AQUARIUM');}this.tank(p,0,-8,8,3.3,2.6,0,18);this.label(p,'OCEAN GATE',0,3.9,-6.55,5,.72,0,'WELCOME');this.effectSign(p,'PHOTO RETAKE!',0,2.62,-6.52,3.5,.6,'photo');this.plant(p,-4.2,4);this.plant(p,4.2,4);}
 if(i===1){this.tank(p,0,-7.8,12,4,3.7,0,36);this.label(p,'THE BLUE WORLD',0,4.55,-5.84,5.2,.5);this.effectSign(p,'!  WATER SHOW',0,2.6,-5.80,3.5,.65,'tank');for(let s of [-1,1]){this.tank(p,s*6.25,2,1.8,3.3,8,0,14);this.bench(p,s*3.8,4,s*Math.PI/2);}}
 if(i===2){for(const s of [-1,1])for(let z=-7;z<=5;z+=6){this.jellies(p,s*5.3,z);}this.tank(p,0,-9,5.8,3.6,2.4,0,0,0x4f3e9a);this.label(p,'MOON JELLY',0,4.4,-7.65,4.3,.6);}
 if(i===3){this.box(p,0x71818c,0,1.85,-3.8,5.6,3.7,.2,'metal');for(const s of [-1,1]){this.box(p,0x859ca3,s*2.75,1.8,-.9,.18,3.6,5.8,'metal');const door=this.box(p,0x5c737f,s*1.28,1.75,-3.60,2.48,3.5,.11,'metal');this.anim.push({type:'door',obj:door,side:s});this.box(p,0xc2d9dd,s*2.53,1.0,-1,.08,.08,4.8,'metal');}this.label(p,'↑  2F',0,3.95,-3.56,2,.53);this.box(p,0x202c35,2.4,1.35,-3.43,.36,.72,.08);for(let y=1.15;y<1.7;y+=.22)this.ball(p,0x9fe4d6,2.4,y,-3.37,.065,.065,.018,'glow');}
 if(i===4){this.box(p,0x214b60,0,.09,-5.4,12,.22,8);this.box(p,0x2197bb,0,.25,-5.4,11.4,.04,7.4,'water');for(let s of [-1,1])this.box(p,0xd3e7df,s*5.9,.29,-5.4,.35,.38,8);this.box(p,0xd3e7df,0,.32,-1.5,12,.45,.35);this.label(p,'DOLPHIN LIVE!',0,3.3,-11.9,6.8,.8,0,'OCEAN THEATRE');this.effectSign(p,'SHOW PAUSED',0,2.45,-11.7,4.8,.65,'show');for(let row=0;row<3;row++)for(let x=-5;x<=5;x++){if(row===0&&Math.abs(x)<2)continue;this.seat(p,x*1.12,.05+row*.19,2.8+row*2.3,0x326b86);}this.seat(p,-.63,.05,2.55,0x326b86);this.seat(p,.63,.05,2.55,0x326b86);for(let j=0;j<14;j++){let bar=this.box(p,0x98ebf2,(j%7-3)*1.5,.28,-7+Math.floor(j/7)*3,.74,.018,.038,'glow');this.anim.push({type:'ripple',obj:bar,seed:j});}let dolphin=this.group(p);this.ball(dolphin,0x7c9fac,0,0,0,.66,.22,.22);this.ball(dolphin,0xbdd5dc,.10,-.095,0,.47,.12,.17);this.ball(dolphin,0x8caebc,.62,-.04,0,.27,.105,.095);this.ball(dolphin,0x142b35,.45,.04,.16,.028,.028,.022);this.ball(dolphin,0x142b35,.45,.04,-.16,.028,.028,.022);this.obj(dolphin,'cone',0x7197ac,-.13,.24,0,.13,.32,.07).rotation.z=.22;for(let s of [-1,1])this.ball(dolphin,0x7c9fac,-.69,0,s*.18,.22,.065,.23);this.anim.push({type:'dolphin',obj:dolphin});}
 if(i===5){for(let s of [-1,1])for(let z=-6;z<=6;z+=6){this.table(p,s*4.7,z,false);}this.table(p,0,-.3,true);this.box(p,0x764d37,0,.55,-10,11,1.1,2);this.box(p,0xc69b6c,0,1.18,-10,11,.16,2.1);this.label(p,'AQUA CAFE',0,3.6,-11.8,5,.7,0,'LUNCH • DRINKS');this.plant(p,6.8,8);this.plant(p,-6.8,8);}
 if(i===6){for(let z=-9;z<=9;z+=3){let arch=this.obj(p,'torus',0x458da4,0,1.3,z,4.9,3.45,4.9,'metal');arch.scale.z=.6;for(let s of [-1,1])this.box(p,0x1d5268,s*4.9,1.6,z,.11,3.2,3.0,'glass');}this.box(p,0x54bdd3,0,4.5,0,9.8,.08,24,'glass');this.tank(p,-6.3,0,2.2,3.5,23,0,12);this.tank(p,6.3,0,2.2,3.5,23,0,12);this.effectSign(p,'!  SHARK WATCH',0,3.55,-12.4,4,.58,'shark');for(let j=0;j<3;j++){let f=this.fishModel(p,0x759eae,1.8,'shark');this.anim.push({type:'shark',obj:f.g,tail:f.tail,seed:j*2.1});}}
 if(i===7){for(let s of [-1,1])for(let z of [-6,1,8]){this.shelf(p,s*5.6,z,s); }for(let x of [-1.8,0,1.8])this.gacha(p,x,-5.2);this.label(p,'CAPSULE TOYS',0,3.15,-5.65,5,.56);this.effectSign(p,'TRY AGAIN...',0,2.54,-5.0,2.8,.47,'gacha');this.box(p,0x987251,5.3,.55,-10,3.5,1.1,2);this.box(p,0xe5c89c,5.3,1.16,-10,3.7,.15,2.1);}
 const loc=i===3?[[ -1.8,6],[1.8,6],[-2,1],[2,1]]:[[-1.8,6.5],[1.8,6.5],[-2.1,.8],[2.1,.8]];loc.forEach(([x,z],j)=>{const g=this.bucketModel(p,j%2);g.position.set(x,0,z);const ring=this.obj(p,'torus',j%2?0x74e2ff:0xffd19a,x,.04,z,.36,.36,.36,'glow');ring.rotation.x=Math.PI/2;this.buckets.push({group:g,ring,type:j%2,used:false});});
 if(i===4){
   for(const [x,z,tint] of [[-3.36,2.8,0xca876e],[4.48,2.8,0x92ae86],[-4.48,5.1,0x9695bf]]){
     const guest=this.group(p,x,z>3?.24:.05,z);
     this.ball(guest,tint,0,.89,0,.23,.34,.16);
     this.ball(guest,0xe7bc9f,0,1.36,0,.16,.19,.15);
     this.ball(guest,0x48404a,0,1.45,.03,.17,.13,.15);
     for(const side of [-1,1]){
       this.ball(guest,0x37475b,side*.11,.57,-.16,.095,.11,.23);
       this.ball(guest,0x37475b,side*.11,.32,-.31,.08,.24,.09);
     }
   }
 }
 if([0,1,2,4,6].includes(i))this.waterLight(p);
 if(i===4){
   for(let j=0;j<2;j++){
     const ring=this.obj(p,'torus',0xa2e1e6,0,.307,-5.4,1,1,1,'water');
     ring.rotation.x=-Math.PI/2;this.anim.push({type:'wake',obj:ring,seed:j});
   }
 }
 this.batchStatic();this.batchDynamic();
 const moving=new Set(this.buckets.map(bucket=>bucket.ring));
 for(const animation of this.anim){
   moving.add(animation.obj);moving.add(animation.tail);
   for(const tentacle of animation.tent??[])moving.add(tentacle);
 }
 this.room.traverse(node=>{
   if(!moving.has(node)){node.updateMatrix();node.matrixAutoUpdate=false;}
 });
 }
 // Instance opaque rigid pieces together, including pieces of different colours.
 batchRigid(parent,excluded=new Set()){
   parent.updateWorldMatrix(true,true);
   const inverse=parent.matrixWorld.clone().invert(),local=new T.Matrix4();
   const groups=new Map();
   const visit=node=>{
     if(excluded.has(node)||node.visible===false)return;
     const surface=node.material?.userData.surface;
     if(node.isMesh&&!node.isInstancedMesh&&surface&&!node.material.transparent){
       const cell=parent===this.room?`/${Math.floor(node.matrixWorld.elements[12]/5)}/${Math.floor(node.matrixWorld.elements[14]/6)}`:'';
       const key=node.geometry.uuid+'/'+surface.kind+cell;
       if(!groups.has(key))groups.set(key,[]);
       groups.get(key).push(node);
     }
     for(const child of node.children)visit(child);
   };
   visit(parent);
   for(const meshes of groups.values()){
     if(meshes.length<2)continue;
     const first=meshes[0],batch=new T.InstancedMesh(first.geometry,this.material(0xffffff,first.material.userData.surface.kind),meshes.length);
     meshes.forEach((mesh,index)=>{
       batch.setMatrixAt(index,local.multiplyMatrices(inverse,mesh.matrixWorld));
       batch.setColorAt(index,mesh.material.color);
       mesh.removeFromParent();
     });
     batch.computeBoundingSphere();parent.add(batch);
   }
 }
 batchStatic(){
   const moving=new Set(this.anim.map(animation=>animation.obj));
   for(const bucket of this.buckets){moving.add(bucket.group);moving.add(bucket.ring);}
   for(const display of this.shopDisplays){moving.add(display.toys);moving.add(display.print);}
   this.batchRigid(this.room,moving);
 }
 effectSign(p,txt,x,y,z,w,h,fx){let o=this.label(p,txt,x,y,z,w,h);o.visible=false;this.anim.push({type:'effectSign',obj:o,fx});}
 batchDynamic(){this.dynamicBatches=[];const batches=new Map();for(const a of this.anim){if(!['fish','jelly','shark'].includes(a.type))continue;a.obj.traverse(o=>{if(!o.isMesh||o.material.transparent)return;const k=o.geometry.uuid+'/'+o.material.uuid;if(!batches.has(k))batches.set(k,[]);batches.get(k).push(o);});}for(const arr of batches.values()){if(arr.length<2)continue;const batch=new T.InstancedMesh(arr[0].geometry,arr[0].material,arr.length);batch.instanceMatrix.setUsage(T.DynamicDrawUsage);batch.frustumCulled=false;for(const o of arr)o.visible=false;this.room.add(batch);this.dynamicBatches.push({batch,arr});}}
 updateBatches(){if(!this.dynamicBatches?.length)return;for(const {batch,arr} of this.dynamicBatches){let count=0;for(let i=0;i<arr.length;i++){let o=arr[i],visible=true;for(let p=o.parent;p&&p!==this.room;p=p.parent)if(!p.visible){visible=false;break;}if(visible)batch.setMatrixAt(count++,o.matrixWorld);}batch.count=count;batch.instanceMatrix.needsUpdate=true;}}
 waterLight(parent){
   if(!this.lightPrint){
     const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
     const ctx=canvas.getContext('2d'),pixels=ctx.createImageData(256,256);
     for(let y=0;y<256;y++)for(let x=0;x<256;x++){
       const u=x*TAU/256,v=y*TAU/256;
       const wave=Math.sin(8*u+2.2*Math.sin(3*v))+Math.cos(7*v+1.8*Math.sin(2*u+v));
       const edge=Math.exp(-8*Math.abs(wave));
       const fade=Math.sin(u/2)**2*Math.sin(v/2)**2;
       const at=(y*256+x)*4;
       pixels.data[at]=118;pixels.data[at+1]=233;pixels.data[at+2]=246;
       pixels.data[at+3]=Math.round(94*fade*edge);
     }
     ctx.putImageData(pixels,0,0);
     const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
     this.lightPrint=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
     this.lightPlane=new T.PlaneGeometry(13,18);
   }
   const patch=new T.Mesh(this.lightPlane,this.lightPrint);
   patch.rotation.x=-Math.PI/2;patch.position.y=.008;parent.add(patch);
   this.anim.push({type:'caustic',obj:patch});
 }
 tankBackdrop(shade){
   if(!this.reef){
     this.reef=new T.TextureLoader().load(new URL('./art/reef.webp',import.meta.url).href);
     this.reef.colorSpace=T.SRGBColorSpace;
   }
   const material=new T.MeshBasicMaterial({map:this.reef,color:shade===0x4f3e9a?0xc5abff:0xffffff});
   this.roomMaterials.push(material);return material;
 }
 tank(p,x,z,w,h,d,rot=0,count=18,shade=0x174d68){const g=this.group(p,x,0,z);g.rotation.y=rot;this.box(g,0x2b4353,0,.26,0,w+.2,.52,d+.16);this.box(g,this.tankBackdrop(shade),0,h/2+.52,-d/2+.04,w,h,.10);this.box(g,0x214659,0,h+.56,0,w+.2,.16,d+.18);for(let s of [-1,1]){this.box(g,0x8bdde4,s*w/2,h/2+.52,0,.035,h,d,'glass');this.box(g,0x62c4d2,s*(w/2+.02),h/2+.52,d/2,.065,h,.08,'glow');}this.box(g,0x8bdde4,0,h/2+.52,d/2,w,h,.035,'glass');this.box(g,0x79d5dd,0,h+.48,d/2,w,.05,.07,'glow');this.box(g,0x497d82,0,.55,0,w,.12,d);for(let j=0;j<10;j++){let xx=(j/9-.5)*w*.85,zz=(Math.sin(j*2.4)*.32)*d;let r=this.obj(g,'low',0x466e70,xx,.65,zz,.2+(j%3)*.14,.2+(j%2)*.15,.25);r.rotation.y=j;for(let k=0;k<2;k++){let stem=this.ball(g,j%2?0x428f83:0x537ca1,xx+k*.1,1.0+k*.18,zz,.075,.36+(j%3)*.08,.07);stem.rotation.z=Math.sin(j+k)*.35;}}for(let j=0;j<count;j++){let f=this.fishModel(g,[0x93d6dd,0xffb66a,0xe0d6ad,0x699dc9][j%4],.64+(j%5)*.095);this.anim.push({type:'fish',obj:f.g,tail:f.tail,seed:j*2.399,w,h,d});}}
 jellies(p,x,z){let g=this.group(p,x,0,z);this.cyl(g,0x26334c,0,.35,0,1.18,.7);this.cyl(g,0x7766c7,0,3.92,0,1.18,.16);this.cyl(g,0x6e65b7,0,2.31,0,1.12,3.1,1.12,'glass');this.obj(g,'torus',0xa79cf0,0,.72,0,1.07,1.07,1.07,'glow').rotation.x=Math.PI/2;for(let j=0;j<8;j++){let o=this.group(g);this.ball(o,[0xd4bafa,0x9fdde9,0xecacce][j%3],0,0,0,.21,.10,.21,'glow');let tent=[];for(let k=0;k<5;k++){let a=k*TAU/5;let q=this.ball(o,0xbab1e7,Math.cos(a)*.12,-.17,Math.sin(a)*.12,.021,.20,.021,'glow');tent.push(q);}this.anim.push({type:'jelly',obj:o,tent,seed:j*1.71});}}
 bench(p,x,z,a){let g=this.group(p,x,0,z);g.rotation.y=a;this.box(g,0x947b5c,0,.53,0,2.1,.14,.56);this.box(g,0x947b5c,0,.85,.25,2.1,.45,.10);for(let s of [-1,1])this.box(g,0x3d4d56,s*.77,.25,0,.13,.5,.5);}
 seat(p,x,y,z,c){let g=this.group(p,x,y,z);this.box(g,c,0,.49,0,.65,.13,.61);this.box(g,c,0,.85,.28,.66,.68,.13);this.box(g,0x354957,0,.22,0,.5,.45,.4);}
 table(p,x,z,main){let g=this.group(p,x,0,z);this.box(g,0xcaa87f,0,.91,0,2.15,.13,1.3);for(let s of [-1,1])for(let t of [-1,1])this.box(g,0x4d5354,s*.85,.44,t*.49,.10,.88,.10);for(let s of [-1,1]){this.cyl(g,0xf4eee0,s*.53,1.01,0,.25,.035);for(let k=0;k<5;k++){this.ball(g,0xeab56d,s*.53+Math.sin(k*2)*.12,1.055,Math.cos(k*2)*.10,.075,.035,.064);}this.cyl(g,0x9dc5cf,s*.72,1.12,-.43,.085,.26,.085,'glass');this.cyl(g,0xffba63,s*.72,1.06,-.43,.074,.16);this.seat(g,s*.63,0,1.58,0x856e5c);}if(main){const toy=this.fishModel(g,0x78bcd1,.9).g;toy.position.set(.53,1.08,0);toy.visible=false;this.anim.push({type:'foodToy',obj:toy});}}
 shelfMaterial(){
   if(this.shelfPrint)return this.shelfPrint;
   const canvas=document.createElement('canvas');canvas.width=512;canvas.height=384;
   const ctx=canvas.getContext('2d');
   const oval=(x,y,rx,ry,color)=>{
     ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,TAU);ctx.fill();
   };
   for(let row=0;row<4;row++)for(let col=0;col<5;col++){
     const x=53+col*97,y=352-row*90,fur=['#8cbacb','#e4b18d','#acd4bd'][col%3];
     oval(x,y+20,30,4,'rgba(10,30,38,.3)');
     if(col%2){
       oval(x,y,21,21,fur);oval(x-12,y-30,7,7,fur);oval(x+12,y-30,7,7,fur);oval(x,y-21,17,15,fur);
       oval(x,y-16,8,5,'#eedbc1');oval(x,y-18,3,2,'#3e4e54');
       for(const side of [-1,1])oval(x+side*7,y-23,2,2,'#293e49');
     }else{
       ctx.fillStyle=fur;ctx.beginPath();ctx.moveTo(x-18,y);ctx.lineTo(x-32,y-12);ctx.lineTo(x-32,y+11);ctx.fill();
       oval(x,y,23,14,fur);oval(x-2,y+6,14,4,'#dde5cf');oval(x+12,y-3,3,3,'#263b47');
     }
   }
   const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
   this.shelfPrint=new T.MeshBasicMaterial({map,alphaTest:.45});
   this.roomTextures.push(map);this.roomMaterials.push(this.shelfPrint);return this.shelfPrint;
 }
 shelf(p,x,z,s){
   const g=this.group(p,x,0,z),toys=this.group(g);
   g.rotation.y=-s*Math.PI/2;
   this.box(g,0x7e634e,0,1.5,-.25,4,3,.18);
   for(let y=.45;y<3;y+=.70){
     this.box(g,0xbb9368,0,y,0,4,.09,.68);
     for(let j=0;j<5;j++){
       const xx=-1.55+j*.76,c=[0x789fb2,0xdcae89,0x9ac8bb][j%3];
       if(j%2){
         this.ball(toys,c,xx,y+.23,.06,.22,.24,.18);
         this.ball(toys,c,xx,y+.47,.06,.16,.16,.15);
         for(const side of [-1,1])this.ball(toys,c,xx+side*.13,y+.58,.06,.075,.075,.06);
       }else{this.fishModel(toys,c,.65).g.position.set(xx,y+.22,.06);}
     }
   }
   this.batchRigid(toys);
   const print=this.box(g,this.shelfMaterial(),0,1.91,.16,4,3,.012);
   print.visible=this.quality==='low';toys.visible=!print.visible;
   this.shopDisplays.push({print,toys});
 }
 gacha(p,x,z){let g=this.group(p,x,0,z);this.box(g,0x5d9ea7,0,.48,0,.90,.95,.75);this.box(g,0xdce5df,0,1.04,0,.96,.10,.76);this.ball(g,0xa9deea,0,1.53,0,.47,.47,.38,'glass');for(let j=0;j<9;j++)this.ball(g,[0xe6a9ae,0xeac783,0x87c8b8][j%3],Math.sin(j*2.4)*.24,1.25+Math.floor(j/4)*.15,Math.cos(j*2.4)*.18,.115,.115,.115);let knob=this.cyl(g,0xdce4df,0,.76,.41,.12,.07);knob.rotation.x=Math.PI/2;this.box(g,0x253642,0,.27,.38,.42,.2,.04);this.anim.push({type:'gacha',obj:knob});}
 plant(p,x,z){this.cyl(p,0x7c8b88,x,.32,z,.3,.63);for(let j=0;j<7;j++){let a=j*2.4;let o=this.ball(p,0x5e9e82,x+Math.sin(a)*.2,.92+(j%3)*.12,z+Math.cos(a)*.2,.15,.46,.06);o.rotation.z=Math.sin(a)*.65;o.rotation.y=a;}}
 nearest(){let best=null,d=4.6;for(let b of this.buckets){if(b.used)continue;let n=Math.hypot(b.group.position.x-this.camera.position.x,b.group.position.z-this.camera.position.z);if(n<d){d=n;best=b;}}return best;}
 collect(){let b=this.nearest();if(!b)return null;b.used=true;b.group.visible=false;b.ring.visible=false;return b.type;}
 qualitySet(q){
   if(this.quality!==q){
     this.quality=q;
     for(const {toys,print} of this.shopDisplays){print.visible=q==='low';toys.visible=!print.visible;}
     this.scene.traverse(mesh=>{
       if(!mesh.isMesh)return;
       const kind=mesh.geometry.userData.kind;
       if(kind)mesh.geometry=this.geo(kind);
       const surface=mesh.material.userData.surface;
       if(surface)mesh.material=this.material(surface.c,surface.kind);
     });
   }
   this.lowScale=.8;this.frameSeconds=0;this.frameCount=0;this.resize();}
 tuneResolution(dt){
   if(this.quality!=='low'||dt<=0)return;
   this.frameSeconds+=dt;this.frameCount++;
   if(this.frameSeconds<1)return;
   const fps=this.frameCount/this.frameSeconds;
   const scale=T.MathUtils.clamp(fps<32?this.lowScale*Math.max(.65,Math.sqrt(fps/34)):this.lowScale+(fps>48?.035:0),.34,.8);
   this.frameSeconds=0;this.frameCount=0;
   if(scale!==this.lowScale){this.lowScale=scale;this.resize();}
 }
 resize(){this.camera.aspect=innerWidth/Math.max(1,innerHeight);this.camera.updateProjectionMatrix();let ratio=this.quality==='low'?(this.lowScale??.8):this.quality==='high'?1.7:1.2;ratio=Math.min(devicePixelRatio||1,ratio,Math.sqrt((this.quality==='low'?850000:2100000)/(innerWidth*innerHeight)));this.renderer.setPixelRatio(ratio);this.renderer.setSize(innerWidth,innerHeight);}
 event(k,data,t){if(k==='say')this.speaking={who:data.who,at:t};if(k==='attack'){this.react={at:t,fx:data.fx};this.selected=data.key==='water'?'water':data.key==='fish'?'fish':this.selected;this.spawn(data.fx,t);}if(k==='recover'){this.recover={at:t,pose:data.pose};if(['flower','jacket'].includes(data.pose)){if(data.pose==='jacket')this.lentCoat=true;this.handover=this.recover;this.bunch.visible=false;this.coat.visible=false;}}if(k==='block'){this.handover=null;this.bunch.visible=false;this.guardAt=t;this.recover={at:t,pose:'block'};}}
 spawn(kind,t){let count=this.quality==='low'?18:42;let target=this.nana.root.position.clone().add(V(0,1.05,0));if(kind==='fish'){let f=this.fishModel(this.fxRoot,0x91d8df,.9);let start=this.camera.position.clone().add(V(.25,-.3,-.4));this.effects.push({obj:f.g,start,end:target,at:t,life:.65,kind:'throw'});return;}if(['water','rain','tank','smell','photo','shark','show','gacha','food','belly','shout','dark'].includes(kind)){let c=['water','rain','tank'].includes(kind)?0x9deaff:kind==='smell'?0x9eae55:kind==='gacha'?0xe9be77:0xffe1b5;for(let i=0;i<count;i++){let start=kind==='rain'?target.clone().add(V((Math.random()-.5)*5,2.8, (Math.random()-.5)*4)):kind==='water'?this.camera.position.clone().add(V(.3,-.35,-.5)):target.clone();let o=this.ball(this.fxRoot,c,0,0,0,.045,.045,.045,'glow');let end=target.clone().add(V((Math.random()-.5)*2,(Math.random()-.5)*1.7,(Math.random()-.5)*1.4));if(kind==='rain')end=start.clone().add(V(0,-3.8,0));if(kind==='smell')end=target.clone().add(V((Math.random()-.5)*2,1.1,Math.random()*2));this.effects.push({obj:o,start,end,at:t+Math.random()*.22,life:kind==='smell'?1.5:.55+Math.random()*.6,kind});}}}
 pose(p,weight,distance,t,phase,seat,react,rec,watch,warning,stress){
   locomotion(p,distance,weight,t,phase,seat);
   const blink=Math.max(0,1-Math.abs((t+phase)%3.7-.12)/.105);
   for(const eye of p.eyes)eye.scale.y=1-.94*blink;
   p.mouth.scale.y=stress>70?.005:.009;
   p.gift.visible=false;
   if(react){const age=t-react.at-(react.fx==='fish'?.59:react.fx==='water'?.25:0);if(age>=0)recoil(p,react.fx,age);}
 if(rec&&!['block','flower','jacket'].includes(rec.pose)){
   const age=t-rec.at,reach=smooth(age/.38)*smooth((2.5-age)/.48);
   p.arms[1].arm.rotation.x=mix(p.arms[1].arm.rotation.x,-1.1,reach);
   p.arms[1].elbow.rotation.x=mix(p.arms[1].elbow.rotation.x,-.55,reach);
   p.head.rotation.z+=.08*reach;
   if(rec.pose==='gift')p.gift.visible=true;

 }
 }
 update(g,dt,look=0,preview=false){this.tuneResolution(dt);let t=g?.t??performance.now()/1000,st=g?.stageTime??3;let i=this.index;let p= smooth(st/((i===3)?5:7));let z=mix(7.5,i===4?2.5:i===5?1.28:i===3?-0.25:-2.9,p);let seat=(i===4||i===5)?smooth((st-6.6)/.8):0,walking=p<.995;let ang= i===4||i===5||i===3?Math.PI:Math.PI+(walking?0:Math.sin(st*.45)*.25);let react=this.react&&t-this.react.at<1.65?this.react:null;let rec=this.recover&&t-this.recover.at<2.5?this.recover:null;let watching=g?.watch||false,warning=g?.warning||false;this.naru.root.position.set(-.63,.10*seat,z);this.nana.root.position.set(.63,.10*seat,z);const turn=(p,target)=>{const a=p.root.rotation.y;const delta=Math.atan2(Math.sin(target-a),Math.cos(target-a));p.root.rotation.y=a+delta*(1-Math.exp(-dt*10));};const cue=duetCue(t,this.react,this.guardAt,rec,this.speaking);
 const pass=handoverCue(t,this.handover);
 const focus=pass?.focus??0;
 const exchange=Math.max(cue.regroup,.52*cue.talk);
 const naruYaw=mix(ang,1.46,Math.max(exchange,cue.concern));
 const nanaYaw=mix(ang,4.82,exchange);
 turn(this.naru,watching?0:mix(naruYaw,1.24,focus)*(1-cue.protect));
 turn(this.nana,mix(mix(nanaYaw,5.12,focus),5.32,Math.max(cue.shock,cue.protect)));
 const distance=7.5-z;const weight=Math.min(1,st*3)*smooth((1-p)/.12);this.pose(this.naru,weight,distance,t,0,seat,null,rec,watching,warning,0);this.pose(this.nana,weight,distance,t,1.3,seat,react,null,false,false,g?.stress??0);if(this.speaking&&t-this.speaking.at<2){
   const speaker=this.speaking.who==='なる'?this.naru:this.nana;
   speaker.mouth.scale.y+=.009*Math.abs(Math.sin((t-this.speaking.at)*18));
 }
 if(watching){
   const yaw=this.naru.root.rotation.y;
   this.naru.head.rotation.y=T.MathUtils.clamp(Math.atan2(Math.sin(-yaw),Math.cos(yaw)),-.9,.9);
 }
 if(warning)this.naru.head.rotation.y=.84*smooth((t-g.watchAt+.8)/.8);
if(!walking&&!rec&&!watching&&!warning&&!react){
   const gesture=(Math.sin(st*1.8)+1)/2;
   if(i===0){this.nana.arms[1].arm.rotation.z=-2.55;this.naru.arms[0].arm.rotation.x=-1.45;}
   if(i===1||i===2||i===6){this.naru.arms[1].arm.rotation.x=-.75-.28*gesture;this.nana.head.rotation.x=i===6?-.38:-.09;}
   if(i===5){this.nana.arms[0].arm.rotation.x=-.55;this.nana.arms[0].elbow.rotation.x=-.6-1.35*gesture;}
   if(i===7){this.nana.arms[1].arm.rotation.x=-1.05;this.nana.arms[1].elbow.rotation.z=.28*Math.sin(st*3);}
 }
 if(rec?.pose==='hand'){this.naru.arms[0].arm.rotation.z=-.72;this.nana.arms[1].arm.rotation.z=.72;}
 if(react&&['water','rain','tank'].includes(react.fx))this.nana.torso.material=this.material(0x93546e);
 if(rec?.pose==='gift'){this.nana.gift.visible=t-rec.at>1;this.naru.gift.visible=!this.nana.gift.visible;}else this.nana.gift.visible=false;
 actTogether(this.naru,this.nana,cue,seat,t);
 if(pass)animateHandover(this,pass,seat);
 if(pass?.kind!=='jacket')wearCoat(this,this.lentCoat?this.nana:this.naru);
 faces(this.naru,.28*cue.concern,cue.protect, cue.regroup,watching?0:-exchange,t);
 faces(this.nana,Math.max(cue.shock,pass?.surprise??0),.40*cue.protect,Math.max(cue.regroup*(1-focus),pass?.smile??0),Math.max(focus,exchange),t+.8);
 if(this.speaking&&cue.talk&&!watching&&!warning&&!react&&!rec){
   const listener=this.speaking.who==='なる'?this.nana:this.naru;
   listener.head.rotation.x+=cue.talk*.09*Math.sin((t-this.speaking.at)*4.5);
 }
 let goal=V(0,seat?1.84:1.67,z+(i===4?3.75:3.45));goal.z-=1.18*focus;goal.y-=.12*focus;goal.x=Math.sin(look)*.70;goal.y+=walking?Math.sin(t*8)*.014:0;this.camPos.lerp(goal,1-Math.exp(-dt*8));this.camera.position.copy(this.camPos);this.camera.lookAt(Math.sin(look)*4,(seat?1.30:1.48)-.15*focus,z-1+focus);if(preview){
   this.camera.position.set(1.6+Math.sin(t*.18)*.24,1.86,-5.95);
   this.camera.lookAt(-.32,1.61,-8.4);
 }
 this.view.visible=!preview;this.handFish.visible=this.selected==='fish'&&!!g?.stock[0];this.handBucket.visible=this.selected==='water'&&!!g?.stock[1];this.hand.visible=this.handFish.visible||this.handBucket.visible;let swing=react&&['fish','water'].includes(react.fx)?Math.sin(Math.min(1,(t-react.at)/.5)*Math.PI):0;this.hand.rotation.x=-swing*1.1;this.hand.position.y=-.40+swing*.28;for(let a of this.anim){let k=a.seed||0,ph=t*.5+k;if(a.type==='fish'){a.obj.visible=this.quality!=='low'||Math.round(k/2.399)%2===0;let xx=Math.sin(ph)*Math.max(.18,a.w/2-.42),yy=.95+(Math.sin(k*3)*.5+.5)*Math.max(.2,a.h-1.0),zz=Math.cos(ph)*Math.max(.1,a.d*.29);a.obj.position.set(xx,yy+Math.sin(t*1.2+k)*.12,zz);a.obj.rotation.y=Math.atan2(Math.sin(ph)*a.d*.29,Math.cos(ph)*a.w*.5);a.tail.rotation.y=Math.sin(t*9+k)*.33;}else if(a.type==='jelly'){a.obj.position.set(Math.sin(ph)*.63,1.13+(Math.sin(k)*.5+.5)*2.2+Math.sin(t*.7+k)*.18,Math.cos(ph)*.62);a.obj.scale.y=1+Math.sin(t*2+k)*.1;a.tent.forEach((q,j)=>q.rotation.z=Math.sin(t*2+j+k)*.18);}else if(a.type==='caustic'){
   a.obj.position.x=Math.sin(t*.32)*.52;a.obj.position.z=Math.cos(t*.24)*.85;
   a.obj.scale.x=1+.065*Math.sin(t*.43);
 }else if(a.type==='dolphin'){
   const orbit=t*.82,jump=t*2.2;
   a.obj.visible=g?.stageEffects?.show===undefined;
   a.obj.position.set(3.5*Math.sin(orbit),.08+2.15*Math.sin(jump),-5.4+1.1*Math.cos(orbit));
   a.obj.rotation.order='YXZ';
   a.obj.rotation.y=Math.atan2(1.1*Math.sin(orbit),3.5*Math.cos(orbit));
   a.obj.rotation.z=.84*Math.cos(jump);
 }else if(a.type==='wake'){
   const age=(t+Math.PI/2.2)%(TAU/2.2)-k*.12;
   a.obj.visible=g?.stageEffects?.show===undefined&&age>=0&&age<.88;
   if(a.obj.visible){
     const orbit=(t-age-k*.12)*.82,r=.13+age*1.45;
     a.obj.position.set(3.5*Math.sin(orbit),.308,-5.4+1.1*Math.cos(orbit));
     a.obj.scale.set(r,r*.74,.14*(1-age/.9));
   }
 }else if(a.type==='shark'){a.obj.position.set(Math.sin(t*.35+k)*3.0,3.75+Math.sin(t*.7+k)*.12,Math.cos(t*.35+k)*9);a.obj.rotation.y=Math.atan2(Math.sin(t*.35+k)*9,Math.cos(t*.35+k)*3);a.tail.rotation.y=Math.sin(t*4+k)*.25;}else if(a.type==='door'){a.obj.position.x=a.side*(1.28+smooth((st-13)/2)*2.25); }else if(a.type==='effectSign'){a.obj.visible=g?.stageEffects?.[a.fx]!==undefined;}else if(a.type==='foodToy'){a.obj.visible=g?.stageEffects?.food!==undefined;}else if(a.type==='ripple'){a.obj.scale.x=.65+Math.sin(t*2+k)*.25;}else if(a.type==='gacha'&&g?.stageEffects?.gacha!==undefined){a.obj.rotation.y=t*5;}}
 this.buckets.forEach(b=>{if(!b.used)b.ring.scale.setScalar(.36*(1+Math.sin(t*3)*.08));});let dark=g?.stageEffects?.dark;let black=dark!==undefined&&st-dark<2.7;this.ambient.intensity=black?.12:1.6;this.key.intensity=black?.06:2.15;this.fill.intensity=black?0:(i===2?40:32);for(let j=this.effects.length-1;j>=0;j--){let f=this.effects[j],a=(t-f.at)/f.life;if(a<0){f.obj.visible=false;continue;}f.obj.visible=true;if(a>=1){this.fxRoot.remove(f.obj);this.effects.splice(j,1);continue;}if(f.kind==='throw')f.end.set(this.nana.root.position.x,this.nana.root.position.y+1.05,this.nana.root.position.z);f.obj.position.copy(f.start).lerp(f.end,a);if(f.kind==='throw'){f.obj.position.y+=Math.sin(a*Math.PI)*.55;f.obj.rotation.z=a*TAU;}else if(f.kind!=='rain')f.obj.position.y+=Math.sin(a*Math.PI)*.45;}
 this.scene.updateMatrixWorld();this.updateBatches();this.renderer.render(this.scene,this.camera);}
}
