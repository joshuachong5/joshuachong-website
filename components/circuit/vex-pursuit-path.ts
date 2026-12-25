type Point = { x: number; y: number };
type Pose = Point & { heading: number };

export type PursuitFrame = {
  pose: Pose;
  nearest: Point;
  target: Point;
  left: number;
  right: number;
  arc: Point[];
};

export const pathWidth = 560;
export const pathHeight = 274;
export const waypoints = Array.from({ length: 85 }, (_, index) => {
  const progress = index / 84;
  return { x: 54 + 450 * progress, y: 137 - 62 * Math.sin(2 * Math.PI * progress) };
});

function distance(a: Point, b: Point) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function lookahead(pose: Pose, radius: number, start: number) {
  for (let segment = Math.floor(start); segment < waypoints.length - 1; segment += 1) {
    const a = waypoints[segment];
    const b = waypoints[segment + 1];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const x = a.x - pose.x;
    const y = a.y - pose.y;
    const lengthSquared = dx * dx + dy * dy;
    const dot = x * dx + y * dy;
    const discriminant = dot * dot - lengthSquared * (x * x + y * y - radius * radius);
    if (discriminant < 0) continue;
    const root = Math.sqrt(discriminant);
    for (const fraction of [(-dot - root) / lengthSquared, (-dot + root) / lengthSquared]) {
      if (fraction < 0 || fraction > 1 || segment + fraction <= start) continue;
      return { target: { x: a.x + dx * fraction, y: a.y + dy * fraction }, progress: segment + fraction };
    }
  }
}

function alongArc(pose: Pose, curvature: number, length: number): Pose {
  const heading = pose.heading + curvature * length;
  if (Math.abs(curvature) < 1e-6) {
    return { x: pose.x + Math.cos(pose.heading) * length, y: pose.y + Math.sin(pose.heading) * length, heading };
  }
  return {
    x: pose.x + (Math.sin(heading) - Math.sin(pose.heading)) / curvature,
    y: pose.y + (Math.cos(pose.heading) - Math.cos(heading)) / curvature,
    heading,
  };
}

// Run an illustrative differential-drive model, then scrub its sampled poses.
// The curve and wheel commands are synthesized for the exhibit.
export function tracePursuit(radius: number): PursuitFrame[] {
  const end = waypoints[waypoints.length - 1];
  let pose: Pose = { x: 48, y: 157, heading: -0.43 };
  let progress = 0;
  let nearestIndex = 0;
  let target: Point = waypoints[0];
  const trace: PursuitFrame[] = [];

  for (let index = 0; index < 240; index += 1) {
    while (nearestIndex < waypoints.length - 1 && distance(pose, waypoints[nearestIndex + 1]) < distance(pose, waypoints[nearestIndex])) {
      nearestIndex += 1;
    }
    const next = lookahead(pose, radius, progress);
    if (next) {
      ({ target, progress } = next);
    } else if (distance(pose, end) < radius) {
      target = end;
    }
    const chord = Math.max(1, distance(pose, target));
    const dx = target.x - pose.x;
    const dy = target.y - pose.y;
    const side = -Math.sin(pose.heading) * dx + Math.cos(pose.heading) * dy;
    const forward = Math.cos(pose.heading) * dx + Math.sin(pose.heading) * dy;
    const curvature = 2 * side / (chord * chord);
    const turnAngle = 2 * Math.atan2(side, forward);
    const arcLength = Math.abs(curvature) < 1e-6 ? chord : turnAngle / curvature;
    const remaining = distance(waypoints[nearestIndex], end);
    const finished = distance(pose, end) < 9;
    const speed = finished ? 0 : Math.min(1, 0.28 + remaining / 90) / (1 + 12 * Math.abs(curvature));
    const halfTrack = 10;
    trace.push({
      pose, nearest: waypoints[nearestIndex], target,
      left: speed * (1 + curvature * halfTrack),
      right: speed * (1 - curvature * halfTrack),
      arc: Array.from({ length: 21 }, (_, step) => alongArc(pose, curvature, arcLength * step / 20)),
    });
    if (finished) break;
    pose = alongArc(pose, curvature, speed * 4.1);
  }
  return trace;
}
