import type { ResearchPublication } from "./research-publications";

const TURN_ONE_ANGLE = 1.12;
const TURN_TWO_ANGLE = 0.26 - TURN_ONE_ANGLE;
export const PIT_STRAIGHT_END = 136;

const route = [
  { label: "Pit straight", length: PIT_STRAIGHT_END, turn: 0 },
  { label: "Turn 1", length: 37 * TURN_ONE_ANGLE, turn: TURN_ONE_ANGLE },
  { label: "Turn 1 exit", length: 46, turn: 0 },
  { label: "Turn 2", length: 39 * Math.abs(TURN_TWO_ANGLE), turn: TURN_TWO_ANGLE },
  { label: "Back straight", length: 133, turn: 0 },
];

type TrackSegment = {
  label: string;
  start: number;
  end: number;
  x: number;
  y: number;
  heading: number;
  curvature: number;
};

function sampleSegment(segment: TrackSegment, length: number) {
  const { x, y, heading, curvature } = segment;
  const angle = heading + length * curvature;
  return {
    x: x + (curvature ? (Math.cos(heading) - Math.cos(angle)) / curvature : length * Math.sin(heading)),
    y: y + (curvature ? (Math.sin(angle) - Math.sin(heading)) / curvature : length * Math.cos(heading)),
    heading: angle,
  };
}

const segments: TrackSegment[] = [];
let distance = 0;
let cursor = { x: 0, y: 0, heading: 0 };
for (const { label, length, turn } of route) {
  const segment = { label, start: distance, end: distance + length, ...cursor, curvature: turn / length };
  segments.push(segment);
  distance = segment.end;
  cursor = sampleSegment(segment, length);
}

const lastSegment = segments[segments.length - 1];
export const TRACK_LENGTH = lastSegment.end;
export const TRACK_RUNOFF_END = TRACK_LENGTH + 28;
export const TURN_TWO_START = segments[segments.length - 2].start;
export const BACK_STRAIGHT_START = lastSegment.start;
export const TRACK_HALF_WIDTH = 5.6;
export const TRACK_APRON_LEFT = -7.4;
export const RACING_LINE_OFFSET = -0.705;

const researchBay = TURN_TWO_START + 23;
const mathBay = researchBay + 74;
const hobbiesBay = mathBay + 48;

export const circuitStops = {
  cmr: { label: "Carnegie Mellon Racing", shortName: "CMR garage", interior: "Inside the garage", bay: 70, stop: 52, approachStart: 7 },
  vex: { label: "Team 955R", shortName: "Team 955R", interior: "Competition field", bay: 122, stop: 113, approachStart: 58 },
  chess: { label: "Chess", shortName: "the chess plaza", interior: "Chess plaza", bay: 193, stop: 162, approachStart: 114 },
  research: { label: "Research", shortName: "the research stop", interior: "Select a poster", bay: researchBay, stop: researchBay - 11, approachStart: 179 },
  math: { label: "Competitive Math", shortName: "the math stop", interior: "Puzzle sculpture", bay: mathBay, stop: mathBay - 21, approachStart: researchBay - 7 },
  hobbies: { label: "Off the Track", shortName: "the hobbies stop", interior: "Under construction", bay: hobbiesBay, stop: hobbiesBay - 11, approachStart: mathBay - 18 },
};

export type CircuitStopId = keyof typeof circuitStops;
export const circuitStopIds = Object.keys(circuitStops) as CircuitStopId[];

export const projectStations = [
  { id: "trajectory-optimization", sign: ["Trajectory", "Optimization"] },
  { id: "localization", sign: ["EKF", "Localization"] },
  { id: "slam", sign: ["SLAM"] },
  { id: "technical-leadership", sign: ["Technical", "Leadership"] },
] as const;

export type CircuitExhibitId = (typeof projectStations)[number]["id"] | "chess-board" | "math-sculpture" | ResearchPublication["id"];

export const leadershipColumns = [
  { id: "plan", label: "Plan", card: ["Owners", "and scope"], accent: "#edc889" },
  { id: "progress", label: "In Progress", card: ["Check in", "with team"], accent: "#aac8d1" },
  { id: "review", label: "Review", card: ["Design", "and code"], accent: "#d5a5a0" },
] as const;

export function isApproachingStop(distance: number, id: CircuitStopId) {
  const { approachStart, bay } = circuitStops[id];
  const approachEnd = id === "hobbies" ? bay : bay + 7;
  return distance >= approachStart && distance < approachEnd;
}

export function isNearStop(distance: number, id: CircuitStopId) {
  const { stop, bay } = circuitStops[id];
  return distance >= stop - 10 && distance <= bay + 9 && distance < TRACK_LENGTH - 0.5;
}

function segmentAt(distance: number) {
  return segments.find(({ end }) => distance < end) ?? lastSegment;
}

export function trackSectionLabel(distance: number) {
  return segmentAt(distance).label;
}

export function trackPoint(distance: number, offset = 0) {
  const segment = segmentAt(distance);
  const { x, y, heading } = sampleSegment(segment, distance - segment.start);
  return {
    x: x + offset * Math.cos(heading),
    y: y - offset * Math.sin(heading),
    heading,
  };
}
