import { ringInRobotFrame, skillsGoals, skillsRedRings, vexGoalPose, vexHang, vexPose, vexRingRadius, vexRingTransfers, vexRobotScale, vexRunDuration } from "./vex-run";

const step = 1 / 60;
const frameCount = vexRunDuration / step + 1;
const carpetDrag = Math.exp(-8 * step);
const maxShoveStep = 1.45 * step;
const maxSlideSpeed = 1.35;
const ringTubeRadius = 0.045;
const ringHalfThickness = 0.0342;
const chassisHalfLength = 0.55 * vexRobotScale;
const chassisHalfWidth = 0.46 * vexRobotScale;
const chassisClearance = vexRingRadius + 0.008;

type Point = { x: number; z: number };
export type FloorRingPose = Point & { leanX: number; leanZ: number };
type Circle = Point & { radius: number };
type Collider = Circle & { vx: number; vz: number };
type ChassisPose = ReturnType<typeof vexPose>;
type FloorRingMotion = { at(time: number): FloorRingPose };
type TraceOptions = {
  start?: number;
  clearChassis?: boolean;
  stackBase?: number;
  deflection?: Point & { duration: number };
  otherBlueRings?: readonly FloorRingMotion[];
};
type RingObstacle = Point & { redIndex?: number; normalX?: number; normalZ?: number };

const chassisLengthWithRing = chassisHalfLength + chassisClearance;
const chassisWidthWithRing = chassisHalfWidth + chassisClearance;

function clamp(value: number, limit: number) {
  return Math.max(-limit, Math.min(limit, value));
}

function colliderPositions(time: number, pose: ChassisPose): Circle[] {
  const body = time <= vexHang.latch
    ? [-0.13, 0.13].map((offset) => ({
      x: pose.x + Math.cos(pose.yaw) * offset * vexRobotScale,
      z: pose.z - Math.sin(pose.yaw) * offset * vexRobotScale,
      radius: 0.435 * vexRobotScale,
    }))
    : [];
  const goals = skillsGoals.map((_, index) => ({ ...vexGoalPose(index, time), radius: 0.25 }));
  const ladderFeet = [0, 1, 2, 3].map((index) => ({
    x: Math.cos(index * Math.PI / 2) * 0.88 * Math.SQRT2,
    z: Math.sin(index * Math.PI / 2) * 0.88 * Math.SQRT2,
    radius: 0.185,
  }));
  return [...goals, ...ladderFeet, ...body];
}

function clearChassis(ring: Point, pose: ChassisPose, limitX: number, limitZ: number): Point {
  // Use the full bumper and wheel envelope for the blue rings. The round
  // contact proxies supply the shove but leave gaps around the chassis corners.
  const halfLength = chassisLengthWithRing;
  const halfWidth = chassisWidthWithRing;
  const local = ringInRobotFrame(ring.x, ring.z, pose);
  if (Math.abs(local.x) >= halfLength || Math.abs(local.z) >= halfWidth) return ring;

  const cos = Math.cos(pose.yaw);
  const sin = Math.sin(pose.yaw);
  let nearest = ring;
  let bestDistance = Infinity;
  function offer(localX: number, localZ: number, tangentX: number, tangentZ: number) {
    const x = pose.x + localX * cos + localZ * sin;
    const z = pose.z - localX * sin + localZ * cos;
    let first = -Infinity;
    let last = Infinity;
    for (const [value, direction, limit] of [[x, tangentX, limitX], [z, tangentZ, limitZ]]) {
      if (Math.abs(direction) < 1e-8) {
        if (Math.abs(value) > limit) return;
      } else {
        const a = (-limit - value) / direction;
        const b = (limit - value) / direction;
        first = Math.max(first, Math.min(a, b));
        last = Math.min(last, Math.max(a, b));
      }
    }
    if (first > last) return;
    const shift = Math.max(first, Math.min(last, 0));
    const point = { x: x + tangentX * shift, z: z + tangentZ * shift };
    const distance = (point.x - ring.x) ** 2 + (point.z - ring.z) ** 2;
    if (distance < bestDistance) {
      bestDistance = distance;
      nearest = point;
    }
  }
  for (const side of [-1, 1]) {
    offer(side * halfLength, local.z, sin, cos);
    offer(local.x, side * halfWidth, cos, -sin);
  }
  return nearest;
}

function projectedRingRadius(normalComponent: number) {
  const planar = Math.sqrt(Math.max(0, 1 - normalComponent ** 2));
  return (vexRingRadius - ringTubeRadius) * planar + Math.hypot(ringTubeRadius * planar, ringHalfThickness * normalComponent);
}

function separateFromRings(ring: Point, previous: Point, obstacles: readonly RingObstacle[], limitX: number, limitZ: number,
                           chassis: ChassisPose | null, stackBase: number | undefined, stackFall: number,
                           leanX: number, leanZ: number): Point {
  const baseProgress = Math.max(0, Math.min(1, (stackFall - 0.34) / 0.52));
  const gapAt = ({ redIndex, normalX = 0, normalZ = 0 }: RingObstacle, angle: number) => {
    const nx = Math.cos(angle);
    const nz = Math.sin(angle);
    const spacing = projectedRingRadius(normalX * nx + normalZ * nz) + projectedRingRadius(leanX * nx + leanZ * nz) + 0.006;
    return redIndex !== undefined && redIndex === stackBase ? spacing * baseProgress ** 2 * (3 - 2 * baseProgress) : spacing;
  };
  const overlaps = (other: RingObstacle, x: number, z: number) =>
    Math.hypot(x - other.x, z - other.z) < gapAt(other, Math.atan2(z - other.z, x - other.x));
  const conflicts = obstacles.filter((other) => overlaps(other, ring.x, ring.z));
  if (conflicts.length === 0) return ring;

  // Follow the rim of the contacted ring if a straight separation would
  // send the blue ring into another ring, the chassis, or a wall.
  let closest = ring;
  let bestDistance = Infinity;
  function offer(x: number, z: number) {
    if (Math.abs(x) > limitX || Math.abs(z) > limitZ) return;
    if (Math.hypot(x - previous.x, z - previous.z) > 0.085) return;
    const distance = (x - ring.x) ** 2 + (z - ring.z) ** 2;
    if (distance >= bestDistance) return;
    if (chassis) {
      const local = ringInRobotFrame(x, z, chassis);
      if (Math.abs(local.x) < chassisLengthWithRing - 0.0001 && Math.abs(local.z) < chassisWidthWithRing - 0.0001) return;
    }
    if (obstacles.some((other) => overlaps(other, x, z))) return;
    closest = { x, z };
    bestDistance = distance;
  }
  for (const other of conflicts) {
    const angle = Math.atan2(ring.z - other.z, ring.x - other.x);
    for (let offset = 0; offset <= 32; offset += 1) {
      const turn = Math.ceil(offset / 2) * Math.PI / 72 * (offset % 2 ? 1 : -1);
      const direction = angle + turn;
      const gap = gapAt(other, direction) + 0.0001;
      offer(other.x + gap * Math.cos(direction), other.z + gap * Math.sin(direction));
    }
  }
  offer(clamp(previous.x, limitX), clamp(previous.z, limitZ));
  return closest;
}

function shoveClear(ring: Point, collider: Collider, radius: number, limitX: number, limitZ: number, nx: number, nz: number): Point {
  const x = clamp(collider.x + nx * radius, limitX);
  const z = clamp(collider.z + nz * radius, limitZ);
  if (Math.hypot(x - collider.x, z - collider.z) >= radius - 0.0001) return { x, z };

  // A ring pinned against a wall can escape along it. Pick the nearest
  // intersection between a wall and the edge of the collider.
  let nearest: Point = { x, z };
  let bestDistance = Infinity;
  function offer(px: number, pz: number) {
    if (Math.abs(px) > limitX || Math.abs(pz) > limitZ) return;
    const distance = (px - ring.x) ** 2 + (pz - ring.z) ** 2;
    if (distance >= bestDistance) return;
    nearest = { x: px, z: pz };
    bestDistance = distance;
  }
  for (const side of [-1, 1]) {
    const wallX = side * limitX;
    const wallZ = side * limitZ;
    const acrossX = radius ** 2 - (wallX - collider.x) ** 2;
    if (acrossX >= 0) {
      const along = Math.sqrt(acrossX);
      offer(wallX, collider.z - along);
      offer(wallX, collider.z + along);
    }
    const acrossZ = radius ** 2 - (wallZ - collider.z) ** 2;
    if (acrossZ >= 0) {
      const along = Math.sqrt(acrossZ);
      offer(collider.x - along, wallZ);
      offer(collider.x + along, wallZ);
    }
  }
  return nearest;
}

export function createVexFloorRingTracer(fieldEdge: number) {
  const flatLimit = fieldEdge - vexRingRadius;
  const chassisFrames: ChassisPose[] = [];
  const frames: Collider[][] = [];
  let previous = colliderPositions(0, vexPose(0));
  for (let index = 0; index < frameCount; index += 1) {
    const time = index * step;
    const pose = vexPose(time);
    chassisFrames.push(pose);
    const positions = colliderPositions(time, pose);
    frames.push(positions.map((circle, id) => ({
      ...circle,
      vx: (circle.x - previous[id].x) / step,
      vz: (circle.z - previous[id].z) / step,
    })));
    previous = positions;
  }

  function firstChassisContact(x: number, z: number, until: number = vexHang.latch) {
    const lastFrame = Math.floor(Math.min(until, vexHang.latch) / step);
    for (let index = 1; index <= lastFrame; index += 1) {
      const pose = chassisFrames[index];
      const local = ringInRobotFrame(x, z, pose);
      if (Math.abs(local.x) >= chassisHalfLength + chassisClearance || Math.abs(local.z) >= chassisHalfWidth + chassisClearance) continue;
      const dx = local.x - clamp(local.x, chassisHalfLength);
      const dz = local.z - clamp(local.z, chassisHalfWidth);
      const length = Math.hypot(dx, dz);
      if (!length) continue;
      const cos = Math.cos(pose.yaw);
      const sin = Math.sin(pose.yaw);
      return { time: (index - 1) * step, dx: (dx * cos + dz * sin) / length, dz: (dz * cos - dx * sin) / length };
    }
  }

  // Sample the scripted replay once so pausing, restarting, and scrubbing
  // always show a ring at the same point in its slide.
  function trace(x: number, z: number, { start = 0, clearChassis: keepClear = false, stackBase, deflection, otherBlueRings = [] }: TraceOptions = {}) {
    let vx = 0;
    let vz = 0;
    let tilt = 0;
    let leanX = 0;
    let leanZ = 0;
    let deflected = 0;
    let firstShove: { time: number; dx: number; dz: number } | undefined;
    const path = new Float32Array(frameCount * 4);
    for (let index = 0; index < frameCount; index += 1) {
      const time = index * step;
      if (time > start) {
        const previousPosition = { x, z };
        let compression = 0;
        let pinX = leanX;
        let pinZ = leanZ;
        const flatX = clamp(x, flatLimit);
        const flatZ = clamp(z, flatLimit);
        for (const collider of frames[index]) {
          const dx = flatX - collider.x;
          const dz = flatZ - collider.z;
          const distance = Math.hypot(dx, dz);
          const radius = collider.radius + vexRingRadius;
          if (distance >= radius || distance === 0) continue;
          const clearX = collider.x + radius * dx / distance;
          const clearZ = collider.z + radius * dz / distance;
          const blocked = Math.hypot(clearX - clamp(clearX, flatLimit), clearZ - clamp(clearZ, flatLimit));
          if (blocked <= compression) continue;
          compression = blocked;
          pinX = dx / distance;
          pinZ = dz / distance;
        }
        // A pinned ring tips against the wall, reducing its footprint along
        // the shove. It flattens when enough room opens up again.
        const targetTilt = 1.32 * Math.min(1, compression / 0.09);
        if (compression > 0) {
          const follow = tilt < 0.01 ? 1 : 0.28;
          const nextX = leanX + (pinX - leanX) * follow;
          const nextZ = leanZ + (pinZ - leanZ) * follow;
          const length = Math.hypot(nextX, nextZ);
          leanX = length > 0 ? nextX / length : pinX;
          leanZ = length > 0 ? nextZ / length : pinZ;
        }
        tilt += (targetTilt - tilt) * (targetTilt > tilt ? 0.24 : 0.12);
        const tiltSin = Math.sin(tilt);
        const limitX = fieldEdge - projectedRingRadius(leanX * tiltSin);
        const limitZ = fieldEdge - projectedRingRadius(leanZ * tiltSin);
        if (deflection && deflected < 1) {
          const progress = Math.min(1, (time - start) / deflection.duration);
          const next = 1 - (1 - progress) ** 2;
          x += deflection.x * (next - deflected);
          z += deflection.z * (next - deflected);
          deflected = next;
        }
        x = clamp(x + vx * step, limitX);
        z = clamp(z + vz * step, limitZ);
        vx = Math.abs(x) === limitX && x * vx > 0 ? 0 : vx * carpetDrag;
        vz = Math.abs(z) === limitZ && z * vz > 0 ? 0 : vz * carpetDrag;
        for (const collider of frames[index]) {
          const dx = x - collider.x;
          const dz = z - collider.z;
          const distance = Math.hypot(dx, dz);
          if (distance >= collider.radius + vexRingRadius || distance === 0) continue;
          const nx = dx / distance;
          const nz = dz / distance;
          const radius = collider.radius + projectedRingRadius((nx * leanX + nz * leanZ) * tiltSin);
          if (distance >= radius) continue;
          const shove = shoveClear({ x, z }, collider, radius, limitX, limitZ, nx, nz);
          const shiftX = shove.x - x;
          const shiftZ = shove.z - z;
          const shift = Math.hypot(shiftX, shiftZ);
          const impulse = Math.max(0, (collider.vx - vx) * nx + (collider.vz - vz) * nz);
          if (shift > 0.0001) {
            // Only the incoming contact contributes velocity. Correction
            // along a wall does not store energy for a rebound.
            vx += 0.48 * impulse * nx;
            vz += 0.48 * impulse * nz;
            if (!firstShove && impulse > 0.02) firstShove = { time, dx: shiftX / shift, dz: shiftZ / shift };
            // When a goal squeezes a ring into a corner, slide it toward
            // the nearest opening over several frames.
            const fraction = Math.min(1, maxShoveStep / shift);
            x += shiftX * fraction;
            z += shiftZ * fraction;
          }
        }
        const speed = Math.hypot(vx, vz);
        if (speed > maxSlideSpeed) {
          vx *= maxSlideSpeed / speed;
          vz *= maxSlideSpeed / speed;
        }
        if (keepClear && time <= vexHang.latch) {
          ({ x, z } = clearChassis({ x, z }, chassisFrames[index], limitX, limitZ));
        }
        if (keepClear) {
          const chassis = time <= vexHang.latch ? chassisFrames[index] : null;
          const fall = deflection ? (time - start) / deflection.duration : 1;
          const blueObstacles = otherBlueRings.map((motion) => {
            const point = motion.at(time);
            const lean = Math.hypot(point.leanX, point.leanZ);
            const scale = lean > 0 ? Math.sin(lean) / lean : 1;
            return { x: point.x, z: point.z, normalX: point.leanX * scale, normalZ: point.leanZ * scale };
          });
          ({ x, z } = separateFromRings({ x, z }, previousPosition, [...redRingFrames[index], ...blueObstacles], limitX, limitZ,
            chassis, stackBase, fall, leanX * tiltSin, leanZ * tiltSin));
        }
      }
      path[index * 4] = x;
      path[index * 4 + 1] = z;
      path[index * 4 + 2] = tilt * leanX;
      path[index * 4 + 3] = tilt * leanZ;
    }
    return {
      firstShove,
      at(time: number): FloorRingPose {
        const frame = Math.max(0, Math.min(frameCount - 1, time / step));
        const before = Math.floor(frame);
        const after = Math.min(frameCount - 1, before + 1);
        const t = frame - before;
        const sample = (component: number) => path[before * 4 + component] * (1 - t) + path[after * 4 + component] * t;
        return { x: sample(0), z: sample(1), leanX: sample(2), leanZ: sample(3) };
      },
    };
  }

  const pickupTimes = new Map(vexRingTransfers.map(({ ring, pickup }) => [ring, pickup]));
  const looseRedRings = new Map(skillsRedRings.flatMap((point, index) =>
    point && !pickupTimes.has(index) ? [[index, trace(...point)] as const] : []));
  const redRingFrames = Array.from({ length: frameCount }, (_, frame) => {
    const time = frame * step;
    return skillsRedRings.flatMap((point, index) => {
      if (!point || time >= (pickupTimes.get(index) ?? Infinity)) return [];
      const moving = looseRedRings.get(index)?.at(time);
      return [{ redIndex: index, x: moving?.x ?? point[0], z: moving?.z ?? point[1] }];
    });
  });

  return { trace, firstChassisContact, looseRedRings };
}
