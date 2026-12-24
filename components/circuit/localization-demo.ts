export type LocalizationStep = "predict" | "correct" | "replay";

type Point = readonly [x: number, y: number];
type Pose = readonly [x: number, y: number, heading: number];
type Ellipse = readonly [major: number, minor: number, angle: number];

export const plotWidth = 620;
export const plotHeight = 360;

const predictedColor = "#b8cde0";
const correctedColor = "#72dfd0";
const coneColor = "#f3bd72";

// Illustrative EKF samples. Both paths integrate 6 m/s and 0.65 rad/s at 0.2 s intervals.
// The corrected path starts with a range/bearing update at t = 0.60 s.
const predicted: Pose[] = [
  [0, 0, -0.1], [1.194, -0.12, 0.03], [2.393, -0.084, 0.16], [3.578, 0.107, 0.29],
  [4.728, 0.451, 0.42], [5.824, 0.94, 0.55], [6.847, 1.567, 0.68],
];
const replayed: Pose[] = [
  [3.675, 0.748, 0.364], [4.797, 1.175, 0.494], [5.853, 1.744, 0.624], [6.827, 2.445, 0.754],
];
const beforeCorrection = predicted[3];
const afterCorrection = replayed[0];
const finalPrediction = predicted[6];
const finalReplay = replayed[3];
const landmark: Point = [4.3, 2.65];
const measured = { range: 1.95, bearing: 0.9 };
const observedCone: Point = [
  beforeCorrection[0] + measured.range * Math.cos(beforeCorrection[2] + measured.bearing),
  beforeCorrection[1] + measured.range * Math.sin(beforeCorrection[2] + measured.bearing),
];
const pixelsPerMeter = 54;
const plotPoint = ([x, y]: Point): [number, number] => [121 + x * pixelsPerMeter, 247 - y * pixelsPerMeter];
const posePoint = ([x, y]: Pose): Point => [x, y];

function line(ctx: CanvasRenderingContext2D, points: Point[], color: string, width: number, dash: number[] = []) {
  ctx.beginPath();
  for (const point of points) ctx.lineTo(...plotPoint(point));
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.setLineDash(dash);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawPose(ctx: CanvasRenderingContext2D, pose: Pose, color: string, [major, minor, angle]: Ellipse) {
  ctx.save();
  ctx.translate(...plotPoint(posePoint(pose)));
  ctx.beginPath();
  ctx.ellipse(0, 0, major * pixelsPerMeter, minor * pixelsPerMeter, -angle, 0, 2 * Math.PI);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.12;
  ctx.fill();
  ctx.globalAlpha = 0.75;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.rotate(-pose[2]);
  ctx.beginPath();
  ctx.moveTo(16, 0);
  ctx.lineTo(-11, -9);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-11, 9);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawCone(ctx: CanvasRenderingContext2D, point: Point, observed: boolean) {
  const [x, y] = plotPoint(point);
  ctx.beginPath();
  ctx.moveTo(x, y - 9);
  ctx.lineTo(x + 8, y + 6);
  ctx.lineTo(x - 8, y + 6);
  ctx.closePath();
  ctx.lineWidth = 2;
  ctx.strokeStyle = coneColor;
  ctx.fillStyle = observed ? "#101c25" : coneColor;
  ctx.fill();
  ctx.stroke();
}

export function drawLocalizationDemo(ctx: CanvasRenderingContext2D, step: LocalizationStep) {
  ctx.clearRect(0, 0, plotWidth, plotHeight);
  ctx.lineJoin = "round";
  const atPresent = step === "replay";
  line(ctx, (atPresent ? predicted : predicted.slice(0, 4)).map(posePoint), predictedColor, 2.5, [7, 5]);

  if (atPresent) {
    line(ctx, [posePoint(beforeCorrection), posePoint(afterCorrection)], correctedColor, 2, [3, 4]);
    line(ctx, replayed.map(posePoint), correctedColor, 3);
    drawPose(ctx, finalPrediction, predictedColor, [2.87, 1.217, -1.365]);
    drawPose(ctx, finalReplay, correctedColor, [0.844, 0.382, 1.22]);
  } else {
    drawPose(ctx, beforeCorrection, predictedColor, [1.89, 1.151, -1.55]);
  }

  if (step === "correct") {
    line(ctx, [posePoint(beforeCorrection), landmark], predictedColor, 2, [5, 5]);
    line(ctx, [posePoint(beforeCorrection), observedCone], coneColor, 2);
    line(ctx, [posePoint(beforeCorrection), posePoint(afterCorrection)], correctedColor, 2, [3, 4]);
    drawPose(ctx, afterCorrection, correctedColor, [0.619, 0.467, -0.05]);
    drawCone(ctx, observedCone, true);
  }

  drawCone(ctx, landmark, false);
}
