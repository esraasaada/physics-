export const pressure = (density, gravity, depth) => density * gravity * depth;

export function hydraulic(force, areaIn, areaOut, travel = .1) {
  const p = force / (areaIn / 10000);
  return {p, forceOut: p * areaOut / 10000, travelOut: travel * areaIn / areaOut};
}

export function buoyancy(mass, volume, density, gravity, suspended = false) {
  const capacity = density * volume;
  const neutral = Math.abs(mass - capacity) < 1e-8;
  const state = neutral ? 'اتزان' : mass < capacity ? 'يطفو' : 'يغوص';
  const fraction = suspended ? 1 : Math.min(1, mass / capacity);
  const displaced = volume * fraction;
  const weight = mass * gravity;
  const lift = density * gravity * displaced;
  return {state, fraction, displaced, weight, lift, apparent: weight - lift};
}

export function boat(length, width, depth, factor, hull, blocks, bias) {
  const area = length * width * factor;
  const mass = hull + blocks * .25;
  const draft = mass / (1000 * area);
  const edgeDraft = draft * (1 + Math.abs(bias) * .65 * (blocks * .25 / mass));
  return {draft, mass, sunk: edgeDraft >= depth, freeboard: depth - edgeDraft};
}
