// Envelopes use simulation time, so faces and body language freeze with the game.
const ramp = (age, start, duration) => {
  const x = Math.max(0, Math.min(1, (age - start) / duration));
  return x*x*(3-2*x);
};
const beat = (age, start, rise, release, fall) =>
  ramp(age,start,rise) * (1-ramp(age,release,fall));
const blend = (from,to,weight) => from+(to-from)*weight;
const wet = new Set(['water','tank','rain']);

export function duetCue(time, reaction, guardAt, recovery, speech) {
  const fx = reaction?.fx;
  const impact = time-(reaction?.at ?? -100)-(fx==='fish'?.59:fx==='water'?.25:0);
  const block = time-guardAt;
  const protect = beat(block,0,.32,1.05,.72);
  const shock = beat(impact,0,.10,.35,.65);
  const concern = beat(impact,.09,.24,.95,.55);
  const regroup = Math.max(beat(block,1.05,.48,1.90,.65),
    recovery && recovery.pose!=='block' ? beat(time-recovery.at,0,.48,1.8,.65) : 0);
  const talk = speech ? beat(time-speech.at,0,.28,1.6,.42) : 0;
  return {fx,impact,block,protect,shock,concern,regroup,talk};
}

export function faces(person, alarm, concentration, relief, gaze, time) {
  const {brows,pupils,eyes,mouth} = person;
  for(let i=0;i<2;i++){
    const side=i?1:-1;
    brows[i].position.y=.063+.028*alarm-.009*concentration+.005*relief;
    brows[i].rotation.z=side*(.08-.32*alarm+.30*concentration-.15*relief);
    pupils[i].position.x=.009*gaze;
    pupils[i].position.y=.003*alarm+.0015*Math.sin(time*2.3+i*.04);
    eyes[i].scale.y*=1+.33*alarm-.23*concentration-.19*relief;
  }
  mouth.scale.x=.042-.018*alarm+.006*relief;
  mouth.scale.y+=.022*alarm;
  mouth.position.y=-.075-.012*alarm;
  mouth.morphTargetInfluences[0]=.25+.72*relief-.9*alarm-.48*concentration;
}

export function actTogether(naru,nana,c,seat,time) {
  const {protect,shock,concern,regroup,fx}=c;
  // Step across the incoming line. Seated guests lean across the bench instead.
  const step=protect*(1-seat);
  naru.root.position.x+=.96*step+.24*protect*seat+.22*concern*(1-seat);
  naru.root.position.z+=.48*step+.09*concern;
  naru.body.position.y+=.045*Math.sin(step*Math.PI);
  naru.legs[1].leg.rotation.z+=.26*Math.sin(step*Math.PI);
  nana.root.position.z-=.20*step;
  nana.body.position.y-=.13*protect+.06*shock;
  nana.body.rotation.x+=.24*protect;
  naru.body.rotation.z-=.13*protect;
  const stop=naru.arms[0], barrier=naru.arms[1];
  barrier.arm.rotation.x=blend(barrier.arm.rotation.x,-.88,concern);
  barrier.elbow.rotation.x=blend(barrier.elbow.rotation.x,-.64,concern);
  stop.arm.rotation.x=blend(stop.arm.rotation.x,-1.55,protect);
  stop.elbow.rotation.x=blend(stop.elbow.rotation.x,-.16,protect);
  stop.hand.rotation.x=-1.15*protect;
  barrier.arm.rotation.z=blend(barrier.arm.rotation.z,1.44,protect);
  barrier.elbow.rotation.x=blend(barrier.elbow.rotation.x,-.35,protect);
  const brace=nana.arms[0], other=nana.arms[1];
  const cover=Math.max(.62*protect,shock);
  const belly=fx==='belly',nose=fx==='smell';
  brace.arm.rotation.x=blend(brace.arm.rotation.x,belly?-.28:-1.18,cover);
  brace.elbow.rotation.x=blend(brace.elbow.rotation.x,belly?-1.03:-1.72,cover);
  brace.arm.rotation.z=blend(brace.arm.rotation.z,nose?.25:-.28,cover);
  other.arm.rotation.x=blend(other.arm.rotation.x,wet.has(fx)?-1.82:belly?-.36:-.67,cover);
  other.elbow.rotation.x=blend(other.elbow.rotation.x,-1.20,cover);
  nana.body.rotation.x+=belly?.44*shock:0;
  nana.head.rotation.x+=.17*cover+.12*regroup*Math.sin(Math.max(0,time)*5);
  naru.head.rotation.z-=.11*concern+.10*regroup;
  nana.head.rotation.z+=.12*shock-.07*regroup;
}
