const STRAIGHT_LENGTH = 108;
const TURN_RADIUS = 37;
const TURN_ANGLE = 1.12;
const TURN_LENGTH = TURN_RADIUS * TURN_ANGLE;

export const TRACK_LENGTH = STRAIGHT_LENGTH + TURN_LENGTH + 24;
export const TRACK_HALF_WIDTH = 5.6;
export const RACING_LINE_OFFSET = -0.705;

export const circuitStops = {
  cmr: { label: "Carnegie Mellon Racing", shortName: "CMR garage", interior: "Inside the garage", bay: 42, stop: 24 },
  vex: { label: "Team 955R", shortName: "Team 955R", interior: "Competition field", bay: 89, stop: 80 },
  chess: { label: "Chess", shortName: "the analysis room", interior: "Analysis room", bay: 178, stop: 149 },
};

export type CircuitStopId = keyof typeof circuitStops;
export const circuitStopIds = Object.keys(circuitStops) as CircuitStopId[];

export const projectStations = [
  { id: "trajectory-optimization", sign: ["Trajectory", "Optimization"] },
  { id: "localization", sign: ["EKF", "Localization"] },
  { id: "slam", sign: ["SLAM"] },
  { id: "technical-leadership", sign: ["Technical", "Leadership"] },
] as const;

export type CircuitExhibitId = (typeof projectStations)[number]["id"] | "chess-board";

export const leadershipColumns = [
  { id: "plan", label: "Plan", card: ["Owners", "and scope"], accent: "#edc889" },
  { id: "progress", label: "In Progress", card: ["Check in", "with team"], accent: "#aac8d1" },
  { id: "review", label: "Review", card: ["Design", "and code"], accent: "#d5a5a0" },
] as const;

export function isNearStop(distance: number, id: CircuitStopId) {
  const { stop, bay } = circuitStops[id];
  return distance >= stop - 10 && distance <= bay + 9 && distance < TRACK_LENGTH - 0.5;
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
