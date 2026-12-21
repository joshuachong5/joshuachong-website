export type SlamStep = "motion" | "observe" | "update";
export type SlamMapView = "before" | "after";
type Point = readonly [x: number, y: number];

export const slamPlotWidth = 600;
export const slamPlotHeight = 360;

// Schematic coordinates for the exhibit. These are drawn by hand to show what the graph update does.
const initialPoses: Point[] = [[67, 285], [150, 279], [237, 239], [310, 165], [389, 123]];
const updatedPoses: Point[] = [[67, 285], [150, 277], [234, 231], [298, 148], [375, 102]];
const initialCones: Point[] = [[71, 227], [147, 218], [197, 177], [250, 128], [395, 59], [484, 55], [538, 95], [85, 331], [177, 327], [270, 289], [347, 230], [421, 182], [503, 182]];
const updatedCones: Point[] = [[71, 227], [147, 216], [194, 172], [242, 119], [385, 44], [470, 38], [522, 45], [85, 331], [175, 324], [266, 284], [335, 217], [406, 161], [490, 147]];
// Cone A sits ahead of the car at both observation poses.
const observedLandmark = 6;
const firstObservation = 2;
const secondObservation = 4;
const localRadius = 169;
// Use the same car-relative detection before and after the update.
const secondReading = { forward: 148, sideways: 6 };

export const slamColors = {
  motion: "#9ccdf6",
  observation: "#f4bf76",
  updated: "#78dfcc",
  detection: "#f2f3fa",
};

function headingAt(poses: Point[], index: number) {
  const [x, y] = poses[index];
  const [previousX, previousY] = poses[index - 1];
  return Math.atan2(y - previousY, x - previousX);
}

function secondDetectionOnMap(poses: Point[]): Point {
  const [x, y] = poses[secondObservation];
  const heading = headingAt(poses, secondObservation);
  const { forward, sideways } = secondReading;
  return [
    x + forward * Math.cos(heading) - sideways * Math.sin(heading),
    y + forward * Math.sin(heading) + sideways * Math.cos(heading),
  ];
}

function stroke(ctx: CanvasRenderingContext2D, points: Point[], color: string, width: number, dash: number[] = []) {
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const point of points.slice(1)) ctx.lineTo(...point);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.setLineDash(dash);
  ctx.stroke();
  ctx.setLineDash([]);
}

function circle(ctx: CanvasRenderingContext2D, [x, y]: Point, radius: number, color: string) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, 2 * Math.PI);
  ctx.fillStyle = color;
  ctx.fill();
}

function cone(ctx: CanvasRenderingContext2D, [x, y]: Point, color: string, outlined = false) {
  ctx.beginPath();
  ctx.moveTo(x, y - 8);
  ctx.lineTo(x + 7, y + 5);
  ctx.lineTo(x - 7, y + 5);
  ctx.closePath();
  ctx.fillStyle = outlined ? "#101c25" : color;
  ctx.fill();
  if (outlined) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
}

function annotation(ctx: CanvasRenderingContext2D, text: string, [x, y]: Point, color: string) {
  ctx.font = "650 23px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineWidth = 5;
  ctx.strokeStyle = "#101c25";
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

export function drawSlamDemo(
  ctx: CanvasRenderingContext2D,
  step: SlamStep,
  { mapView = "after", showSearch = false, showLabels = true }: {
    mapView?: SlamMapView;
    showSearch?: boolean;
    showLabels?: boolean;
  } = {},
) {
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const updated = step === "update" && mapView === "after";
  const poses = updated ? updatedPoses : initialPoses;
  const cones = updated ? updatedCones : initialCones;
  const current = step === "motion" ? firstObservation : secondObservation;
  const latest = poses[current];
  const landmark = cones[observedLandmark];
  const projectedDetection = step === "motion" ? null : secondDetectionOnMap(poses);
  const activeColor = updated ? slamColors.updated : slamColors.motion;
  const searchVisible = step === "observe" && showSearch;

  if (searchVisible) {
    circle(ctx, latest, localRadius, "#43392735");
    ctx.strokeStyle = "#f4bf7680";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 7]);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  cones.forEach((point, index) => {
    const nearby = searchVisible && Math.hypot(point[0] - latest[0], point[1] - latest[1]) < localRadius;
    const color = step === "update" || nearby ? "#a9bac6" : "#61758280";
    cone(ctx, point, index === observedLandmark ? slamColors.observation : color);
  });
  ctx.strokeStyle = slamColors.observation;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(...landmark, 13, 0, 2 * Math.PI);
  ctx.stroke();

  const path = poses.slice(0, current + 1);
  stroke(ctx, path, activeColor, 3.5);
  if (step !== "update") {
    stroke(ctx, [poses[firstObservation], landmark], slamColors.observation, 2.5, [6, 5]);
  }
  if (projectedDetection) {
    if (step === "observe") stroke(ctx, [latest, projectedDetection], slamColors.detection, 2.5);
    stroke(ctx, [projectedDetection, landmark], slamColors.observation, 2, [3, 4]);
    cone(ctx, projectedDetection, slamColors.detection, true);
  }

  for (const pose of path) {
    circle(ctx, pose, 6.5, "#101c25");
    circle(ctx, pose, 3.75, activeColor);
  }
  if (step !== "motion") circle(ctx, poses[firstObservation], 5.5, slamColors.observation);
  if (showLabels) {
    annotation(ctx, "Cone A", [landmark[0], landmark[1] + (projectedDetection ? 27 : -31)], slamColors.observation);
    if (step !== "update") annotation(ctx, "First sighting", [387, 209], "#f4e3cd");
    if (step === "observe") annotation(ctx, "Second sighting", [382, 67], slamColors.detection);
  }

  ctx.translate(...latest);
  ctx.rotate(headingAt(poses, current));
  ctx.beginPath();
  ctx.moveTo(14, 0);
  ctx.lineTo(-8, -8);
  ctx.lineTo(-4, 0);
  ctx.lineTo(-8, 8);
  ctx.closePath();
  ctx.fillStyle = activeColor;
  ctx.fill();
  ctx.restore();
}
