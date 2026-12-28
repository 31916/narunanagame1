import * as T from '../vendor/three/three.module.js';

const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const down=v(0,-1,0);
const ease=(t,a,b)=>T.MathUtils.smoothstep(t,a,b);

function palm(person,index){
  return person.arms[index].hand.localToWorld(v(0,-.042,.008));
}

// Solve the upper arm and forearm about a low, outward elbow. Work in body
// space so seated, walking and turning poses all reach the same world point.
function reach(person,index,target,weight){
  if(!weight)return;
  const {arm,elbow,hand}=person.arms[index];
  const start=arm.position,goal=person.body.worldToLocal(target.clone()).sub(start);
  const upper=-elbow.position.y,lower=-hand.position.y+.042;
  const distance=T.MathUtils.clamp(goal.length(),.06,upper+lower-.002);
  goal.normalize();
  const along=(upper*upper-lower*lower+distance*distance)/(2*distance);
  const side=v(index?.5:-.5,-1,-.26);
  side.addScaledVector(goal,-side.dot(goal)).normalize();
  const joint=side.multiplyScalar(Math.sqrt(Math.max(0,upper*upper-along*along))).addScaledVector(goal,along);
  const shoulder=new T.Quaternion().setFromUnitVectors(down,joint.clone().normalize());
  const forearm=new T.Quaternion().setFromUnitVectors(down,goal.multiplyScalar(distance).sub(joint).normalize());
  arm.quaternion.slerp(shoulder,weight);
  elbow.quaternion.slerp(shoulder.clone().invert().multiply(forearm),weight);
}

export function jacket(world,parent){
  const group=world.group(parent);
  // Open front and short hanging sleeves keep the outline readable when folded.
  const shell=new T.LatheGeometry([[-.50,.25],[-.47,.26],[-.16,.24],[-.04,.255],[.02,.12]]
    .map(([y,r])=>new T.Vector2(r,y)),24,.38,Math.PI*2-.76);
  const cloth=new T.MeshLambertMaterial({color:0x718ba2,side:T.DoubleSide});
  const coat=new T.Mesh(shell,cloth);coat.scale.z=.83;group.add(coat);
  for(const s of [-1,1]){
    world.ball(group,0x526a82,s*.235,-.23,-.012,.074,.24,.081).rotation.z=s*.14;
    world.box(group,0xb8cccf,s*.081,-.116,.145,.033,.25,.024).rotation.z=-s*.17;
  }
  return group;
}

export function handoverCue(time,event){
  if(!event)return null;
  const age=time-event.at;
  const focus=ease(age,0,.42)*(1-ease(age,2.60,3.35));
  return {age,kind:event.pose,focus,
    surprise:ease(age,.18,.50)*(1-ease(age,.75,1.47)),
    smile:ease(age,1.16,1.97)*(1-ease(age,2.85,3.48))};
}

export function animateHandover(world,cue,seat){
  const {naru,nana}=world;
  const {age,focus,kind}=cue;
  const flowers=kind==='flower',prop=flowers?world.bunch:world.coat;
  prop.visible=true;
  const lean=focus*(1-.65*seat);
  naru.root.position.x+=.22*lean;nana.root.position.x-=.23*lean;
  naru.body.rotation.z-=.08*focus;nana.body.rotation.z+=.10*focus;
  const seatY=nana.body.position.y+nana.root.position.y;
  const z=nana.root.position.z;
  const meet=v(0,1.16+seatY,z+.23);
  const draw=ease(age,1.36,2.08);
  const chest=nana.body.localToWorld(v(.03,1.21,.255));
  const wear=flowers?0:ease(age,2.05,2.79);
  const grasp=meet.clone().add(v(.034,0,0)).lerp(chest,draw);
  grasp.lerp(nana.body.localToWorld(v(.16,1.39,.12)),wear);
  reach(naru,0,meet.clone().add(v(-.034,0,0)),ease(age,0,.81)*(1-ease(age,1.38,1.94)));
  reach(nana,1,grasp,ease(age,.42,1.07)*(1-ease(age,2.63,3.32)));
  const support=grasp.clone().add(v(.14,flowers?-.06:-.09,.025));
  support.lerp(nana.body.localToWorld(v(-.16,1.39,.12)),wear);
  reach(nana,0,support,ease(age,1.14,1.85)*(1-ease(age,2.50,3.12)));
  const release=ease(age,1.13,1.35);
  // Transfer while both palms are in contact. Keep one prop throughout.
  prop.position.copy(palm(naru,0)).lerp(palm(nana,1),release);
  prop.rotation.set(.05,0,flowers?.22-.48*draw:.15*(1-draw));
  if(!flowers){

    const unfold=ease(age,0,.52);
    prop.position.lerp(naru.body.localToWorld(v(0,1.43,0)),1-unfold);
    prop.position.lerp(nana.body.localToWorld(v(0,1.43,0)),wear);
    prop.quaternion.slerp(nana.body.getWorldQuaternion(new T.Quaternion()),wear);
    prop.quaternion.slerp(naru.body.getWorldQuaternion(new T.Quaternion()),1-unfold);
    const spread=Math.max(wear,1-unfold);
    prop.scale.set(.64+.49*spread,.72+.35*spread,.71+.51*spread);
  }
  nana.head.rotation.y+=.46*cue.smile;
  nana.head.rotation.z-=.07*cue.smile;
  nana.head.rotation.x+=.20*ease(age,.34,.81)*(1-ease(age,1.39,1.92))
    +.095*Math.sin((age-1.97)*6)*cue.smile;
}


export function wearCoat(world,person){
  world.coat.position.copy(person.body.localToWorld(v(0,1.43,0)));
  world.coat.quaternion.copy(person.body.getWorldQuaternion(new T.Quaternion()));
  world.coat.scale.set(1.13,1.07,1.22);
  world.coat.visible=true;
}
