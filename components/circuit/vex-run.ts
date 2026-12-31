export const vexRunDuration = 60;

// High Stakes Game Manual, Appendix A, pages A-8 through A-10.
// The 12-foot V5RC Skills field is represented by a 7.2-unit square.
// Coordinates are relative to its center: +X away from the audience, +Z toward blue.
export const skillsGoals = [
  [1.2, -2.4], [-1.2, -2.4], [0, 2.4], [-1.2, 3.02], [1.2, 3.02],
] as const;

export const skillsRedRings: readonly (readonly [x: number, z: number] | null)[] = [
  null, // The preload starts in the robot.
  [3.02, -2.4], [3.02, 0], [3.02, 2.4],
  [2.4, -3.02], [2.4, -2.4], [2.4, -1.2], [2.4, 1.2], [2.4, 2.4], [2.4, 3.02],
  [1.2, -1.2], [1.2, 1.2], [0, 0], [-1.2, -1.2], [-1.2, 1.2],
  [-2.4, -3.02], [-2.4, -2.4], [-2.4, -1.2], [-2.4, 1.2], [-2.4, 2.4], [-2.4, 3.02],
  [-3.02, -2.4], [-3.02, 0], [-3.02, 2.4],
];

// Trace the stack closer to the final corner first so the neighboring ring can slide around it.
export const blueStackBases = [3, 8, 9, 20, 19, 23] as const;
export const blueCornerRings = [[-3.42, 3.42], [3.42, 3.42]] as const;
export const blueGoalRings = [3, 4] as const;

export type SkillsDestination =
  | { kind: "goal"; goal: number }
  | { kind: "wall"; wall: "red" | "audience" | "opposite" | "blue" };

type TransferCue = {
  ring: number;
  pickup: number;
  score: number;
  destination: SkillsDestination;
  intakeHalfWidth?: number;
  intakeResume?: number;
  armRaiseStart?: number;
  wallApproachEnd?: number;
  pairedRing?: number;
};

export const vexRobotScale = 0.76;
export const vexIntakeSpeed = 0.85;
export const goalFlipDuration = 0.16;
export const goalDropDuration = 0.10;
// Keep the scoring cues aligned with the paired wall-stake motion and footage.
const minimumGoalTransferTime = 0.32;
const goalFlipOverlap = 0.035;
const openingWallContact = 10.94;
const farRingApproachStart = 6.39;
const farRingArrival = 8.11;
const wallLineupReady = 9.40;
const wallApproachStart = 10.01;
const secondGoalOffset = 17.75;
const firstGoalRelease = 16.91;
const secondGoalRelease = firstGoalRelease + secondGoalOffset;
const blueWallApproachEnd = 43.16;
const blueRingApproachStart = 35.95;
const blueWallHoldEnd = 43.58;
const allianceWallStop = 2.81;
const middleGoalReverseStart = 39.77;
const middleGoalReverseEnd = 41.55;
const middleGoalRelease = 52.76;
const farBlueGoal = 3;
const farBlueCorner = [-3.28, 3.31] as const;
const farGoalPushStart = 53.95;
const farGoalPushEnd = 56.64;
export const vexWallStakeArmPivot = [-0.24, 1.144, 0] as const;
export const vexHang = {
  openStart: farGoalPushEnd,
  reverseStart: 57.12,
  latch: 58.77,
  angle: 0.86,
  hookSeat: [0.29, -0.12, 0],
  barHeight: 1.02,
} as const;
export const intakeDepth = 0.46 * vexRobotScale;
const centeredIntakeHalfWidth = 0.235 * vexRobotScale;
const firstOpeningRing = 10;
const fartherOpeningRing = 7;
const wallSideRing = 2;
const wallSideRow = [6, 5, 4] as const;
const lastLeftGoalRing = 1;
const blueWallRing = 19;
const middleGoalHeldRing = 23;
const backfieldEntryRing = 14;
const centerRing = 12;
const cornerRow = [11, 8, 3] as const;
export const vexRingRadius = 0.17;

function stack(destination: SkillsDestination, transfers: readonly (readonly [ring: number, pickup: number, score: number, intakeHalfWidth?: number])[]): TransferCue[] {
  return transfers.map(([ring, pickup, score, intakeHalfWidth]) => ({ ring, pickup, score, destination, intakeHalfWidth }));
}

const firstGoalTransfers: TransferCue[] = [
  ...stack({ kind: "goal", goal: 0 }, [
    [firstOpeningRing, 5.54, 6.16], [wallSideRing, 10.55, 11.13], [wallSideRow[0], 13.12, 13.70],
    [wallSideRow[1], 13.73, 14.31], [wallSideRow[2], 14.18, 14.79], [lastLeftGoalRing, 15.11, 15.72],
  ]),
  { ring: fartherOpeningRing, pickup: 8.07, score: 11.13, destination: { kind: "wall", wall: "opposite" },
    intakeHalfWidth: 0.32 * vexRobotScale, armRaiseStart: farRingApproachStart, wallApproachEnd: openingWallContact, pairedRing: wallSideRing },
];

function mirrorRing(index: number) {
  const [x, z] = skillsRedRings[index]!;
  return skillsRedRings.findIndex((ring) => ring?.[0] === -x && ring[1] === z);
}

const secondGoalDestination = { kind: "goal", goal: 1 } as const;
const secondWallDestination = { kind: "wall", wall: "audience" } as const;
const middleGoalDestination = { kind: "goal", goal: 2 } as const;

// The second goal mirrors the first goal's floor contacts and scoring order
// across the center of the field.
const transferCues: TransferCue[] = [
  ...stack({ kind: "wall", wall: "red" }, [[0, 0, 1.08]]),
  ...firstGoalTransfers,
  ...firstGoalTransfers.map((cue) => ({
    ...cue,
    ring: mirrorRing(cue.ring),
    pickup: cue.pickup + secondGoalOffset,
    score: cue.score + secondGoalOffset,
    destination: cue.destination.kind === "goal" ? secondGoalDestination : secondWallDestination,
    armRaiseStart: cue.armRaiseStart === undefined ? undefined : cue.armRaiseStart + secondGoalOffset,
    wallApproachEnd: cue.wallApproachEnd === undefined ? undefined : cue.wallApproachEnd + secondGoalOffset,
    pairedRing: cue.pairedRing === undefined ? undefined : mirrorRing(cue.pairedRing),
  })),
  { ring: blueWallRing, pickup: 38.06, score: 43.43, destination: { kind: "wall", wall: "blue" },
    armRaiseStart: blueRingApproachStart, wallApproachEnd: blueWallApproachEnd, pairedRing: middleGoalHeldRing },
  { ring: middleGoalHeldRing, pickup: 39.51, score: 43.43, destination: middleGoalDestination, intakeResume: 42.67 },
  ...stack(middleGoalDestination, [
    [backfieldEntryRing, 45.50, 46.11], [centerRing, 47.25, 47.85],
    [cornerRow[0], 49, 49.64], [cornerRow[1], 49.85, 50.49], [cornerRow[2], 51.01, 51.60],
  ]),
];

export const rearClampOffset = 0.81 * vexRobotScale;
const moveAlong = (from: readonly [number, number], yaw: number, distance: number): [number, number] =>
  [from[0] - Math.cos(yaw) * distance, from[1] + Math.sin(yaw) * distance];

function straightProgress(time: number, distance: number) {
  // Short moves spend more of the segment accelerating and braking. Longer
  // moves have more room to hold speed before settling at the target.
  const ramp = 0.42 - 0.11 * Math.min(1, Math.abs(distance) / 2.4);
  const braking = time > 0.5;
  const elapsed = braking ? 1 - time : time;
  const t = Math.min(1, elapsed / ramp);
  const travelled = (ramp * t ** 3 * (1 - t / 2) + Math.max(0, elapsed - ramp)) / (1 - ramp);
  return braking ? 1 - travelled : travelled;
}

const coastRamp = 0.52;
function coastProgress(time: number) {
  const t = Math.min(1, time / coastRamp);
  return (coastRamp * t ** 3 * (1 - t / 2) + Math.max(0, time - coastRamp)) / (1 - coastRamp / 2);
}

// Find when the hitch reaches the goal during the continuous reverse.
function timeAtDriveFraction(from: number, to: number, distance: number, fraction: number) {
  let lower = 0;
  let upper = 1;
  for (let i = 0; i < 40; i += 1) {
    const midpoint = (lower + upper) / 2;
    if (straightProgress(midpoint, distance) < fraction) lower = midpoint;
    else upper = midpoint;
  }
  return from + (to - from) * (lower + upper) / 2;
}

const firstRing = skillsRedRings[firstOpeningRing]!;
const firstReverse = { from: 2.73, to: 4.28, distance: -firstRing[0] };
const firstDockFraction = (skillsGoals[0][0] - rearClampOffset) / -firstReverse.distance;
const firstPickup = timeAtDriveFraction(firstReverse.from, firstReverse.to, firstReverse.distance, firstDockFraction);
const [blueRingLaneX, blueRingLaneZ] = skillsRedRings[blueWallRing]!;
const [heldRingX] = skillsRedRings[middleGoalHeldRing]!;
const heldRingDrive = blueRingLaneX - heldRingX - intakeDepth - 0.06;
const middleGoalReverse = blueRingLaneX - heldRingDrive;
const middleDockFraction = 1 - rearClampOffset / -middleGoalReverse;
const middleGoalPickup = timeAtDriveFraction(middleGoalReverseStart, middleGoalReverseEnd, middleGoalReverse, middleDockFraction);

export const vexGoalRuns = [
  { contact: firstPickup - 0.16, pickup: firstPickup, release: firstGoalRelease, parked: [3.26, -3.26], pickupYaw: 0 },
  { contact: firstPickup - 0.16 + secondGoalOffset, pickup: firstPickup + secondGoalOffset, release: secondGoalRelease, parked: [-3.26, -3.26], pickupYaw: 180 },
  { contact: middleGoalPickup - 0.16, pickup: middleGoalPickup,
    release: middleGoalRelease, parked: [3.28, 3.27] },
] as const;

type GoalStep =
  | readonly [end: number, motion: "drive", signedDistance: number]
  | readonly [end: number, motion: "pivot", headingDegrees: number]
  | readonly [end: number, motion: "hold"];
type Step = GoalStep
  | readonly [end: number, motion: "coast", signedDistance: number]
  | readonly [end: number, motion: "forward" | "reverse", x: number, z: number];

const [first, , third] = vexGoalRuns;
const start = { time: 0, x: 0, z: -allianceWallStop, yaw: -Math.PI / 2, travel: 0, rotation: 0 };
const firstRingStop = [firstRing[0], firstRing[1] - intakeDepth] as const;
const firstRingDrive = firstRingStop[1] - skillsGoals[0][1];
const farRing = skillsRedRings[fartherOpeningRing]!;
const farRingHeading = Math.atan2(farRing[1] - firstRingStop[1], firstRingStop[0] - farRing[0]);
const farRingDrive = Math.hypot(farRing[0] - firstRingStop[0], farRing[1] - firstRingStop[1]) - intakeDepth + 0.27;
const farRingStop = moveAlong(firstRingStop, farRingHeading, farRingDrive);
// Back onto the stake centerline far enough out that the rear goal can
// swing past the ladder foot when the chassis squares up to the wall.
const wallAlignment = [2.38, skillsRedRings[wallSideRing]![1]] as const;
const wallReverseHeading = Math.atan2(farRingStop[1] - wallAlignment[1], wallAlignment[0] - farRingStop[0]);
const backFromFarRing = -Math.hypot(farRingStop[0] - wallAlignment[0], farRingStop[1] - wallAlignment[1]);
const againstWallX = 3.6 - 0.56 * vexRobotScale;
const wallDrive = againstWallX - wallAlignment[0];
const [rowX, rowEndZ] = skillsRedRings[wallSideRow[2]]!;
const rowStopZ = rowEndZ + intakeDepth + 0.04;
const [lastRingX, lastRingZ] = skillsRedRings[lastLeftGoalRing]!;
const lastRingHeading = Math.atan2(lastRingZ - rowStopZ, rowX - lastRingX);
const lastRingDrive = Math.hypot(lastRingX - rowX, lastRingZ - rowStopZ) - intakeDepth - 0.10;
const lastRingStop = moveAlong([rowX, rowStopZ], lastRingHeading, lastRingDrive);
const cornerDx = first.parked[0] - lastRingStop[0];
const cornerDz = first.parked[1] - lastRingStop[1];
const cornerHeading = Math.atan2(-cornerDz, cornerDx);
const cornerReverse = rearClampOffset - Math.hypot(cornerDx, cornerDz);
const cornerStop = moveAlong(lastRingStop, cornerHeading, cornerReverse);
// Pull straight out until the next goal is on the same line as the chassis.
const cornerExitDrive = (skillsGoals[1][1] - cornerStop[1]) / Math.sin(cornerHeading);
const [cornerExitX] = moveAlong(cornerStop, cornerHeading, cornerExitDrive);
const blueExitDrive = (blueRingLaneX + cornerStop[0]) / Math.cos(cornerHeading);
const blueExitZ = cornerStop[1] + Math.sin(cornerHeading) * blueExitDrive;
const blueWallDrive = allianceWallStop - blueRingLaneZ;
const [entryRingX, entryRingZ] = skillsRedRings[backfieldEntryRing]!;
const [cornerRowX, cornerRowZ] = skillsRedRings[cornerRow[1]]!;
const [outerRingX] = skillsRedRings[cornerRow[2]]!;
const centerDrive = Math.hypot(entryRingX, entryRingZ);
const cornerRowDrive = Math.hypot(cornerRowX, cornerRowZ);
const outerRingDrive = outerRingX - cornerRowX - intakeDepth - 0.055;
const outerRingStopX = cornerRowX + outerRingDrive;
const middleParkDx = third.parked[0] - outerRingStopX;
const middleParkDz = third.parked[1] - cornerRowZ;
const middleParkHeading = Math.atan2(-middleParkDz, middleParkDx);
const middleParkReverse = rearClampOffset - Math.hypot(middleParkDx, middleParkDz);
const [middleParkX, middleParkZ] = moveAlong(third.parked, middleParkHeading, rearClampOffset);

const [farGoalX, farGoalZ] = skillsGoals[farBlueGoal];
const pushGoalDistance = Math.hypot(farBlueCorner[0] - farGoalX, farBlueCorner[1] - farGoalZ);
const pushHeading = Math.atan2(farBlueCorner[1] - farGoalZ, farGoalX - farBlueCorner[0]);
const pushSin = Math.sin(pushHeading);
const pushCos = Math.cos(pushHeading);
// Use the inside edge of the front bumper so the drive clears the nearer goal.
const bumperOffset = 0.30;
const bumperReach = 0.59;
const parkSideOffset = (middleParkX - farGoalX) * pushSin + (middleParkZ - farGoalZ) * pushCos;
const parkExitDrive = (-bumperOffset - parkSideOffset) / Math.sin(middleParkHeading - pushHeading);
const [pushStartX, pushStartZ] = moveAlong([middleParkX, middleParkZ], middleParkHeading, parkExitDrive);
const [bumperEndX, bumperEndZ] = moveAlong(farBlueCorner, pushHeading, -bumperReach);
const pushEndX = bumperEndX - bumperOffset * pushSin;
const pushEndZ = bumperEndZ - bumperOffset * pushCos;
const farGoalPushDrive = (pushStartX - pushEndX) * pushCos + (pushEndZ - pushStartZ) * pushSin;

// The near ladder face is square to a 45-degree heading. The hook seat
// reaches the bar while the chassis stays outside the ladder.
const hangHookReach = (vexWallStakeArmPivot[0] + vexHang.hookSeat[0] * Math.cos(vexHang.angle)
  - vexHang.hookSeat[1] * Math.sin(vexHang.angle)) * vexRobotScale;
const hangReverse = 0.88 + hangHookReach - (pushEndZ - pushEndX) / Math.SQRT2;

export function vexHangPitch(time: number) {
  const elapsed = Math.max(0, time - vexHang.latch);
  const approachSpeed = -hangReverse / ((vexHang.latch - vexHang.reverseStart) * (1 - coastRamp / 2));
  const frequency = 8.9;
  const swing = 0.55 * approachSpeed / frequency * Math.exp(-1.6 * elapsed) * Math.sin(frequency * elapsed);
  return swing - 0.055 * (1 - Math.exp(-2.8 * elapsed));
}
const goalSteps: readonly GoalStep[] = [
  [2.48, "pivot", first.pickupYaw], [firstReverse.from, "hold"],
  [firstReverse.to, "drive", firstReverse.distance],
  [5.02, "pivot", first.pickupYaw + 90], [5.80, "drive", firstRingDrive],
  [farRingApproachStart, "pivot", farRingHeading * 180 / Math.PI], [farRingArrival, "drive", farRingDrive],
  [8.49, "pivot", wallReverseHeading * 180 / Math.PI],
  [wallLineupReady, "drive", backFromFarRing], [wallApproachStart, "pivot", 180],
  [openingWallContact, "drive", wallDrive], [11.40, "hold"],
  [12.10, "drive", rowX - againstWallX], [12.62, "pivot", 270],
  [14.40, "drive", -rowStopZ], [14.90, "pivot", lastRingHeading * 180 / Math.PI],
  [15.31, "drive", lastRingDrive],
  [16.15, "pivot", cornerHeading * 180 / Math.PI],
  [16.78, "drive", cornerReverse], [first.release, "hold"],
];

// Both goal cycles start from the same point. Mirroring the headings keeps
// every in-place turn and straight drive symmetric across the field.
const steps: readonly Step[] = [
  [1.23, "hold"], [1.89, "reverse", 0, -2.4], ...goalSteps,
  [17.53, "drive", cornerExitDrive], [17.95, "pivot", 0], [19.38, "drive", cornerExitX],
  ...goalSteps.map(([time, ...motion]): GoalStep =>
    motion[0] === "pivot" ? [time + secondGoalOffset, "pivot", 180 - motion[1]] : [time + secondGoalOffset, ...motion]),
  [35.32, "drive", blueExitDrive], [blueRingApproachStart, "pivot", 90],
  [38.61, "drive", blueRingLaneZ - blueExitZ], [39.20, "pivot", 0],
  [39.67, "drive", heldRingDrive], [middleGoalReverseStart, "hold"],
  [middleGoalReverseEnd, "drive", middleGoalReverse], [42.24, "pivot", 90],
  [blueWallApproachEnd, "drive", blueWallDrive], [blueWallHoldEnd, "hold"],
  [44.06, "drive", 2 * entryRingZ - allianceWallStop],
  [44.72, "pivot", -45], [45.91, "drive", centerDrive],
  [46.54, "pivot", -135], [47.65, "drive", centerDrive],
  [48.27, "pivot", -225], [50.23, "drive", cornerRowDrive],
  [50.70, "pivot", 180], [51.12, "drive", outerRingDrive],
  [51.98, "pivot", middleParkHeading * 180 / Math.PI],
  [52.59, "drive", middleParkReverse], [third.release, "hold"],
  [53.42, "drive", parkExitDrive], [farGoalPushStart, "pivot", pushHeading * 180 / Math.PI],
  [farGoalPushEnd, "drive", farGoalPushDrive], [vexHang.reverseStart, "pivot", 45],
  [vexHang.latch, "coast", hangReverse],
  [vexRunDuration, "hold"],
];

function shortestTurn(from: number, to: number) {
  const difference = to - from;
  return Math.atan2(Math.sin(difference), Math.cos(difference));
}

const turnDurationFraction = 0.88;
type Key = typeof start & { motion?: "drive" | "coast" | "turn" };
const keys: Key[] = [start];
for (const step of steps) {
  const [time, motion] = step;
  const previous = keys[keys.length - 1];
  if (motion === "hold") {
    keys.push({ ...previous, time, motion: undefined });
  } else if (motion === "pivot") {
    const angle = shortestTurn(previous.yaw, step[2] * Math.PI / 180);
    keys.push({ ...previous, time, yaw: previous.yaw + angle, rotation: previous.rotation + angle, motion: "turn" });
  } else if (motion === "drive" || motion === "coast") {
    const distance = step[2];
    const [x, z] = moveAlong([previous.x, previous.z], previous.yaw, distance);
    keys.push({ ...previous, time, x, z, travel: previous.travel + distance, motion });
  } else {
    const [, , x, z] = step;
    const dx = x - previous.x;
    const dz = z - previous.z;
    const direction = motion === "reverse" ? -1 : 1;
    const angle = shortestTurn(previous.yaw, Math.atan2(dz * direction, -dx * direction));
    const available = time - previous.time;
    const pivotTime = Math.min(available * 0.52, Math.abs(angle) * 0.22);
    const yaw = previous.yaw + angle;
    const rotation = previous.rotation + angle;
    if (pivotTime > 0) {
      keys.push({ ...previous, time: previous.time + pivotTime, yaw, rotation, motion: "turn" });
    }
    keys.push({ time, x, z, yaw, rotation, travel: previous.travel + direction * Math.hypot(dx, dz) });
  }
}

export function vexPose(time: number) {
  const index = Math.max(1, keys.findIndex((key) => key.time >= Math.min(time, vexRunDuration)));
  const a = keys[index - 1];
  const b = keys[index];
  const t = Math.max(0, Math.min(1, (time - a.time) / (b.time - a.time)));
  // Finish the turn early enough for the chassis to settle before translation.
  const progress = b.motion === "turn" ? Math.min(1, t / turnDurationFraction) : t;
  let ease = progress * progress * (3 - 2 * progress);
  if (b.motion === "drive") ease = straightProgress(t, b.travel - a.travel);
  if (b.motion === "coast") ease = coastProgress(t);
  return {
    x: a.x + (b.x - a.x) * ease,
    z: a.z + (b.z - a.z) * ease,
    yaw: a.yaw + (b.yaw - a.yaw) * ease,
    travel: a.travel + (b.travel - a.travel) * ease,
    rotation: a.rotation + (b.rotation - a.rotation) * ease,
  };
}

export function ringInRobotFrame(x: number, z: number, pose: ReturnType<typeof vexPose>) {
  const dx = x - pose.x;
  const dz = z - pose.z;
  const cos = Math.cos(pose.yaw);
  const sin = Math.sin(pose.yaw);
  return { x: dx * cos - dz * sin, z: dx * sin + dz * cos };
}

function findIntakeContact(cue: TransferCue, x: number, z: number) {
  // Sample the traced path once. Scrubbing uses the same contact every time,
  // and a ring outside the roller's swept area stays on the mat.
  for (let time = cue.pickup - 0.48; time <= Math.min(cue.pickup + 0.55, cue.score - 0.24); time += 0.005) {
    const pose = vexPose(time);
    if (pose.travel <= vexPose(time - 0.005).travel + 0.000001) continue;
    const local = ringInRobotFrame(x, z, pose);
    const reach = -local.x - intakeDepth;
    if (reach >= 0.03 && reach <= vexRingRadius && Math.abs(local.z) <= (cue.intakeHalfWidth ?? centeredIntakeHalfWidth)) {
      return { time, ...local };
    }
  }
  return null;
}

// Keep the stack slot in physical order even when a cue did not make contact.
const slots = new Map<SkillsDestination, number>();
const timedTransfers = transferCues.flatMap((cue) => {
  const ring = skillsRedRings[cue.ring];
  const contact = ring ? findIntakeContact(cue, ...ring) : null;
  if (ring && !contact) return [];
  const slot = slots.get(cue.destination) ?? 0;
  slots.set(cue.destination, slot + 1);
  const pickup = contact?.time ?? cue.pickup;
  const liftDuration = contact ? Math.min(0.52, (cue.score - pickup) * 0.77) / vexIntakeSpeed : 0;
  const pullEnd = pickup + liftDuration * 0.32;
  const liftStart = cue.intakeResume ?? pickup + liftDuration * 0.24;
  const nominalIntakeEnd = cue.intakeResume === undefined ? pickup + liftDuration : liftStart + liftDuration * 0.68;
  const score = cue.destination.kind === "goal"
    ? Math.max(cue.score, nominalIntakeEnd + minimumGoalTransferTime)
    : cue.score;
  const intakeEnd = cue.destination.kind === "goal"
    ? score - goalDropDuration - goalFlipDuration + goalFlipOverlap
    : nominalIntakeEnd;
  return [{ ...cue, slot, contact, pickup, pullEnd, liftStart, intakeEnd, score }];
});

// The wall-stake arm holds its ring until the slower intake finishes the paired score.
export const vexRingTransfers = timedTransfers.map((transfer) => {
  if (transfer.pairedRing === undefined) return transfer;
  const partner = timedTransfers.find(({ ring }) => ring === transfer.pairedRing);
  return partner ? { ...transfer, score: partner.score } : transfer;
});

const intakeWindows: { start: number; end: number }[] = [];
const intakeIntervals = timedTransfers.flatMap(({ pickup, pullEnd, liftStart, intakeEnd, intakeResume, contact }) => {
  if (!contact) return [];
  return intakeResume === undefined
    ? [{ start: pickup, end: intakeEnd }]
    : [{ start: pickup, end: pullEnd }, { start: liftStart, end: intakeEnd }];
}).sort((a, b) => a.start - b.start);
for (const { start, end } of intakeIntervals) {
  const previous = intakeWindows[intakeWindows.length - 1];
  if (previous && start <= previous.end) previous.end = Math.max(previous.end, end);
  else intakeWindows.push({ start, end });
}

export function vexIntakeTime(time: number) {
  return intakeWindows.reduce((total, { start, end }) => total + Math.max(0, Math.min(time, end) - start), 0);
}

// A goal keeps its initial transform until contact is confirmed, then shares the
// rear hitch transform. At release the last attached pose becomes its parked pose.
export function vexGoalPose(index: number, time: number) {
  const run = vexGoalRuns[index];
  const [x, z] = skillsGoals[index];
  if (index === farBlueGoal && time >= farGoalPushStart) {
    const bumperTravel = vexPose(Math.min(time, farGoalPushEnd)).travel - vexPose(farGoalPushStart).travel;
    const pushed = Math.max(0, bumperTravel - (farGoalPushDrive - pushGoalDistance));
    return { x: x - pushCos * pushed, z: z + pushSin * pushed, yaw: 0 };
  }
  if (!run || time < run.pickup) return { x, z, yaw: 0 };
  const pose = vexPose(Math.min(time, run.release));
  return {
    x: pose.x + Math.cos(pose.yaw) * rearClampOffset,
    z: pose.z - Math.sin(pose.yaw) * rearClampOffset,
    yaw: shortestTurn(vexPose(run.pickup).yaw, pose.yaw),
  };
}

const goalChapters = [
  { time: firstPickup, label: "Continue reversing with the goal clamped" },
  { time: firstReverse.to, label: "Turn 90° toward the inside ring" },
  { time: 5.02, label: "Drive straight to the inside red ring" },
  { time: 5.80, label: "Collect the farther red ring" },
  { time: farRingArrival, label: "Line up and reverse to the stake centerline" },
  { time: wallLineupReady, label: "Turn square to the wall" },
  { time: wallApproachStart, label: "Score the wall stake and mobile goal together" },
  { time: 11.40, label: "Back off the wall and turn toward three rings" },
  { time: 12.62, label: "Collect three rings in a straight pass" },
  { time: 14.40, label: "Turn and collect the sixth ring" },
  { time: 15.31, label: "Turn and back the goal into the corner" },
  { time: first.release, label: "Pull straight out of the corner" },
] as const;

export const vexRunChapters = [
  { time: 0, label: "Preload to the red wall stake" },
  { time: 1.63, label: "Back into the left goal" },
  ...goalChapters,
  { time: 17.95, label: "Cross to the right goal parallel to the wall" },
  { time: 19.38, label: "Turn and back into the right goal" },
  ...goalChapters.map(({ time, label }) => ({ time: time + secondGoalOffset, label })),
  { time: blueRingApproachStart, label: "Drive parallel to the wall and load the wall-stake arm" },
  { time: 38.61, label: "Turn clockwise and pick up the second ring" },
  { time: middleGoalReverseStart, label: "Hold the ring in the intake while backing into the middle goal" },
  { time: middleGoalReverseEnd, label: "Turn counterclockwise to face the blue wall stake" },
  { time: 42.24, label: "Score the blue stake and mobile goal together" },
  { time: blueWallHoldEnd, label: "Back away and line up for the next ring" },
  { time: 45.91, label: "Turn clockwise and collect the center ring" },
  { time: 47.65, label: "Turn clockwise toward the corner row" },
  { time: 51.12, label: "Turn counterclockwise and back the goal into the corner" },
  { time: third.release, label: "Pull straight out and line up with the far goal" },
  { time: farGoalPushStart, label: "Push the far goal into the corner" },
  { time: farGoalPushEnd, label: "Turn toward the ladder and open the wall-stake arm" },
  { time: vexHang.reverseStart, label: "Reverse to the bar with the wall-stake arm locked" },
  { time: vexHang.latch, label: "Catch the bar and swing into a passive hang" },
] as const;
