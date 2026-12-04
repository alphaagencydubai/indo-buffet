// Conservative INDO demo service area, not an administrative boundary.
export const cafe = [38.052613, 46.361422];
export const zone = [
  [38.052, 46.359],
  [38.052, 46.364],
  [38.0582, 46.3698],
  [38.062, 46.3678],
  [38.0668, 46.3665],
  [38.067, 46.358],
  [38.064, 46.351],
  [38.059, 46.352],
  [38.055, 46.355],
];
export function inside(pin) {
  if (!pin || !Number.isFinite(pin[0]) || !Number.isFinite(pin[1]))
    return false;
  let [y, x] = pin,
    yes = false;
  for (let i = 0, j = zone.length - 1; i < zone.length; j = i++) {
    let [a, b] = zone[i],
      [c, d] = zone[j];
    if (a > y !== c > y && x < ((d - b) * (y - a)) / (c - a) + b) yes = !yes;
  }
  return yes;
}
