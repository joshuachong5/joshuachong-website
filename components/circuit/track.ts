const STRAIGHT_LENGTH = 108;
const TURN_RADIUS = 37;
const TURN_ANGLE = 1.12;
const TURN_LENGTH = TURN_RADIUS * TURN_ANGLE;

export const TRACK_LENGTH = STRAIGHT_LENGTH + TURN_LENGTH + 24;
export const TRACK_HALF_WIDTH = 5.6;
export const RACING_LINE_OFFSET = -0.705;

export const cmrGarage = { label: "Carnegie Mellon Racing", bay: 42, stop: 24 };

export const projectStations = [
  { id: "trajectory-optimization", sign: ["Trajectory", "Optimization"] },
  { id: "localization", sign: ["EKF", "Localization"] },
  { id: "slam", sign: ["SLAM"] },
  { id: "technical-leadership", sign: ["Technical", "Leadership"] },
] as const;

export const leadershipColumns = [
  { id: "plan", label: "Plan", card: ["Owners", "and scope"], accent: "#edc889" },
  { id: "progress", label: "In Progress", card: ["Check in", "with team"], accent: "#aac8d1" },
  { id: "review", label: "Review", card: ["Design", "and code"], accent: "#d5a5a0" },
] as const;

export function isNearGarage(distance: number) {
  return distance >= cmrGarage.stop - 10 && distance <= cmrGarage.bay + 9;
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
