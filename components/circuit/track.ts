const STRAIGHT_LENGTH = 108;
const TURN_RADIUS = 37;
const TURN_ANGLE = 1.12;
const TURN_LENGTH = TURN_RADIUS * TURN_ANGLE;

export const TRACK_LENGTH = STRAIGHT_LENGTH + TURN_LENGTH + 24;
export const TRACK_HALF_WIDTH = 5.6;
export const RACING_LINE_OFFSET = -0.705;

export const garages = [
  { id: "trajectory-optimization", label: "Trajectory Optimization", sign: ["Trajectory", "Optimization"], bay: 29, stop: 19 },
  { id: "localization", label: "Localization", sign: ["Localization"], bay: 49, stop: 39 },
  { id: "slam", label: "SLAM", sign: ["SLAM"], bay: 69, stop: 59 },
  { id: "technical-leadership", label: "Technical Leadership", sign: ["Technical", "Leadership"], bay: 89, stop: 79 },
] as const;

export function garageNumber(index: number) {
  return String(index + 1).padStart(2, "0");
}

export function trackHeading(distance: number) {
  return Math.max(0, Math.min(distance - STRAIGHT_LENGTH, TURN_LENGTH)) / TURN_RADIUS;
}

export function trackPoint(distance: number, offset = 0) {
  const angle = trackHeading(distance);
  const exit = Math.max(0, distance - STRAIGHT_LENGTH - TURN_LENGTH);

  return {
    x: TURN_RADIUS * (1 - Math.cos(angle)) + exit * Math.sin(angle) + offset * Math.cos(angle),
    y: Math.min(distance, STRAIGHT_LENGTH) + TURN_RADIUS * Math.sin(angle) + exit * Math.cos(angle) - offset * Math.sin(angle),
  };
}

export function currentGarage(distance: number) {
  const first = garages[0];
  const last = garages[garages.length - 1];

  if (distance < first.stop - 10 || distance > last.bay + 9) return -1;

  return garages.reduce((nearest, garage, index) => (
    Math.abs(distance - garage.stop) < Math.abs(distance - garages[nearest].stop) ? index : nearest
  ), 0);
}
