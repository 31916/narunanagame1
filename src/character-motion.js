// Tie the gait to distance travelled so the stride follows each area's approach.
export function locomotion(person, distance, weight, time, offset, seat) {
  const cycle = distance * Math.PI / .57 + offset;
  const sway = Math.sin(cycle) * weight;
  const rise = (1 - Math.cos(cycle * 2)) * .017 * weight;
  person.body.position.set(.028 * sway, rise - .24 * seat + .006 * Math.sin(time * 2 + offset), 0);
  person.body.rotation.set(.045 * weight, -.08 * sway, -.045 * sway);
  person.head.rotation.set(-.025 * weight, .055 * sway, .028 * sway);
  for (let side = 0; side < 2; side++) {
    const stride = Math.sin(cycle + side * Math.PI);
    const swing = Math.max(0, Math.cos(cycle + side * Math.PI));
    const { leg, knee } = person.legs[side];
    const { arm, elbow } = person.arms[side];
    leg.rotation.z = 0;
    elbow.rotation.z = 0;
    leg.rotation.x = -.51 * stride * weight - 1.42 * seat;
    knee.rotation.x = (.09 + .66 * swing * swing) * weight + 1.42 * seat;
    arm.rotation.set(.37 * stride * weight - .45 * seat, 0, side ? .075 : -.075);
    elbow.rotation.x = -.15 - .24 * swing * weight - .5 * seat;
  }
}

export function recoil(person, effect, age) {
  const lift = Math.min(1, age / .12) * Math.exp(-2.8 * age);
  const settle = Math.sin(age * 13) * Math.exp(-3.2 * age);
  person.body.position.z -= .12 * lift;
  person.body.rotation.x += (effect === 'belly' ? .65 : -.27) * lift;
  person.body.rotation.z += .16 * settle;
  person.head.rotation.x -= .25 * lift;
  for (const [side, { arm, elbow }] of person.arms.entries()) {
    arm.rotation.x -= (effect === 'smell' && !side ? 1.8 : 1.28) * lift;
    elbow.rotation.x -= 1.55 * lift;
    arm.rotation.z += (side ? 1 : -1) * .28 * lift;
  }
  person.mouth.scale.y += .023 * lift;
}
