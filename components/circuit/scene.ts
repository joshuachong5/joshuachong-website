import * as THREE from "three";
import { buildChessPlaza } from "./chess-plaza";
import { buildHobbiesStop } from "./hobbies-stop";
import { buildManhattanSkyline } from "./manhattan-skyline";
import { buildMathPavilion } from "./math-pavilion";
import { buildResearchStop } from "./research-stop";
import { box, canvasPanel, paint, signPanel } from "./scene-primitives";
import { createVexFloorRingTracer, type FloorRingPose } from "./vex-floor-rings";
import { buildVexRobot } from "./vex-robot";
import { blueCornerRings, blueGoalRings, blueStackBases, goalDropDuration, goalFlipDuration, intakeDepth, skillsGoals, skillsRedRings, vexGoalPose, vexGoalRuns, vexHang, vexHangPitch, vexIntakeTime, vexPose, vexRingRadius, vexRingTransfers, vexRobotScale } from "./vex-run";
import silverstone from "@/data/silverstone-lines.json";
import { drawSlamDemo, slamColors, slamPlotHeight, slamPlotWidth } from "./slam-demo";
import { BACK_STRAIGHT_START, circuitStopIds, circuitStops, leadershipColumns, PIT_STRAIGHT_END, projectStations, RACING_LINE_OFFSET, TRACK_APRON_LEFT, TRACK_HALF_WIDTH, TRACK_LENGTH, TRACK_RUNOFF_END, TURN_TWO_START, trackPoint, type CircuitExhibitId, type CircuitStopId } from "./track";

const GARAGE_FRONT = 10.75;
const GARAGE_DEPTH = 11.1;
const GARAGE_WIDTH = 15.6;

// Clickable volumes extend around each stop while leaving the racing lane clear.
const stopRegions = {
  cmr: { left: 7.2, right: 24.5, length: 20, height: 6 },
  vex: { left: 7.2, right: 27, length: 20, height: 7 },
  chess: { left: -28, right: -7.5, length: 22, height: 6 },
  research: { left: 6.6, right: 20, length: 20, height: 4.8 },
  math: { left: 6.6, right: 18.5, length: 16, height: 4.5 },
  hobbies: { left: 7.2, right: 24, length: 20, height: 4.8 },
} satisfies Record<CircuitStopId, { left: number; right: number; length: number; height: number }>;

function ribbon(parent: THREE.Object3D, material: THREE.Material, from: number, to: number, left: number, right: number, height: number) {
  const sections = Math.ceil((to - from) / 1.8);
  const vertices: number[] = [];
  const triangles: number[] = [];

  for (let section = 0; section <= sections; section += 1) {
    const distance = from + (to - from) * section / sections;
    for (const offset of [left, right]) {
      const point = trackPoint(distance, offset);
      vertices.push(point.x, height, -point.y);
    }
    if (section === sections) break;
    const start = section * 2;
    triangles.push(start, start + 1, start + 2, start + 1, start + 3, start + 2);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(triangles);
  geometry.computeVertexNormals();
  parent.add(new THREE.Mesh(geometry, material));
}

function buildRoad(scene: THREE.Scene) {
  const end = TRACK_RUNOFF_END;
  const asphalt = paint(0x383f48);
  const apron = paint(0x696e6c);
  const concrete = paint(0xd9d4be);
  const white = paint(0xefeee2);
  const red = paint(0xa43e42);
  const guide = new THREE.MeshBasicMaterial({ color: 0x2589ed });
  const guideEdge = new THREE.MeshBasicMaterial({ color: 0x205a9d });

  box(scene, paint(0x414a51), [2500, 0.2, 1270], [0, -0.13, -40]);
  ribbon(scene, apron, -20, end, TRACK_APRON_LEFT, 9.7, 0);
  ribbon(scene, asphalt, -20, end, -TRACK_HALF_WIDTH, TRACK_HALF_WIDTH, 0.014);
  ribbon(scene, white, -20, end, -5.22, -5.11, 0.024);
  ribbon(scene, white, -20, end, 5.11, 5.22, 0.024);
  ribbon(scene, guideEdge, -20, end, RACING_LINE_OFFSET - 0.235, RACING_LINE_OFFSET + 0.235, 0.027);
  ribbon(scene, guide, -20, end, RACING_LINE_OFFSET - 0.145, RACING_LINE_OFFSET + 0.145, 0.029);
  for (const id of ["cmr", "vex"] as const) {
    box(scene, concrete, [16, 0.2, 25], [15.4, 0.02, -circuitStops[id].bay]);
  }

  for (const [from, to, left, right] of [
    [PIT_STRAIGHT_END - 12, TURN_TWO_START - 8, 5.24, 5.88],
    [TURN_TWO_START - 4, BACK_STRAIGHT_START + 6, -5.88, -5.24],
  ]) {
    for (let distance = from, strip = 0; distance < to; distance += 2.3, strip += 1) {
      ribbon(scene, strip % 2 === 0 ? red : white, distance, Math.min(to, distance + 2.3), left, right, 0.04);
    }
  }

  for (const [from, to] of [[3, PIT_STRAIGHT_END - 4], [BACK_STRAIGHT_START + 9, TRACK_LENGTH - 4]]) {
    for (let distance = from; distance < to; distance += 5) {
      ribbon(scene, white, distance, distance + 2.4, 6.44, 6.53, 0.038);
    }
  }

  for (const line of [9, TRACK_LENGTH - 4]) {
    for (let row = 0; row < 2; row += 1) {
      for (let column = row; column < 12; column += 2) {
        ribbon(scene, white, line + row * 0.44, line + (row + 1) * 0.44, -5.1 + column * 0.85, -4.25 + column * 0.85, 0.034);
      }
    }
  }

  const rail = paint(0x9a9fa0);
  const posts = paint(0x565e62);
  box(scene, rail, [0.18, 0.26, 114], [-7.2, 0.63, -40]);
  box(scene, rail, [0.18, 0.095, 114], [-7.2, 0.37, -40]);
  for (let distance = -15; distance < 98; distance += 5) {
    box(scene, posts, [0.14, 0.8, 0.14], [-7.3, 0.38, -distance]);
  }
}

function mountPanel<T extends THREE.Mesh>(parent: THREE.Group, panel: T, x: number, y: number): T {
  panel.position.set(x, y, 0);
  panel.rotation.y = -Math.PI / 2;
  parent.add(panel);
  return panel;
}

function trajectoryMonitor(anisotropy: number) {
  return canvasPanel(2.63, 1.39, (context, width, height) => {
    context.fillStyle = "#10232e";
    context.fillRect(0, 0, width, height);
    context.fillStyle = "#70bcff";
    context.fillRect(0, 0, width, 10);

    const lines = [
      { points: silverstone.centerline, color: "#9caeb9", dash: [5, 6] },
      { points: silverstone.minimumCurvature, color: "#70bcff", dash: [] },
    ];
    for (const { points, color, dash } of lines) {
      context.beginPath();
      points.forEach(([x, y], index) => {
        const plotX = width / 2 + (x - 42) * 3.85;
        const plotY = 302 - y * 3.85;
        if (index === 0) context.moveTo(plotX, plotY);
        else context.lineTo(plotX, plotY);
      });
      context.closePath();
      context.strokeStyle = color;
      context.lineWidth = 3;
      context.setLineDash(dash);
      context.stroke();
    }
  }, anisotropy);
}

function buildTrackModel(parent: THREE.Group) {
  const model = new THREE.Group();
  model.position.set(-1.03, 0, -0.53);
  model.scale.setScalar(0.92);
  parent.add(model);

  box(model, paint(0x283841), [2.42, 0.17, 3.64], [0, 0.125, 0]);
  box(model, paint(0x687e74), [2.34, 0.06, 3.56], [0, 0.23, 0]);

  const planPoint = ([x, y]: number[]) => new THREE.Vector2((y - 29) * 0.043, (42 - x) * 0.043);
  const outline = new THREE.Shape(silverstone.left.map(planPoint));
  outline.holes.push(new THREE.Path(silverstone.right.map(planPoint)));
  const asphalt = new THREE.Mesh(
    new THREE.ExtrudeGeometry(outline, { depth: 0.055, bevelEnabled: false, steps: 1 }),
    paint(0x313a41),
  );
  asphalt.rotation.x = -Math.PI / 2;
  asphalt.position.y = 0.26;
  model.add(asphalt);

  const racingLine = new THREE.CatmullRomCurve3(silverstone.minimumCurvature.map((point) => {
    const { x, y } = planPoint(point);
    return new THREE.Vector3(x, 0.33, -y);
  }), true);
  model.add(new THREE.Mesh(
    new THREE.TubeGeometry(racingLine, 160, 0.019, 6, true),
    new THREE.MeshBasicMaterial({ color: 0x70bcff, toneMapped: false }),
  ));

  const coneGeometry = new THREE.CylinderGeometry(0.009, 0.027, 0.08, 8);
  for (const [boundary, material] of [
    [silverstone.left, paint(0x79baf2)], [silverstone.right, paint(0xf4ad55)],
  ] as const) {
    boundary.slice(0, -1).forEach((point, index) => {
      if (index % 3 !== 0) return;
      const { x, y } = planPoint(point);
      const cone = new THREE.Mesh(coneGeometry, material);
      cone.position.set(x, 0.35, -y);
      model.add(cone);
    });
  }
}

const calibration = {
  width: 2.28,
  depth: 1.12,
  car: { across: -0.52, forward: -0.1, heading: -0.91 },
  cone: { across: 0.66, forward: 0.17 },
  carColor: "#72dfd0",
  coneColor: "#f3bd72",
};

function drawCalibrationMat(context: CanvasRenderingContext2D) {
  const { width, depth, car, cone } = calibration;
  context.fillStyle = "#213f49";
  context.fillRect(-width / 2, -depth / 2, width, depth);
  context.strokeStyle = "#526f77";
  context.lineWidth = 0.008;
  context.beginPath();
  for (let column = -5; column <= 5; column += 1) {
    context.moveTo(column * 0.2, -0.5);
    context.lineTo(column * 0.2, 0.5);
  }
  for (let row = -2; row <= 2; row += 1) {
    context.moveTo(-1.07, row * 0.2);
    context.lineTo(1.07, row * 0.2);
  }
  context.stroke();
  context.strokeStyle = "#89acb1";
  context.strokeRect(-1.07, -0.5, 2.14, 1);

  context.beginPath();
  context.setLineDash([0.055, 0.038]);
  context.moveTo(car.across, -car.forward);
  context.lineTo(cone.across, -cone.forward);
  context.stroke();
  context.setLineDash([]);
  context.strokeStyle = calibration.coneColor;
  context.lineWidth = 0.014;
  context.beginPath();
  context.arc(cone.across, -cone.forward, 0.19, 0, Math.PI * 2);
  context.stroke();
}

function localizationMonitor(anisotropy: number) {
  return canvasPanel(2.53, 1.18, (context, width, height) => {
    context.fillStyle = "#10232e";
    context.fillRect(0, 0, width, height);
    context.fillStyle = calibration.carColor;
    context.fillRect(0, 0, width, 10);

    const { car, cone } = calibration;
    const scale = Math.min(width * 0.78 / calibration.width, height * 0.66 / calibration.depth);
    context.save();
    context.translate(width / 2, height * 0.62);
    context.scale(scale, scale);
    drawCalibrationMat(context);

    context.save();
    context.translate(car.across, -car.forward);
    context.rotate(-(Math.PI / 2 + car.heading));
    context.fillStyle = "#121a23";
    for (const across of [-0.14, 0.14]) {
      context.fillRect(-0.23, across - 0.047, 0.13, 0.094);
      context.fillRect(0.12, across - 0.047, 0.13, 0.094);
    }
    context.fillStyle = calibration.carColor;
    context.fillRect(-0.23, -0.085, 0.48, 0.17);
    context.fillRect(0.23, -0.18, 0.07, 0.36);
    context.fillRect(-0.27, -0.14, 0.07, 0.28);
    context.fillStyle = "#233541";
    context.fillRect(-0.105, -0.058, 0.16, 0.116);
    context.restore();

    context.fillStyle = "#121a23";
    context.fillRect(cone.across - 0.12, -cone.forward - 0.12, 0.24, 0.24);
    context.fillStyle = calibration.coneColor;
    context.beginPath();
    context.arc(cone.across, -cone.forward, 0.1, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }, anisotropy);
}

function buildLocalizationEquipment(station: THREE.Group) {
  const rubber = paint(0x22292e);
  const aluminum = paint(0xaebdc3, 0.45);

  const lidar = new THREE.Group();
  lidar.position.set(-0.34, 1.175, -0.42);
  lidar.rotation.y = -Math.PI / 6;
  station.add(lidar);

  const height = 0.255;
  const halfWidth = 0.37;
  const frontRake = 0.043;
  const lensSegments = 20;
  const frontEdge = Array.from({ length: lensSegments + 1 }, (_, index) => {
    const across = 2 * index / lensSegments - 1;
    return new THREE.Vector2(-0.28 + 0.075 * across * across, across * halfWidth);
  });
  const footprint = new THREE.Shape([
    ...frontEdge,
    new THREE.Vector2(0.24, halfWidth),
    new THREE.Vector2(0.24, -halfWidth),
  ]);
  const shell = new THREE.ExtrudeGeometry(footprint, { depth: height, bevelEnabled: false });
  const shellVertices = shell.getAttribute("position");
  for (let index = 0; index < shellVertices.count; index += 1) {
    const x = shellVertices.getX(index);
    const depth = shellVertices.getZ(index);
    if (x < 0) shellVertices.setX(index, x - frontRake * depth / height);
  }
  shell.computeVertexNormals();
  shell.rotateX(Math.PI / 2);
  shell.translate(0, height, 0);
  lidar.add(new THREE.Mesh(shell, [paint(0x858b8d, 0.46), paint(0x373d42, 0.52)]));

  const lensVertices: number[] = [];
  const lensTriangles: number[] = [];
  frontEdge.forEach(({ x, y: z }, index) => {
    // The smoked window follows the curved nose and leans back toward the lid.
    lensVertices.push(x - frontRake - 0.005, 0.005, z, x - 0.005, height - 0.006, z);
    if (index === lensSegments) return;
    const vertex = index * 2;
    lensTriangles.push(vertex, vertex + 2, vertex + 1, vertex + 1, vertex + 2, vertex + 3);
  });
  const lens = new THREE.BufferGeometry();
  lens.setAttribute("position", new THREE.Float32BufferAttribute(lensVertices, 3));
  lens.setIndex(lensTriangles);
  lens.computeVertexNormals();
  lidar.add(new THREE.Mesh(lens, new THREE.MeshPhysicalMaterial({
    color: 0x111417,
    roughness: 0.22,
    clearcoat: 0.7,
  })));
  box(lidar, rubber, [0.085, 0.16, 0.035], [0.157, 0.088, halfWidth]);

  const gps = new THREE.Group();
  gps.position.set(-0.44, 1.175, 0.87);
  station.add(gps);
  const antennaBase = new THREE.Mesh(new THREE.CylinderGeometry(0.183, 0.19, 0.034, 32), rubber);
  antennaBase.position.y = 0.017;
  const antennaProfile = [
    [0, 0.034], [0.176, 0.034], [0.176, 0.065], [0.159, 0.103],
    [0.126, 0.123], [0.07, 0.132], [0, 0.132],
  ].map(([radius, height]) => new THREE.Vector2(radius, height));
  const antennaCover = new THREE.Mesh(new THREE.LatheGeometry(antennaProfile, 32), paint(0xe4e6df, 0.56));
  gps.add(antennaBase, antennaCover);

  const coax = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.17, 0.024, 0),
    new THREE.Vector3(0.25, 0.016, -0.022),
    new THREE.Vector3(0.33, 0.016, -0.1),
    new THREE.Vector3(0.32, 0.016, -0.25),
    new THREE.Vector3(0.19, 0.016, -0.29),
    new THREE.Vector3(0.125, 0.016, -0.24),
  ]);
  gps.add(new THREE.Mesh(new THREE.TubeGeometry(coax, 20, 0.012, 6), rubber));
  const connector = new THREE.Mesh(new THREE.CylinderGeometry(0.023, 0.023, 0.065, 12), aluminum);
  connector.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), coax.getTangent(1));
  connector.position.copy(coax.getPoint(1));
  gps.add(connector);
}

function buildSlamEquipment(station: THREE.Group, coneGeometry: THREE.CylinderGeometry, coneMaterial: THREE.Material) {
  const rubber = paint(0x252e33);
  const hardware = paint(0x929e9d, 0.48);

  const stack = new THREE.Group();
  stack.position.set(-2.08, 0.04, 0.72);
  station.add(stack);
  for (const height of [0.04, 0.13, 0.22]) {
    box(stack, rubber, [0.46, 0.055, 0.46], [0, height, 0]);
    const cone = new THREE.Mesh(coneGeometry, coneMaterial);
    cone.scale.setScalar(0.8);
    cone.position.y = height + 0.235;
    stack.add(cone);
  }
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.084, 0.105, 0.06, 12), paint(0xefe1c8));
  collar.position.y = 0.52;
  stack.add(collar);

  const equipmentCase = new THREE.Group();
  equipmentCase.position.set(-1.36, 0.04, -0.37);
  equipmentCase.rotation.y = -0.12;
  station.add(equipmentCase);
  const shell = paint(0x3a4e58);
  box(equipmentCase, shell, [0.85, 0.39, 1.13], [0, 0.225, 0]);
  box(equipmentCase, rubber, [0.89, 0.045, 1.17], [0, 0.42, 0]);
  box(equipmentCase, shell, [0.91, 0.12, 1.19], [0, 0.485, 0]);
  for (const side of [-1, 1]) {
    box(equipmentCase, rubber, [0.53, 0.06, 0.15], [0, 0.03, side * 0.4]);
    box(equipmentCase, hardware, [0.035, 0.14, 0.1], [-0.46, 0.415, side * 0.41]);
    box(equipmentCase, rubber, [0.10, 0.065, 0.065], [-0.47, 0.29, side * 0.16]);
  }
  box(equipmentCase, rubber, [0.065, 0.065, 0.34], [-0.53, 0.29, 0]);

  const rig = new THREE.Group();
  rig.position.set(-1.29, 0.04, 1.51);
  station.add(rig);
  const hub = new THREE.Vector3(0, 0.82, 0);
  const up = new THREE.Vector3(0, 1, 0);
  const spread = 0.39;
  const legGeometry = new THREE.CylinderGeometry(0.035, 0.043, Math.hypot(spread, hub.y - 0.04), 8);
  for (const angle of [Math.PI, Math.PI / 3, -Math.PI / 3]) {
    const foot = new THREE.Vector3(Math.cos(angle) * spread, 0.04, Math.sin(angle) * spread);
    const leg = new THREE.Mesh(legGeometry, hardware);
    leg.position.copy(foot).lerp(hub, 0.5);
    leg.quaternion.setFromUnitVectors(up, hub.clone().sub(foot).normalize());
    rig.add(leg);
    box(rig, rubber, [0.11, 0.055, 0.105], [foot.x, 0.028, foot.z]);
  }
  box(rig, rubber, [0.19, 0.18, 0.19], [0, 0.86, 0]);
  box(rig, hardware, [0.36, 0.055, 0.38], [0, 0.97, 0]);
  const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.19, 0.22, 16), rubber);
  housing.position.y = 1.1;
  rig.add(housing);
  const window = new THREE.Mesh(
    new THREE.CylinderGeometry(0.19, 0.19, 0.073, 16),
    paint(0x365e6d, 0.32),
  );
  window.position.y = 1.12;
  rig.add(window);
  box(rig, paint(0x76cbbf), [0.013, 0.025, 0.055], [-0.18, 1.04, 0]);
}

function slamBoard(anisotropy: number) {
  return canvasPanel(2.53, 2.21, (context, width, height) => {
    context.fillStyle = "#10232e";
    context.fillRect(0, 0, width, height);
    context.fillStyle = slamColors.observation;
    context.fillRect(0, 0, width, 8);

    const scale = width * 0.94 / slamPlotWidth;
    context.translate(width * 0.03, height * 0.22);
    context.scale(scale, scale);
    context.fillStyle = "#172b37";
    context.fillRect(0, 0, slamPlotWidth, slamPlotHeight);
    context.beginPath();
    context.rect(0, 0, slamPlotWidth, slamPlotHeight);
    context.clip();
    drawSlamDemo(context, "observe", { showLabels: false });
  }, anisotropy);
}

function leadershipBoard() {
  return canvasPanel(2.53, 2.21, (context, width, height) => {
    context.scale(width / 400, height / 320);
    context.fillStyle = "#e5e1d5";
    context.fillRect(0, 0, 400, 320);
    context.fillStyle = "#773f43";
    context.fillRect(0, 0, 400, 57);

    leadershipColumns.forEach(({ accent }, index) => {
      const x = 16 + index * 128;
      context.fillStyle = "#cecac0";
      context.fillRect(x, 81, 112, 211);
      context.fillStyle = accent;
      context.fillRect(x + 12, 132, 88, 120);
    });
  });
}

function buildLeadershipBench(station: THREE.Group) {
  const casing = paint(0x35434d, 0.46);
  const trim = paint(0x263037);
  const keys = paint(0x171f26);

  const laptop = new THREE.Group();
  laptop.position.set(0.14, 1.19, -0.73);
  laptop.rotation.y = 0.21;
  station.add(laptop);
  box(laptop, casing, [0.52, 0.055, 0.78], [0, 0.03, 0]);
  box(laptop, keys, [0.23, 0.01, 0.61], [0.045, 0.062, 0]);
  box(laptop, trim, [0.13, 0.008, 0.22], [-0.16, 0.06, 0]);

  const lid = new THREE.Group();
  lid.position.set(0.24, 0.054, 0);
  lid.rotation.z = 0.35;
  laptop.add(lid);
  box(lid, casing, [0.048, 0.44, 0.78], [0, 0.22, 0]);
  const display = canvasPanel(0.72, 0.38, (context, width, height) => {
    context.fillStyle = "#172b3a";
    context.fillRect(0, 0, width, height);
    context.fillStyle = "#405b6c";
    context.fillRect(width * 0.06, height * 0.12, width * 0.18, height * 0.76);
    for (const [row, length] of [0.55, 0.36, 0.48].entries()) {
      context.fillStyle = row === 0 ? "#83bdcd" : "#668496";
      context.fillRect(width * 0.31, height * (0.22 + row * 0.2), width * length, height * 0.065);
    }
  });
  mountPanel(lid, display, -0.025, 0.22);

  const tray = new THREE.Group();
  tray.position.set(0.16, 1.233, 0.58);
  tray.rotation.y = -0.12;
  tray.rotation.z = 0.22;
  station.add(tray);
  box(station, trim, [0.11, 0.08, 0.66], [0.28, 1.23, 0.58]);
  box(tray, trim, [0.38, 0.036, 0.76], [0, 0.018, 0]);
  for (const side of [-1, 1]) {
    box(tray, casing, [0.38, 0.055, 0.036], [0, 0.044, side * 0.36]);
    box(tray, casing, [0.03, 0.055, 0.69], [side * 0.17, 0.044, 0]);
  }
  leadershipColumns.forEach(({ accent }, index) => {
    const height = 0.037 + index * 0.016;
    const stack = box(tray, paint(new THREE.Color(accent).getHex()), [0.24, height, 0.17], [0, 0.036 + height / 2, (index - 1) * 0.22]);
    stack.rotation.y = (index - 1) * 0.13;
  });

  const stool = new THREE.Group();
  stool.position.set(-0.46, 0.04, -1.43);
  stool.rotation.y = Math.atan2(stool.position.z - laptop.position.z, laptop.position.x - stool.position.x);
  station.add(stool);

  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.053, 0.46, 10), casing);
  post.position.y = 0.34;
  stool.add(post);
  const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.255, 0.095, 16), paint(0x704345));
  seat.scale.z = 0.86;
  seat.position.y = 0.6;
  stool.add(seat);

  const casterWheel = new THREE.CylinderGeometry(0.046, 0.046, 0.04, 10);
  for (let spoke = 0; spoke < 5; spoke += 1) {
    const caster = new THREE.Group();
    caster.rotation.y = spoke * Math.PI * 2 / 5;
    stool.add(caster);
    box(caster, trim, [0.28, 0.045, 0.044], [0.137, 0.112, 0]);
    box(caster, casing, [0.055, 0.05, 0.053], [0.267, 0.084, 0]);
    const wheel = new THREE.Mesh(casterWheel, keys);
    wheel.rotation.x = Math.PI / 2;
    wheel.position.set(0.278, 0.046, 0);
    caster.add(wheel);
  }
}

type StationId = (typeof projectStations)[number]["id"];
type StationPanel = ReturnType<typeof canvasPanel>;

function attachStationTitle(panel: StationPanel, project: (typeof projectStations)[number], anisotropy: number) {
  const { width, height } = panel.geometry.parameters;
  const isBoard = project.id === "slam" || project.id === "technical-leadership";
  const title = canvasPanel(width, height, (context, w, h) => {
    context.fillStyle = "#eef7fe";
    context.font = `750 ${w * 0.079}px sans-serif`;
    context.textAlign = isBoard ? "left" : "center";
    context.textBaseline = "middle";
    context.fillText(project.sign.join(" "), w * (isBoard ? 0.045 : 0.5), h * (isBoard ? 0.09 : 0.15), w * 0.91);

    if (project.id === "technical-leadership") {
      context.fillStyle = "#362e2d";
      leadershipColumns.forEach(({ label, card }, index) => {
        const left = w * (0.07 + index * 0.32);
        context.textAlign = "left";
        context.font = `700 ${w * 0.05}px sans-serif`;
        context.fillText(label, left, h * 0.33);
        context.textAlign = "center";
        context.font = `700 ${w * 0.041}px sans-serif`;
        card.forEach((line, row) => context.fillText(line, left + w * 0.11, h * (0.6 + (row - 0.5) * 0.055)));
      });
    }
  }, anisotropy);
  title.material.transparent = true;
  title.material.depthWrite = false;
  title.position.z = 0.003;
  panel.add(title);
  return title;
}

function buildGarageWheelStack(garage: THREE.Group) {
  const rubber = paint(0x22292e);
  const aluminum = paint(0xaebdc3, 0.45);

  const wheelStack = new THREE.Group();
  wheelStack.position.set(1.24, -0.02, GARAGE_WIDTH / 2 + 0.56);
  garage.add(wheelStack);
  const tireHeight = 0.202;
  const tireCount = 4;
  const tireProfile = [
    [0.205, 0], [0.278, 0.007], [0.311, 0.03],
    [0.323, 0.062], [0.323, 0.14], [0.311, 0.172],
    [0.278, 0.195], [0.205, tireHeight], [0.205, 0],
  ].map(([radius, height]) => new THREE.Vector2(radius, height));
  const tireGeometry = new THREE.LatheGeometry(tireProfile, 36);
  const rimGeometry = new THREE.RingGeometry(0.178, 0.211, 36);
  const hubGeometry = new THREE.CylinderGeometry(0.063, 0.063, 0.03, 16);
  for (let index = 0; index < tireCount; index += 1) {
    const height = index * tireHeight;
    const tire = new THREE.Mesh(tireGeometry, rubber);
    tire.position.y = height;
    wheelStack.add(tire);
    const rim = new THREE.Mesh(rimGeometry, aluminum);
    rim.rotation.x = -Math.PI / 2;
    rim.position.y = height + 0.188;
    wheelStack.add(rim);
  }
  const topTireY = (tireCount - 1) * tireHeight;
  const hub = new THREE.Mesh(hubGeometry, aluminum);
  hub.position.y = topTireY + 0.164;
  wheelStack.add(hub);
  for (let spoke = 0; spoke < 6; spoke += 1) {
    const angle = spoke * Math.PI / 3;
    const bar = box(wheelStack, aluminum, [0.145, 0.032, 0.033], [0.114 * Math.cos(angle), topTireY + 0.161, -0.114 * Math.sin(angle)]);
    bar.rotation.y = angle;
  }
}

function buildGarageServiceTools(garage: THREE.Group, raceRed: THREE.Material) {
  const steel = paint(0x3b454b, 0.53);
  const aluminum = paint(0xb1bfc3, 0.39);
  const rubber = paint(0x252b30);
  const wallOffset = GARAGE_WIDTH / 2 + 0.52;

  const toolbox = new THREE.Group();
  toolbox.position.set(2.43, -0.02, wallOffset);
  garage.add(toolbox);
  box(toolbox, raceRed, [1.04, 0.64, 0.53], [0, 0.465, 0]);
  box(toolbox, steel, [1.07, 0.06, 0.55], [0, 0.15, 0]);
  box(toolbox, rubber, [1.08, 0.045, 0.56], [0, 0.805, 0]);
  box(toolbox, steel, [0.96, 0.57, 0.037], [0, 0.473, 0.269]);
  for (const height of [0.294, 0.473, 0.652]) {
    box(toolbox, raceRed, [0.925, 0.157, 0.036], [0, height, 0.294]);
    box(toolbox, aluminum, [0.59, 0.026, 0.041], [0, height + 0.032, 0.32]);
  }

  const caster = new THREE.CylinderGeometry(0.067, 0.067, 0.044, 12);
  for (const x of [-0.415, 0.415]) {
    for (const z of [-0.19, 0.19]) {
      const wheel = new THREE.Mesh(caster, rubber);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(x, 0.067, z);
      toolbox.add(wheel);
      box(toolbox, steel, [0.07, 0.083, 0.06], [x, 0.115, z]);
    }
  }

  const jack = new THREE.Group();
  jack.position.set(3.65, -0.02, wallOffset);
  garage.add(jack);
  for (const z of [-0.13, 0.13]) {
    box(jack, steel, [0.92, 0.085, 0.071], [0, 0.091, z]);
  }
  box(jack, steel, [0.2, 0.08, 0.29], [0.33, 0.094, 0]);
  box(jack, raceRed, [0.57, 0.065, 0.13], [-0.075, 0.134, 0]).rotation.z = -0.15;
  const saddle = new THREE.Mesh(new THREE.CylinderGeometry(0.083, 0.069, 0.037, 16), aluminum);
  saddle.position.set(-0.345, 0.194, 0);
  jack.add(saddle);

  const jackWheel = new THREE.CylinderGeometry(0.055, 0.055, 0.044, 12);
  for (const x of [-0.36, 0.355]) {
    for (const z of [-0.177, 0.177]) {
      const wheel = new THREE.Mesh(jackWheel, rubber);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(x, 0.055, z);
      jack.add(wheel);
    }
  }

  const handleBase = new THREE.Vector3(0.29, 0.14, 0);
  const handleTip = new THREE.Vector3(0.98, 0.73, 0);
  const handleDirection = handleTip.clone().sub(handleBase);
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, handleDirection.length(), 12), aluminum);
  handle.position.copy(handleBase).lerp(handleTip, 0.5);
  handle.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), handleDirection.normalize());
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.033, 0.033, 0.19, 12), rubber);
  grip.position.copy(handleTip).addScaledVector(handleDirection, -0.095);
  grip.quaternion.copy(handle.quaternion);
  jack.add(handle, grip);
}

function buildGarageConeStacks(garage: THREE.Group, coneGeometry: THREE.CylinderGeometry) {
  const conesPerStack = 14;
  const { height: coneHeight, radiusBottom, radiusTop, radialSegments } = coneGeometry.parameters;
  const stripeBottom = 0.45;
  const stripeTop = 0.7;
  const stripeGeometry = new THREE.CylinderGeometry(
    THREE.MathUtils.lerp(radiusBottom, radiusTop, stripeTop) + 0.001,
    THREE.MathUtils.lerp(radiusBottom, radiusTop, stripeBottom) + 0.001,
    coneHeight * (stripeTop - stripeBottom),
    radialSegments,
    1,
    true,
  );
  stripeGeometry.translate(0, coneHeight * ((stripeBottom + stripeTop) / 2 - 0.5), 0);

  const stacks = [
    { x: 5.0, color: 0xf5c52d, stripeColor: 0x15191c },
    { x: 5.65, color: 0x2483e1, stripeColor: 0xf2f4f5 },
  ];
  for (const { x, color, stripeColor } of stacks) {
    const stack = new THREE.Group();
    stack.position.set(x, -0.02, GARAGE_WIDTH / 2 + 0.52);
    garage.add(stack);

    const coneMaterial = paint(color);
    const stripeMaterial = paint(stripeColor);
    for (let index = 0; index < conesPerStack; index += 1) {
      const height = index * 0.087;
      box(stack, coneMaterial, [0.44, 0.043, 0.44], [0, height + 0.022, 0]);
      const cone = new THREE.Mesh(coneGeometry, coneMaterial);
      cone.add(new THREE.Mesh(stripeGeometry, stripeMaterial));
      cone.scale.setScalar(0.85);
      cone.position.y = height + 0.25;
      stack.add(cone);
    }
  }
}

function buildGarageFrontage(garage: THREE.Group, raceRed: THREE.Material) {
  const steel = paint(0x38434b, 0.56);
  const plinth = paint(0x807d73);
  const panels = [paint(0x8c9aa0, 0.62), paint(0x96a3a8, 0.65), paint(0x859398, 0.64)];
  const joints = paint(0x9b978b);
  const bayPaint = paint(0xe0cdb0);
  const reflector = paint(0xf2dfb6, 0.4);
  const halfWidth = GARAGE_WIDTH / 2;
  const panelStep = GARAGE_DEPTH / 6;
  const bollardGeometry = new THREE.CylinderGeometry(0.115, 0.14, 0.78, 12);
  const bandGeometry = new THREE.CylinderGeometry(0.118, 0.123, 0.11, 12);

  for (const side of [-1, 1]) {
    // The gaps between the steel panels reveal the recessed backing.
    box(garage, steel, [GARAGE_DEPTH, 2.57, 0.065], [GARAGE_DEPTH / 2, 2.19, side * (halfWidth + 0.025)]);
    for (let panel = 0; panel < 6; panel += 1) {
      const x = (panel + 0.5) * panelStep;
      box(garage, panels[panel % panels.length], [panelStep - 0.055, 2.48, 0.075], [x, 2.18, side * (halfWidth + 0.085)]);
    }
    box(garage, plinth, [GARAGE_DEPTH + 0.17, 0.86, 0.16], [GARAGE_DEPTH / 2, 0.42, side * (halfWidth + 0.06)]);
    box(garage, steel, [GARAGE_DEPTH + 0.18, 0.075, 0.18], [GARAGE_DEPTH / 2, 0.88, side * (halfWidth + 0.06)]);
    box(garage, steel, [0.23, 3.48, 0.23], [0.02, 1.74, side * (halfWidth + 0.05)]);
    box(garage, raceRed, [GARAGE_DEPTH + 1.42, 0.085, 0.19], [5.27, 3.49, side * (halfWidth + 0.07)]);

    box(garage, steel, [0.24, 3.34, 0.25], [-0.49, 1.67, side * 6.37]);
    const bollard = new THREE.Mesh(bollardGeometry, steel);
    bollard.position.set(-1.48, 0.37, side * 6.52);
    const band = new THREE.Mesh(bandGeometry, reflector);
    band.position.set(-1.48, 0.65, side * 6.52);
    garage.add(bollard, band);
    box(garage, steel, [0.34, 0.045, 0.34], [-1.48, 0.005, side * 6.52]);

    // The bay outline starts at the shoulder and leads into the recess.
    box(garage, bayPaint, [3.99, 0.007, 0.09], [-1.31, -0.015, side * 5.98]);
    box(garage, bayPaint, [0.09, 0.007, 0.9], [-3.26, -0.015, side * 5.57]);
    box(garage, joints, [15.8, 0.004, 0.028], [4.65, -0.017, side * 8.8]);
  }

  box(garage, joints, [0.027, 0.004, 24.8], [-2.39, -0.017, 0]);
  box(garage, steel, [0.23, 0.23, 13.0], [-0.49, 3.34, 0]);
  const strip = new THREE.MeshBasicMaterial({ color: 0xffddaa, toneMapped: false });
  box(garage, strip, [0.11, 0.034, 9.9], [-0.25, 3.29, 0]);
  const thresholdLight = new THREE.PointLight(0xffd3a0, 17, 5);
  thresholdLight.position.set(-0.42, 3.16, 0);
  garage.add(thresholdLight);
}

function buildGarage(scene: THREE.Scene, signAnisotropy: number) {
  const wall = paint(0xaab2b1);
  const roof = paint(0x434e58);
  const columns = paint(0xd8dace);
  const fascia = paint(0x242d35);
  const raceRed = paint(0xb7333e);
  const doorPaint = paint(0x313a42, 0.57);
  const slat = paint(0x46535d, 0.52);
  const doorTrack = paint(0x303840);
  const amber = new THREE.MeshBasicMaterial({ color: 0xf7b957 });
  const concrete = paint(0x858981);
  const innerWall = paint(0x9aa4aa);
  const wallBase = paint(0x505c63);
  const ceiling = new THREE.MeshStandardMaterial({ color: 0x68717a, emissive: 0x48434a, emissiveIntensity: 0.5 });
  const ceilingLight = new THREE.MeshBasicMaterial({ color: 0xffe3bd, toneMapped: false });
  const coneMaterial = paint(0xf48242);
  const floorTeal = paint(0x589c96);
  const coneGeometry = new THREE.CylinderGeometry(0.048, 0.23, 0.55, 12);
  const garage = new THREE.Group();
  garage.name = "cmr-garage";
  garage.position.set(GARAGE_FRONT, 0.14, -circuitStops.cmr.bay);
  scene.add(garage);

  const interior = new THREE.Group();
  interior.name = "interior";
  garage.add(interior);
  box(garage, roof, [12.9, 0.27, GARAGE_WIDTH + 0.8], [5.4, 4.59, 0]);
  box(garage, fascia, [0.65, 1.16, GARAGE_WIDTH + 0.48], [-0.66, 4.03, 0]);
  box(garage, raceRed, [0.08, 0.085, GARAGE_WIDTH + 0.48], [-1.02, 3.49, 0]);
  buildGarageFrontage(garage, raceRed);
  buildGarageWheelStack(garage);
  buildGarageServiceTools(garage, raceRed);
  buildGarageConeStacks(garage, coneGeometry);
  box(interior, concrete, [GARAGE_DEPTH + 0.2, 0.08, GARAGE_WIDTH], [GARAGE_DEPTH / 2, 0, 0]);
  box(interior, innerWall, [0.25, 4.05, GARAGE_WIDTH], [GARAGE_DEPTH, 2.02, 0]);
  box(interior, wallBase, [0.025, 0.55, 12.8], [GARAGE_DEPTH - 0.14, 0.31, 0]);
  box(interior, ceiling, [GARAGE_DEPTH, 0.16, 13.13], [GARAGE_DEPTH / 2, 3.99, 0]);
  for (const side of [-1, 1]) {
    box(garage, wall, [GARAGE_DEPTH, 4.05, 1.45], [GARAGE_DEPTH / 2, 2.02, side * 7.075]);
    box(garage, fascia, [GARAGE_DEPTH + 0.78, 0.56, 0.19], [5.24, 4.27, side * 7.8]);
    box(interior, wallBase, [GARAGE_DEPTH, 0.55, 0.025], [GARAGE_DEPTH / 2, 0.31, side * 6.34]);
    box(garage, wall, [0.64, 4.15, 1.55], [0.36, 2.05, side * 7.025]);
    box(garage, columns, [2.2, 3.43, 0.42], [0.47, 1.7, side * 6.4]);
    box(garage, doorTrack, [0.22, 3.31, 0.13], [1.37, 1.69, side * 6.22]);
    box(garage, amber, [0.09, 0.72, 0.095], [-0.66, 0.84, side * 6.4]);

    const cone = new THREE.Mesh(coneGeometry, coneMaterial);
    cone.position.set(-3.15, 0.27, side * 6.5);
    garage.add(cone);
  }
  box(garage, doorTrack, [2.02, 0.19, 12.84], [0.42, 3.43, 0]);
  box(garage, doorTrack, [0.15, 0.024, 12.56], [1.32, 0.046, 0]);

  const door = new THREE.Group();
  door.position.set(1.36, 3.3, 0);
  garage.add(door);
  box(door, doorPaint, [0.14, 3.23, 12.46], [0.11, -1.61, 0]);
  for (let row = 0; row < 13; row += 1) {
    box(door, slat, [0.055, 0.072, 12.3], [0.026, -3 + row * 0.238, 0]);
  }
  box(door, doorTrack, [0.14, 0.11, 12.44], [0.068, -3.14, 0]);

  const screens = {
    "trajectory-optimization": trajectoryMonitor(signAnisotropy),
    localization: localizationMonitor(signAnisotropy),
    slam: slamBoard(signAnisotropy),
    "technical-leadership": leadershipBoard(),
  };
  const titles = new Map<StationId, StationPanel>();
  // Positions are measured from the entrance, with positive z to the visitor's right.
  const stationLayout = {
    "trajectory-optimization": { depth: 5, offset: 0.9, angle: -0.12 },
    localization: { depth: 6.3, offset: -3.9, angle: 0.34 },
    slam: { depth: 8.65, offset: 4.55, angle: -0.35 },
    "technical-leadership": { depth: GARAGE_DEPTH - 0.79, offset: -1.8, angle: 0 },
  };
  projectStations.forEach((project) => {
    const { depth, offset, angle } = stationLayout[project.id];
    const station = new THREE.Group();
    const panel = screens[project.id];
    titles.set(project.id, attachStationTitle(panel, project, signAnisotropy));
    station.name = project.id;
    station.position.set(depth, 0, offset);
    station.rotation.y = angle;
    interior.add(station);

    const lightOffset = project.id === "technical-leadership" ? 0.23 : 0;
    box(station, fascia, [0.32, 0.12, 2.17], [-1.06, 3.82, lightOffset]);
    box(station, ceilingLight, [0.22, 0.055, 2.01], [-1.06, 3.746, lightOffset]);
    const workLight = new THREE.PointLight(0xffce99, 20, 5.8);
    workLight.position.set(-1.06, 3.64, lightOffset);
    station.add(workLight);
    if (project.id === "trajectory-optimization") {
      buildTrackModel(station);
      for (const side of [-1, 1]) {
        box(station, fascia, [0.45, 0.68, 0.26], [0.34, 0.46, side * 0.87]);
      }
      box(station, roof, [0.83, 0.13, 2.35], [0.13, 0.69, 0]);
      box(station, fascia, [0.18, 1.21, 2.23], [0.25, 1.33, 0]);
      const screen = mountPanel(station, panel, 0.15, 1.33);
      screen.scale.setScalar(0.81);
    } else if (project.id === "localization") {
      box(station, floorTeal, [0.065, 0.013, 2.75], [-1.58, 0.048, 0]);
      for (const side of [-1, 1]) {
        box(station, floorTeal, [1.8, 0.013, 0.065], [-0.71, 0.048, side * 1.35]);
        for (const depth of [-0.65, 0.27]) {
          box(station, doorTrack, [0.15, 1.045, 0.15], [depth, 0.5625, side * 0.98]);
        }
      }
      box(station, roof, [1.38, 0.11, 2.55], [-0.19, 1.12, 0]);
      box(station, fascia, [0.16, 1.28, 2.63], [0.4, 2.2, 0]);
      mountPanel(station, panel, 0.31, 2.2);
      buildLocalizationEquipment(station);
    } else if (project.id === "slam") {
      panel.scale.y = 2.06 / 2.21;
      box(station, slat, [0.13, 2.17, 2.64], [0.12, 2.33, 0]);
      mountPanel(station, panel, 0.04, 2.33);
      for (const side of [-1, 1]) {
        box(station, doorTrack, [0.14, 1.45, 0.15], [0.12, 0.78, side * 1.02]);
        box(station, doorTrack, [0.85, 0.07, 0.19], [0.04, 0.075, side * 1.02]);
      }
      buildSlamEquipment(station, coneGeometry, coneMaterial);
    } else {
      const boardY = 2.81;
      panel.scale.set(1.32, 0.83, 1);
      box(station, raceRed, [0.12, 1.94, 3.45], [0.6, boardY, 0]);
      mountPanel(station, panel, 0.53, boardY);
      box(station, roof, [0.92, 0.12, 3.66], [0.27, 1.13, 0]);
      box(station, wallBase, [0.75, 1, 3.38], [0.33, 0.54, 0]);
      for (const offset of [-0.82, 0.82]) {
        for (const height of [0.26, 0.55, 0.84]) {
          box(station, slat, [0.05, 0.25, 1.56], [-0.067, height, offset]);
          box(station, fascia, [0.065, 0.047, 0.34], [-0.119, height + 0.035, offset]);
        }
      }
      buildLeadershipBench(station);
    }
  });

  return { door, screens, titles };
}

function buildVexCompetition(scene: THREE.Scene, anisotropy: number) {
  const pavilion = new THREE.Group();
  pavilion.position.set(GARAGE_FRONT, 0.14, -circuitStops.vex.bay);
  scene.add(pavilion);

  const frame = paint(0x354455);
  const apron = paint(0x687882);
  const silver = paint(0x9eacb5, 0.54);
  const red = paint(0xca394c, 0.57);
  const blue = paint(0x267fc6, 0.57);
  const dark = paint(0x252d37);
  const canopy = new THREE.MeshStandardMaterial({ color: 0x354455, emissive: 0x263547, emissiveIntensity: 0.47 });
  const yellow = paint(0xf6bf36, 0.6);
  const tape = paint(0xe8e6d8);
  const lamp = new THREE.MeshBasicMaterial({ color: 0xffebcd });

  // Open sides and a roofed team pit give the field a trackside event setting.
  box(pavilion, apron, [15.5, 0.12, 15.4], [6.85, 0, 0]);
  const roof = new THREE.Group();
  pavilion.add(roof);
  box(roof, canopy, [11.9, 0.18, 15.25], [7, 5.85, 0]);
  box(roof, dark, [0.22, 0.57, 15.25], [1.11, 5.52, 0]);
  for (const side of [-1, 1]) {
    for (const x of [1.35, 12.34]) {
      box(pavilion, frame, [0.22, 5.8, 0.22], [x, 2.91, side * 7.27]);
      box(pavilion, dark, [0.37, 0.52, 0.37], [x, 0.32, side * 7.27]);
    }
    box(roof, frame, [11.74, 0.26, 0.24], [7, 5.66, side * 7.27]);
  }

  for (const depth of [2.4, 6.15, 9.9]) {
    box(roof, frame, [0.26, 0.25, 14.7], [depth, 5.62, 0]);
    for (const offset of [-3, 3]) {
      box(roof, lamp, [0.13, 0.04, 2.16], [depth, 5.469, offset]);
    }
  }
  const fieldLight = new THREE.SpotLight(0xffedd5, 50, 13, Math.PI / 3, 0.85);
  fieldLight.position.set(4, 5.35, -2);
  fieldLight.target.position.set(6, 0.34, 0);
  pavilion.add(fieldLight, fieldLight.target);

  const center = 6.15;
  const edge = 3.6;
  const tileSize = 1.2;
  const fieldY = 0.35;
  const ringTubeRadius = 0.045;
  const ringMajorRadius = vexRingRadius - ringTubeRadius;
  const ringHeightScale = 0.76;
  const ringThickness = 2 * ringTubeRadius * ringHeightScale;
  const goalStackBase = 0.16;
  const goalCapBase = goalStackBase + 6 * ringThickness;
  const goalCapHeight = 0.06;
  const wallTop = fieldY + goalCapBase + goalCapHeight - 0.05;
  const wallHeight = wallTop - fieldY;
  const wallMidpoint = fieldY + wallHeight / 2;
  const railHeight = 0.055;
  const topRailY = wallTop - railHeight / 2;
  const wallStakeRise = 0.15;
  const tiles = [paint(0x545e68), paint(0x505a63)];
  box(pavilion, dark, [7.48, 0.26, 7.48], [center, 0.19, 0]);
  for (let row = 0; row < 6; row += 1) {
    for (let column = 0; column < 6; column += 1) {
      box(pavilion, tiles[(row + column) % 2], [1.184, 0.03, 1.184], [
        center + (row - 2.5) * tileSize, fieldY - 0.015, (column - 2.5) * tileSize,
      ]);
    }
  }

  const gpsStrip = canvasPanel(7.16, 0.09, (context, width, height) => {
    context.fillStyle = "#e1e1db";
    context.fillRect(0, 0, width, height);
    const unit = width / 96;
    for (let cell = 0; cell < 96; cell += 1) {
      context.fillStyle = "#21262c";
      context.fillRect(cell * unit, (cell % 2) * height / 2, unit, height / 2);
    }
  }, anisotropy);
  const clearRail = new THREE.MeshStandardMaterial({
    color: 0x9dadbc, roughness: 0.45, transparent: true, opacity: 0.17, depthWrite: false,
  });
  for (const side of [-1, 1]) {
    const alliance = side < 0 ? red : blue;
    const boundaryX = center + side * edge;
    box(pavilion, clearRail, [7.2, wallHeight, 0.038], [center, wallMidpoint, side * edge]);
    box(pavilion, clearRail, [0.038, wallHeight, 7.2], [boundaryX, wallMidpoint, 0]);
    for (const height of [0.36, topRailY]) {
      box(pavilion, dark, [7.32, railHeight, 0.071], [center, height, side * edge]);
      box(pavilion, dark, [0.071, railHeight, 7.32], [boundaryX, height, 0]);
    }
    for (const offset of [-edge, -1.2, 1.2, edge]) {
      box(pavilion, silver, [0.084, wallHeight, 0.083], [boundaryX, wallMidpoint, offset]);
      box(pavilion, silver, [0.084, wallHeight, 0.083], [center + offset, wallMidpoint, side * edge]);
    }
    box(pavilion, alliance, [5.4, 0.024, 0.25], [center, 0.085, side * 3.95]);
    box(pavilion, tape, [7.14, 0.008, 0.028], [center, fieldY + 0.005, side * 0.10]);
    box(pavilion, tape, [7.14, 0.008, 0.036], [center, fieldY + 0.005, side * 3.02]);
    box(pavilion, tape, [0.032, 0.008, 7.14], [center + side * 3.02, fieldY + 0.005, 0]);
    const longStrip = gpsStrip.clone();
    longStrip.position.set(center, topRailY - 0.051, side * 3.573);
    longStrip.rotation.y = side < 0 ? 0 : Math.PI;
    const endStrip = gpsStrip.clone();
    endStrip.position.set(center + side * 3.573, topRailY - 0.051, 0);
    endStrip.rotation.y = side * -Math.PI / 2;
    pavilion.add(longStrip, endStrip);
    for (const end of [-1, 1]) {
      box(pavilion, alliance, [0.11, 0.021, 0.64], [center + end * 2.65, 0.085, side * 4.23]);
    }

    // Stakes mounted to the field walls and taped scoring corners.
    box(pavilion, alliance, [0.33, 0.12, 0.25], [center, 0.71 + wallStakeRise, side * 3.54]);
    box(pavilion, alliance, [0.068, 0.54, 0.068], [center, 0.88 + wallStakeRise, side * 3.46]);
    box(pavilion, silver, [0.27, 0.12, 0.33], [center + side * 3.54, 0.71 + wallStakeRise, 0]);
    box(pavilion, silver, [0.068, 0.62, 0.068], [center + side * 3.46, 0.93 + wallStakeRise, 0]);
    box(pavilion, yellow, [0.092, 0.12, 0.092], [center + side * 3.46, 1.26 + wallStakeRise, 0]);
    for (const corner of [-1, 1]) {
      box(pavilion, tape, [0.85, 0.009, 0.038], [center + side * 3.28, fieldY + 0.008, corner * 3.28]).rotation.y = side * corner * Math.PI / 4;
    }
  }

  // Close the existing alliance tape into driver boxes on the apron.
  const driverBoxBack = 5.16;
  const driverBoxLegStart = 4.55;
  const driverTapeWidth = 0.085;
  const driverBoxLegEnd = driverBoxBack - driverTapeWidth / 2;
  for (const side of [-1, 1]) {
    const alliance = side < 0 ? red : blue;
    const legCenter = (driverBoxLegStart + driverBoxLegEnd) / 2;
    for (const end of [-1, 1]) {
      box(pavilion, alliance, [0.11, 0.021, driverBoxLegEnd - driverBoxLegStart], [center + end * 2.65, 0.085, side * legCenter]);
    }
    box(pavilion, alliance, [5.41, 0.021, driverTapeWidth], [center, 0.085, side * driverBoxBack]);
  }

  // The table sits beyond the far end of the field, facing the apron.
  const controlTable = new THREE.Group();
  controlTable.position.set(10.8, 0.06, -1.32);
  pavilion.add(controlTable);
  box(controlTable, silver, [0.69, 0.056, 1.63], [0, 0.49, 0]);
  box(controlTable, frame, [0.64, 0.078, 1.55], [0, 0.432, 0]);
  for (const side of [-1, 1]) {
    for (const end of [-1, 1]) {
      const leg = box(controlTable, silver, [0.036, 0.42, 0.036], [side * 0.25, 0.22, end * 0.65]);
      leg.rotation.x = end * 0.09;
      box(controlTable, dark, [0.078, 0.025, 0.07], [side * 0.25, 0.014, end * 0.67]);
    }
    box(controlTable, frame, [0.51, 0.035, 0.035], [0, 0.22, side * 0.65]);
  }
  box(controlTable, dark, [0.28, 0.026, 0.47], [0.12, 0.531, -0.24]);
  box(controlTable, frame, [0.042, 0.13, 0.06], [0.15, 0.60, -0.24]);
  box(controlTable, dark, [0.055, 0.28, 0.48], [0.15, 0.777, -0.24]);
  const controlDisplay = canvasPanel(0.425, 0.225, (context, width, height) => {
    context.fillStyle = "#172732";
    context.fillRect(0, 0, width, height);
    context.font = `700 ${height * 0.21}px system-ui`;
    context.textAlign = "center";
    context.fillStyle = "#dce5ec";
    context.fillText("FIELD CONTROL", width / 2, height * 0.33);
    context.fillStyle = "#ca394c";
    context.fillRect(width * 0.1, height * 0.54, width * 0.36, height * 0.22);
    context.fillStyle = "#368cce";
    context.fillRect(width * 0.54, height * 0.54, width * 0.36, height * 0.22);
  }, anisotropy);
  controlDisplay.position.set(0.121, 0.777, -0.24);
  controlDisplay.rotation.y = -Math.PI / 2;
  controlTable.add(controlDisplay);
  box(controlTable, dark, [0.31, 0.025, 0.42], [-0.16, 0.531, -0.24]);
  box(controlTable, dark, [0.31, 0.11, 0.31], [-0.02, 0.57, 0.44]);
  for (const [z, material] of [[0.36, red], [0.44, lamp], [0.52, blue]] as const) {
    box(controlTable, material, [0.013, 0.026, 0.029], [-0.179, 0.575, z]);
  }

  // Keep the center aisle behind field control clear between inspection and queueing.
  const inspection = new THREE.Group();
  inspection.position.set(11.64, 0.06, -4.55);
  pavilion.add(inspection);
  box(inspection, silver, [1.2, 0.061, 2.35], [0, 0.52, 0]);
  box(inspection, frame, [1.13, 0.16, 2.23], [0, 0.42, 0]);
  mountPanel(inspection, signPanel(["ROBOT INSPECTION"], 1.51, 0.212, { fontSize: 155, anisotropy }), -0.568, 0.418);
  for (const side of [-1, 1]) {
    for (const end of [-1, 1]) {
      box(inspection, silver, [0.055, 0.37, 0.055], [side * 0.49, 0.195, end * 0.97]);
      box(inspection, dark, [0.083, 0.026, 0.083], [side * 0.49, 0.013, end * 0.97]);
    }
    box(inspection, frame, [0.99, 0.042, 0.048], [0, 0.18, side * 0.97]);
  }

  // The open sizing frame marks the robot envelope while leaving the tabletop visible.
  const sizingGauge = new THREE.Group();
  sizingGauge.position.set(0.026, 0.55, -0.47);
  inspection.add(sizingGauge);
  box(sizingGauge, dark, [0.98, 0.022, 0.98], [0, 0.011, 0]);
  const gaugeHalfWidth = 0.45;
  const gaugeTop = 0.92;
  for (const side of [-1, 1]) {
    for (const end of [-1, 1]) {
      box(sizingGauge, silver, [0.039, 0.9, 0.039], [side * gaugeHalfWidth, 0.47, end * gaugeHalfWidth]);
      box(sizingGauge, yellow, [0.045, 0.12, 0.045], [side * gaugeHalfWidth, gaugeTop - 0.08, end * gaugeHalfWidth]);
    }
    box(sizingGauge, silver, [0.94, 0.036, 0.036], [0, gaugeTop, side * gaugeHalfWidth]);
    box(sizingGauge, silver, [0.036, 0.036, 0.94], [side * gaugeHalfWidth, gaugeTop, 0]);
  }

  const clipboard = new THREE.Group();
  clipboard.position.set(-0.18, 0.552, 0.57);
  clipboard.rotation.y = 0.18;
  inspection.add(clipboard);
  box(clipboard, frame, [0.45, 0.023, 0.30], [0, 0.012, 0]);
  box(clipboard, tape, [0.38, 0.007, 0.247], [0, 0.025, 0]);
  box(clipboard, silver, [0.068, 0.021, 0.13], [0.177, 0.035, 0]);
  for (const x of [-0.118, -0.038, 0.042, 0.122]) {
    box(clipboard, frame, [0.009, 0.002, 0.139], [x, 0.029, -0.025]);
  }

  const queueTape = paint(0xe0b561);
  const queueFront = 2.75;
  const queueBack = 6.55;
  const queueNearEdge = 10.68;
  const queueFarEdge = 11.88;
  const queueWidthCenter = (queueNearEdge + queueFarEdge) / 2;
  for (const x of [queueNearEdge, queueFarEdge]) {
    box(pavilion, queueTape, [0.05, 0.009, queueBack - queueFront], [x, 0.065, (queueFront + queueBack) / 2]);
  }
  for (const z of [3.48, 4.66, 5.84]) {
    box(pavilion, queueTape, [0.055, 0.009, 0.37], [queueWidthCenter, 0.065, z + 0.06]);
    for (const side of [-1, 1]) {
      box(pavilion, queueTape, [0.058, 0.008, 0.27], [queueWidthCenter + side * 0.081, 0.065, z - 0.117]).rotation.y = side * Math.PI / 4;
    }
  }

  // A short belt runs along the rear of the lane, with both ends open.
  const queuePost = new THREE.CylinderGeometry(0.036, 0.036, 0.62, 12);
  const queuePostBase = new THREE.CylinderGeometry(0.129, 0.15, 0.05, 12);
  const queuePosts = [2.93, 4.67, 6.41] as const;
  for (const z of queuePosts) {
    const base = new THREE.Mesh(queuePostBase, dark);
    base.position.set(queueFarEdge, 0.085, z);
    const post = new THREE.Mesh(queuePost, silver);
    post.position.set(queueFarEdge, 0.42, z);
    pavilion.add(base, post);
  }
  for (let index = 1; index < queuePosts.length; index += 1) {
    const [start, end] = [queuePosts[index - 1], queuePosts[index]];
    box(pavilion, frame, [0.024, 0.056, end - start - 0.07], [queueFarEdge, 0.665, (start + end) / 2]);
  }

  // Both field cameras are on the opposite side of the playing surface.
  const spectatorRail = new THREE.Group();
  spectatorRail.position.set(4.5, 0.06, 6.23);
  pavilion.add(spectatorRail);
  for (const x of [-1.4, 0, 1.4]) {
    box(spectatorRail, silver, [0.072, 0.79, 0.072], [x, 0.395, 0]);
    box(spectatorRail, dark, [0.19, 0.042, 0.3], [x, 0.021, 0]);
  }
  box(spectatorRail, frame, [2.94, 0.065, 0.068], [0, 0.78, 0]);
  box(spectatorRail, frame, [2.87, 0.047, 0.052], [0, 0.42, 0]);

  const bleachers = new THREE.Group();
  bleachers.position.set(12.5, 0.06, 0.18);
  bleachers.rotation.y = Math.PI / 2;
  pavilion.add(bleachers);
  const bleacherWidth = 4.66;
  const bleacherSupports = [-2.14, -0.72, 0.72, 2.14];
  const bleacherRows = [
    { depth: -0.28, height: 0.38 },
    { depth: 0.30, height: 0.64 },
    { depth: 0.88, height: 0.90 },
    { depth: 1.46, height: 1.16 },
  ];
  for (const { depth, height } of bleacherRows) {
    const footboardHeight = height - 0.23;
    box(bleachers, silver, [bleacherWidth, 0.055, 0.32], [0, height, depth]);
    box(bleachers, frame, [bleacherWidth - 0.05, 0.077, 0.09], [0, height - 0.061, depth]);
    box(bleachers, frame, [bleacherWidth - 0.05, 0.043, 0.27], [0, footboardHeight, depth - 0.28]);
    for (const rib of [-0.091, 0, 0.091]) {
      box(bleachers, frame, [bleacherWidth - 0.03, 0.008, 0.012], [0, height + 0.028, depth + rib]);
    }
    for (const x of bleacherSupports) {
      box(bleachers, silver, [0.053, height - 0.052, 0.055], [x, (height - 0.052) / 2, depth]);
      box(bleachers, silver, [0.054, 0.039, 0.42], [x, footboardHeight - 0.039, depth - 0.18]);
      box(bleachers, dark, [0.127, 0.023, 0.14], [x, 0.012, depth]);
    }
  }
  const firstRow = bleacherRows[0];
  const lastRow = bleacherRows[bleacherRows.length - 1];
  const frameDepth = lastRow.depth - firstRow.depth;
  for (const x of bleacherSupports) {
    box(bleachers, silver, [0.054, 0.039, frameDepth + 0.055], [x, 0.18, firstRow.depth + frameDepth / 2]);
    box(bleachers, silver, [0.041, 0.45, 0.041], [x, lastRow.height + 0.16, lastRow.depth + 0.12]);
  }
  box(bleachers, silver, [bleacherWidth, 0.047, 0.047], [0, lastRow.height + 0.37, lastRow.depth + 0.12]);

  // A three-level climbing ladder with a high stake on the audience-facing post.
  const ladder = new THREE.Group();
  ladder.position.set(center, fieldY, 0);
  ladder.rotation.y = Math.PI / 4;
  pavilion.add(ladder);
  for (const x of [-0.88, 0.88]) {
    for (const z of [-0.88, 0.88]) {
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.185, 0.18, 16), dark);
      foot.position.set(x, 0.09, z);
      ladder.add(foot);
      box(ladder, frame, [0.087, 2.29, 0.087], [x, 1.145, z]);
    }
  }
  for (const [height, material] of [[vexHang.barHeight, dark], [1.59, silver], [2.28, yellow]] as const) {
    for (const side of [-1, 1]) {
      box(ladder, material, [1.83, 0.077, 0.077], [0, height, side * 0.88]);
      box(ladder, material, [0.077, 0.077, 1.83], [side * 0.88, height, 0]);
    }
  }
  box(ladder, yellow, [0.08, 0.37, 0.08], [-0.88, 2.46, -0.88]);
  box(ladder, yellow, [0.12, 0.07, 0.12], [-0.88, 2.65, -0.88]);

  const goalBase = new THREE.CylinderGeometry(0.22, 0.26, 0.14, 6);
  const goalPlate = new THREE.CylinderGeometry(0.175, 0.19, 0.034, 6);
  const goalStake = new THREE.CylinderGeometry(0.038, 0.045, goalCapBase - goalStackBase, 12);
  const goalTip = new THREE.CylinderGeometry(0.058, 0.046, goalCapHeight, 10);
  const ringShape = new THREE.TorusGeometry(ringMajorRadius, ringTubeRadius, 9, 22);
  ringShape.rotateX(-Math.PI / 2);
  ringShape.scale(1, ringHeightScale, 1);
  const ring = (x: number, y: number, z: number, color: THREE.Material) => {
    const mesh = new THREE.Mesh(ringShape, color);
    mesh.position.set(center + x, y, z);
    pavilion.add(mesh);
    return mesh;
  };
  const goals = skillsGoals.map(([x, z]) => {
    const goal = new THREE.Group();
    goal.position.set(center + x, fieldY, z);
    pavilion.add(goal);
    for (const [geometry, material, y] of [
      [goalBase, yellow, 0.07], [goalPlate, dark, 0.143],
      [goalStake, yellow, (goalStackBase + goalCapBase) / 2], [goalTip, yellow, goalCapBase + goalCapHeight / 2],
    ] as const) {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.y = y;
      goal.add(mesh);
    }
    return goal;
  });

  const { trace: traceFloorRing, firstChassisContact, looseRedRings } = createVexFloorRingTracer(edge);
  const cornerRings = blueCornerRings.map(([x, z]) => ({
    mesh: ring(x, fieldY + 0.035, z, blue),
    motion: traceFloorRing(x, z, { clearChassis: true }),
  }));
  for (const index of blueGoalRings) {
    const mesh = new THREE.Mesh(ringShape, blue);
    mesh.position.y = goalStackBase + ringThickness / 2;
    goals[index].add(mesh);
  }
  const transfersByRing = new Map(vexRingTransfers.map((transfer) => [transfer.ring, transfer]));
  const redRings = skillsRedRings.map((point) => ring(point?.[0] ?? 0, fieldY + 0.034, point?.[1] ?? 0, red));
  const blueStackHeight = ringThickness * 1.5;
  const blueStackFallDuration = 0.58;
  const blueRingMotions = cornerRings.map(({ motion }) => motion);
  const blueStacks = blueStackBases.flatMap((under) => {
    const [x, z] = skillsRedRings[under]!;
    const mesh = ring(x, fieldY + blueStackHeight, z, blue);
    const transfer = transfersByRing.get(under);
    const shove = looseRedRings.get(under)?.firstShove;
    const pickup = transfer?.contact ? transfer.pickup : undefined;
    const bodyHit = firstChassisContact(x, z, pickup);
    const impact = bodyHit && (!shove || bodyHit.time < shove.time) ? bodyHit : shove;
    const release = impact?.time ?? pickup;
    if (release === undefined) return [];
    const yaw = vexPose(release).yaw;
    const forwardX = impact?.dx ?? -Math.cos(yaw);
    const forwardZ = impact?.dz ?? Math.sin(yaw);
    // An off-center hit sheds the top ring to that side. For a centered hit,
    // bias it inward so the field wall does not eat the sideways motion.
    const contactSide = transfer?.contact?.z ?? 0;
    const side = Math.sign(Math.abs(contactSide) > 0.025 ? contactSide : -x * forwardZ + z * forwardX) || 1;
    const limit = edge - vexRingRadius;
    const forward = shove ? 0.24 : 0.38;
    const lateral = shove ? 0.13 : 0.17;
    const dx = THREE.MathUtils.clamp(x + forward * forwardX + side * lateral * forwardZ, -limit, limit) - x;
    const dz = THREE.MathUtils.clamp(z + forward * forwardZ - side * lateral * forwardX, -limit, limit) - z;
    const rollAxis = new THREE.Vector3(dz, 0, -dx).normalize();
    const motion = traceFloorRing(x, z, {
      start: release,
      clearChassis: true,
      stackBase: under,
      deflection: { x: dx, z: dz, duration: blueStackFallDuration },
      otherBlueRings: blueRingMotions,
    });
    blueRingMotions.push(motion);
    return [{ mesh, rollAxis, release, motion }];
  });

  const pit = new THREE.Group();
  pit.position.set(7.65, 0.07, 5.67);
  pit.rotation.y = -Math.PI / 2;
  pavilion.add(pit);
  const benchTop = paint(0x9d7958);
  box(pit, benchTop, [1.09, 0.14, 3.14], [0, 1.1, 0]);
  box(pit, dark, [0.92, 1.01, 1.06], [0.03, 0.55, -0.89]);
  box(pit, frame, [0.82, 1.02, 0.1], [0.02, 0.53, 1.4]);
  for (const height of [0.27, 0.55, 0.83]) {
    box(pit, frame, [0.045, 0.23, 0.99], [-0.454, height, -0.89]);
    box(pit, silver, [0.052, 0.038, 0.26], [-0.49, height + 0.045, -0.89]);
  }
  box(pit, frame, [0.13, 2.16, 3.38], [0.68, 1.3, 0]);

  box(pit, dark, [0.05, 0.59, 2.24], [0.59, 2.06, 0]);
  mountPanel(pit, signPanel(["955R PIT"], 2.2, 0.54, { trimColor: "#ca394c", fontSize: 183, anisotropy }), 0.563, 2.06);

  const charger = new THREE.Group();
  charger.position.set(-0.17, 1.17, -0.23);
  pit.add(charger);
  box(charger, dark, [0.43, 0.10, 0.59], [0, 0.05, 0]);
  box(charger, frame, [0.39, 0.028, 0.55], [0.01, 0.11, 0]);
  const chargeLight = new THREE.MeshBasicMaterial({ color: 0x8cdb9f });
  for (const side of [-1, 1]) {
    box(charger, dark, [0.27, 0.017, 0.17], [0.046, 0.128, side * 0.13]);
    box(charger, frame, [0.028, 0.038, 0.17], [0.18, 0.141, side * 0.13]);
    box(charger, side < 0 ? chargeLight : lamp, [0.043, 0.009, 0.026], [-0.15, 0.129, side * 0.13]);
  }
  box(charger, dark, [0.28, 0.073, 0.16], [0.035, 0.167, -0.13]);
  box(charger, red, [0.055, 0.014, 0.105], [0.055, 0.205, -0.13]);

  const laptop = new THREE.Group();
  laptop.position.set(0.02, 1.17, -0.98);
  laptop.rotation.y = 0.09;
  pit.add(laptop);
  box(laptop, silver, [0.48, 0.036, 0.72], [0, 0.019, 0]);
  box(laptop, frame, [0.097, 0.004, 0.18], [-0.154, 0.039, 0]);
  const keyboard = canvasPanel(0.62, 0.21, (context, width, height) => {
    context.fillStyle = "#232c35";
    context.fillRect(0, 0, width, height);
    context.fillStyle = "#495764";
    for (let row = 0; row < 4; row += 1) {
      for (let column = 0; column < 12; column += 1) {
        context.fillRect(width * (column + 0.18) / 12, height * (row + 0.18) / 4, width * 0.65 / 12, height * 0.62 / 4);
      }
    }
  }, anisotropy);
  keyboard.position.set(0.052, 0.04, 0);
  keyboard.rotation.set(-Math.PI / 2, 0, -Math.PI / 2);
  laptop.add(keyboard);
  const laptopLid = new THREE.Group();
  laptopLid.position.set(0.222, 0.034, 0);
  laptopLid.rotation.z = -0.19;
  laptop.add(laptopLid);
  box(laptopLid, frame, [0.035, 0.45, 0.72], [0, 0.225, 0]);
  const laptopDisplay = canvasPanel(0.66, 0.39, (context, width, height) => {
    context.fillStyle = "#162837";
    context.fillRect(0, 0, width, height);
    context.fillStyle = "#3a5164";
    context.fillRect(0, 0, width, height * 0.095);
    context.fillRect(0, height * 0.095, width * 0.17, height);
    for (const [row, length] of [0.52, 0.67, 0.44, 0.57, 0.36, 0.59].entries()) {
      const x = width * (row % 3 === 0 ? 0.24 : 0.29);
      const y = height * (0.22 + row * 0.111);
      context.fillStyle = row % 3 === 0 ? "#dfa071" : "#87c3d4";
      context.fillRect(x, y, width * length * 0.39, height * 0.023);
      context.fillStyle = "#8da5ba";
      context.fillRect(x + width * length * 0.39 + width * 0.024, y, width * length * 0.53, height * 0.023);
    }
  }, anisotropy);
  mountPanel(laptopLid, laptopDisplay, -0.018, 0.225);

  const controller = new THREE.Group();
  controller.position.set(-0.085, 1.17, 0.77);
  controller.rotation.y = -0.23;
  controller.scale.set(0.84, 1, 0.84);
  pit.add(controller);
  const controllerShape = new THREE.Shape();
  controllerShape.moveTo(-0.208, 0.181);
  controllerShape.quadraticCurveTo(-0.28, 0.183, -0.294, 0.092);
  controllerShape.bezierCurveTo(-0.304, 0.032, -0.321, -0.102, -0.306, -0.163);
  controllerShape.quadraticCurveTo(-0.297, -0.234, -0.239, -0.218);
  controllerShape.bezierCurveTo(-0.203, -0.213, -0.185, -0.16, -0.172, -0.132);
  controllerShape.quadraticCurveTo(0, -0.10, 0.172, -0.132);
  controllerShape.bezierCurveTo(0.185, -0.16, 0.203, -0.213, 0.239, -0.218);
  controllerShape.quadraticCurveTo(0.297, -0.234, 0.306, -0.163);
  controllerShape.bezierCurveTo(0.321, -0.102, 0.304, 0.032, 0.294, 0.092);
  controllerShape.quadraticCurveTo(0.28, 0.183, 0.208, 0.181);
  controllerShape.quadraticCurveTo(0, 0.201, -0.208, 0.181);
  controllerShape.closePath();
  const shellDepth = 0.064;
  const shellBevel = 0.023;
  const controllerFaceY = shellDepth + shellBevel * 2;
  const gamepad = new THREE.Mesh(new THREE.ExtrudeGeometry(controllerShape, {
    depth: shellDepth, bevelSize: 0.035, bevelThickness: shellBevel, bevelSegments: 5, curveSegments: 16,
  }), dark);
  gamepad.position.y = shellBevel;
  gamepad.rotation.set(-Math.PI / 2, 0, -Math.PI / 2);
  controller.add(gamepad);
  box(controller, frame, [0.235, 0.009, 0.214], [0.041, controllerFaceY + 0.003, 0]);
  const controllerScreen = new THREE.MeshBasicMaterial({ color: 0x9bac96 });
  box(controller, controllerScreen, [0.086, 0.004, 0.139], [0.018, controllerFaceY + 0.01, 0]);
  const stickBase = new THREE.CylinderGeometry(0.054, 0.054, 0.014, 16);
  const stickCap = new THREE.CylinderGeometry(0.032, 0.022, 0.037, 12);
  const faceButton = new THREE.CylinderGeometry(0.012, 0.012, 0.008, 10);
  for (const side of [-1, 1]) {
    const base = new THREE.Mesh(stickBase, frame);
    const stick = new THREE.Mesh(stickCap, silver);
    base.position.set(-0.047, controllerFaceY + 0.003, side * 0.188);
    stick.position.set(-0.047, controllerFaceY + 0.024, side * 0.188);
    controller.add(base, stick);
    for (const [dx, dz] of [[0.023, 0], [-0.023, 0], [0, 0.023], [0, -0.023]]) {
      const button = new THREE.Mesh(faceButton, red);
      button.position.set(0.103 + dx, controllerFaceY + 0.003, side * 0.188 + dz);
      controller.add(button);
    }
  }

  // Park the cart beyond the bench end, outside the taped driver box.
  const cart = new THREE.Group();
  cart.position.set(0.04, 0, 2.3);
  pit.add(cart);
  for (const height of [0.24, 0.69]) {
    box(cart, frame, [0.82, 0.068, 1.23], [0, height, 0]);
    box(cart, dark, [0.73, 0.018, 1.14], [0, height + 0.04, 0]);
  }
  const casterTire = new THREE.CylinderGeometry(0.075, 0.075, 0.046, 12);
  const casterHub = new THREE.CylinderGeometry(0.034, 0.034, 0.059, 10);
  for (const x of [-0.31, 0.31]) {
    for (const z of [-0.49, 0.49]) {
      box(cart, silver, [0.055, 0.48, 0.055], [x, 0.445, z]);
      box(cart, frame, [0.06, 0.114, 0.062], [x, 0.153, z]);
      const wheel = new THREE.Mesh(casterTire, dark);
      const hub = new THREE.Mesh(casterHub, silver);
      for (const part of [wheel, hub]) {
        part.rotation.z = Math.PI / 2;
        part.position.set(x, 0.07, z);
        cart.add(part);
      }
    }
    box(cart, silver, [0.045, 0.25, 0.045], [x, 0.812, 0.54]);
  }
  box(cart, red, [0.69, 0.054, 0.059], [0, 0.93, 0.54]);

  const { robot, wheels, goalOutlet, goalFlipPivot, animateMechanisms, armRingPosition, hangHookPosition } = buildVexRobot();
  robot.scale.setScalar(vexRobotScale);
  pavilion.add(robot);

  const wallStakes = {
    red: new THREE.Vector3(center, 0.81 + wallStakeRise, -3.46),
    blue: new THREE.Vector3(center, 0.81 + wallStakeRise, 3.46),
    audience: new THREE.Vector3(center - 3.46, 0.8 + wallStakeRise, 0),
    opposite: new THREE.Vector3(center + 3.46, 0.8 + wallStakeRise, 0),
  };
  const intake = new THREE.Vector3(-intakeDepth, 0.14 * vexRobotScale, 0);
  const discharge = goalOutlet.clone().multiplyScalar(vexRobotScale);
  const conveyorSlope = Math.atan2(discharge.y - intake.y, discharge.x - intake.x);
  const flipPivot = goalFlipPivot.clone().multiplyScalar(vexRobotScale);
  const flipAxis = new THREE.Vector3(0, 0, 1);
  const workPoint = new THREE.Vector3();
  const floorPoint = new THREE.Vector3();
  const seated = new THREE.Vector3();
  const leanAxis = new THREE.Vector3();
  const rotation = new THREE.Quaternion();
  const ringUp = new THREE.Vector3();
  const floorRingAxis = new THREE.Vector3();
  const latchedHook = hangHookPosition.clone().multiplyScalar(vexRobotScale);
  const barRise = vexHang.barHeight - latchedHook.y;
  const liftOffset = new THREE.Vector3();
  const emptyArmAngle = -0.56;
  const wallArmSwing = 2.78;
  const flipAngle = (time: number, score: number) =>
    -Math.PI * THREE.MathUtils.smoothstep(time, score - goalDropDuration - goalFlipDuration, score - goalDropDuration);
  const wallDropStart = (intakeEnd: number, score: number, approachEnd = 0) =>
    Math.max(intakeEnd, score - 0.25, approachEnd);

  function ringClearance(tilt: number) {
    const sin = Math.sin(tilt);
    return ringMajorRadius * sin + Math.hypot(ringTubeRadius * sin, ringThickness / 2 * Math.cos(tilt));
  }

  function placeFloorRing(mesh: THREE.Mesh, { x, z, leanX, leanZ }: FloorRingPose) {
    const tilt = Math.hypot(leanX, leanZ);
    mesh.position.set(center + x, fieldY + ringClearance(tilt), z);
    if (tilt > 0.0001) {
      floorRingAxis.set(-leanZ / tilt, 0, leanX / tilt);
      mesh.quaternion.setFromAxisAngle(floorRingAxis, tilt);
    } else {
      mesh.quaternion.identity();
    }
  }

  function setRun(time: number | null) {
    roof.visible = time === null;
    const elapsed = time ?? 0;
    const pose = vexPose(elapsed);
    robot.position.set(center + pose.x, fieldY, pose.z);
    const pitch = vexHangPitch(elapsed);
    robot.rotation.set(0, pose.yaw, pitch, "YXZ");
    wheels.forEach((wheel) => {
      wheel.rotation.z = (pose.travel / vexRobotScale + Math.sign(wheel.position.z) * pose.rotation * 0.408) / 0.112;
    });

    let clampClosure = 0;
    goals.forEach((goal, index) => {
      const { x, z, yaw } = vexGoalPose(index, elapsed);
      const run = vexGoalRuns[index];
      const closure = run
        ? THREE.MathUtils.smoothstep(elapsed, run.contact, run.pickup) *
          (1 - THREE.MathUtils.smoothstep(elapsed, run.release, run.release + 0.24))
        : 0;
      const lean = closure * 0.20;
      goal.position.set(center + x, fieldY + 0.26 * Math.sin(lean), z);
      goal.rotation.set(0, yaw, 0);
      if (run && closure > 0) {
        const heading = elapsed > run.release ? vexPose(run.release).yaw : pose.yaw;
        leanAxis.set(Math.sin(heading), 0, Math.cos(heading));
        goal.quaternion.premultiply(rotation.setFromAxisAngle(leanAxis, lean));
      }
      clampClosure = Math.max(clampClosure, closure);
    });
    const wallTransfer = vexRingTransfers.find(({ destination, armRaiseStart = 0, score }) =>
      destination.kind === "wall" && elapsed >= armRaiseStart && elapsed <= score + 0.53);
    let armAngle = emptyArmAngle;
    if (wallTransfer?.destination.kind === "wall") {
      const { score, armRaiseStart, intakeEnd, wallApproachEnd, destination: { wall } } = wallTransfer;
      const reach = wall === "opposite" || wall === "audience" ? 0.65 : 1;
      const receive = armRaiseStart === undefined ? 1 : THREE.MathUtils.smoothstep(elapsed, armRaiseStart, armRaiseStart + 0.35);
      const raise = THREE.MathUtils.smoothstep(elapsed, score - 0.9, score - 0.24);
      const followThrough = THREE.MathUtils.smoothstep(elapsed, wallDropStart(intakeEnd, score, wallApproachEnd), score);
      const retract = THREE.MathUtils.smoothstep(elapsed, score + 0.05, score + 0.53);
      // Keep the fork high over the stake, then swing a little farther down as the ring lands.
      const scoringAngle = wallArmSwing * (raise * reach + 0.045 * followThrough);
      armAngle = THREE.MathUtils.lerp(emptyArmAngle, scoringAngle, receive * (1 - retract));
    }
    if (elapsed >= vexHang.openStart) {
      armAngle = THREE.MathUtils.lerp(emptyArmAngle, vexHang.angle, THREE.MathUtils.smoothstep(elapsed, vexHang.openStart, vexHang.reverseStart));
    }
    animateMechanisms(vexIntakeTime(elapsed), clampClosure, armAngle);
    // The beveled hooks ride up onto the bar. Once caught, the locked arm
    // and chassis swing together around the stationary contact points.
    robot.position.y += barRise * THREE.MathUtils.smoothstep(elapsed, vexHang.latch - 0.06, vexHang.latch);
    if (elapsed >= vexHang.latch) {
      workPoint.copy(latchedHook).applyAxisAngle(flipAxis, pitch);
      liftOffset.copy(latchedHook).sub(workPoint).applyAxisAngle(THREE.Object3D.DEFAULT_UP, pose.yaw);
      robot.position.add(liftOffset);
    }

    for (const { ring: index, pickup, pullEnd, liftStart, intakeEnd, score, destination, slot, contact, wallApproachEnd } of vexRingTransfers) {
      const mesh = redRings[index];
      const startPosition = skillsRedRings[index];
      if (time === null && !startPosition) {
        armRingPosition(workPoint).multiplyScalar(vexRobotScale);
        mesh.position.copy(workPoint).applyAxisAngle(THREE.Object3D.DEFAULT_UP, pose.yaw).add(robot.position);
        mesh.rotation.set(0, pose.yaw, armAngle, "YXZ");
        continue;
      }
      if (startPosition && elapsed < pickup) {
        mesh.position.set(center + startPosition[0], fieldY + 0.034, startPosition[1]);
        mesh.rotation.set(0, 0, 0);
        continue;
      }
      const goal = destination.kind === "goal" ? goals[destination.goal] : null;
      if (goal) {
        seated.set(0, goalStackBase + (slot + 0.5) * ringThickness, 0);
        seated.applyQuaternion(goal.quaternion).add(goal.position);
      } else if (destination.kind === "wall") {
        seated.copy(wallStakes[destination.wall]);
        seated.y += slot * 0.068;
      }
      if (elapsed >= score) {
        mesh.position.copy(seated);
        if (goal) mesh.quaternion.copy(goal.quaternion);
        else mesh.quaternion.identity();
        continue;
      }
      const lift = contact ? THREE.MathUtils.smoothstep(elapsed, liftStart, intakeEnd) : 1;
      const handoff = THREE.MathUtils.smoothstep(lift, 0.76, 1);
      if (destination.kind === "wall") armRingPosition(workPoint).multiplyScalar(vexRobotScale).lerp(discharge, 1 - handoff);
      else workPoint.copy(discharge);
      if (contact) {
        const pull = THREE.MathUtils.smoothstep(elapsed, pickup, pullEnd);
        floorPoint.set(contact.x, 0.034, contact.z);
        workPoint.lerp(intake, 1 - lift).lerp(floorPoint, 1 - pull);
      }
      const conveyorAngle = conveyorSlope * THREE.MathUtils.smoothstep(lift, 0, 0.20) * (1 - handoff);
      const up = THREE.Object3D.DEFAULT_UP;
      const angle = goal ? flipAngle(elapsed, score) : 0;
      // Rotate the moving ring around the outlet as the conveyor finishes lifting it.
      if (angle !== 0) workPoint.sub(flipPivot).applyAxisAngle(flipAxis, angle).add(flipPivot);
      mesh.position.copy(workPoint).applyAxisAngle(up, pose.yaw).add(robot.position);
      if (goal) {
        const lip = score - goalDropDuration;
        const fall = Math.max(0, (elapsed - lip) / (score - lip));
        mesh.position.lerp(seated, fall * fall);
        mesh.quaternion.setFromAxisAngle(up, pose.yaw);
        mesh.quaternion.multiply(rotation.setFromAxisAngle(flipAxis, conveyorAngle + angle));
        ringUp.copy(up).applyQuaternion(goal.quaternion).lerp(up, 1 - fall).normalize();
        mesh.quaternion.premultiply(rotation.setFromUnitVectors(up, ringUp));
      } else {
        const dropStart = wallDropStart(intakeEnd, score, wallApproachEnd);
        const drop = THREE.MathUtils.smoothstep(elapsed, dropStart, score);
        mesh.position.lerp(seated, drop);
        // The fork carries the ring at its own angle. On release, the ring
        // levels out in the closest horizontal orientation.
        const heldAngle = conveyorAngle + armAngle * handoff;
        const seatedAngle = Math.round(heldAngle / Math.PI) * Math.PI;
        mesh.rotation.set(0, pose.yaw, THREE.MathUtils.lerp(heldAngle, seatedAngle, drop), "YXZ");
      }
    }

    for (const { mesh, motion } of cornerRings) {
      placeFloorRing(mesh, motion.at(elapsed));
    }
    for (const [index, motion] of looseRedRings) {
      placeFloorRing(redRings[index], motion.at(elapsed));
    }
    for (const { mesh, rollAxis: axis, release, motion } of blueStacks) {
      const progress = THREE.MathUtils.clamp((elapsed - release) / blueStackFallDuration, 0, 1);
      const position = motion.at(elapsed);
      if (progress === 1) {
        placeFloorRing(mesh, position);
        continue;
      }
      const tilt = 0.85 * Math.sin(progress * Math.PI);
      const drop = THREE.MathUtils.smoothstep(progress, 0, 0.65);
      const height = fieldY + ringClearance(tilt) + ringThickness * (1 - drop);
      mesh.position.set(center + position.x, height, position.z);
      mesh.quaternion.setFromAxisAngle(axis, tilt);
    }
  }

  setRun(null);
  const exhibitBottom = fieldY + 2.82;
  const exhibitPlane = new THREE.Mesh(new THREE.PlaneGeometry(1.95, 0.52), new THREE.MeshBasicMaterial());
  exhibitPlane.position.set(center, exhibitBottom + exhibitPlane.geometry.parameters.height / 2, 0);
  // The audience wall stake sits on the -X wall of the field.
  exhibitPlane.rotation.y = -Math.PI / 2;
  exhibitPlane.visible = false;
  pavilion.add(exhibitPlane);
  return { setRun, exhibitPlane, exhibitBottom };
}

function buildCockpit(camera: THREE.PerspectiveCamera) {
  const cockpit = new THREE.Group();
  cockpit.position.y = -0.14;
  camera.add(cockpit);
  const carbon = paint(0x141c26, 0.68);
  const rubber = paint(0x16191d);
  const livery = paint(0xdee5e4, 0.38);
  const stripe = paint(0x195389, 0.55);
  const hubs = paint(0x333f4d, 0.4);

  const noseProfile = new THREE.Shape();
  noseProfile.moveTo(-0.51, -0.67);
  noseProfile.lineTo(-0.2, 1.33);
  noseProfile.lineTo(0.2, 1.33);
  noseProfile.lineTo(0.51, -0.67);
  noseProfile.closePath();
  const nose = new THREE.Mesh(new THREE.ExtrudeGeometry(noseProfile, { depth: 0.08, bevelSize: 0.035, bevelThickness: 0.05, bevelSegments: 1, steps: 1 }), livery);
  nose.rotation.x = -Math.PI / 2;
  nose.position.set(0, -0.94, -1.61);
  cockpit.add(nose);
  box(cockpit, stripe, [0.14, 0.026, 1.8], [0, -0.778, -1.86]);
  box(cockpit, carbon, [1.85, 0.11, 0.33], [0, -1.05, -2.75]);

  for (const direction of [-1, 1]) {
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.29, 28), rubber);
    tire.rotation.z = Math.PI / 2;
    tire.position.set(direction * 1.05, -0.86, -2.07);
    cockpit.add(tire);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.3, 16), hubs);
    hub.rotation.z = Math.PI / 2;
    hub.position.copy(tire.position);
    cockpit.add(hub);
    const arm = box(cockpit, carbon, [0.85, 0.071, 0.062], [direction * 0.6, -0.92, -1.76]);
    arm.rotation.y = direction * 0.42;
  }

  return cockpit;
}

type PanelProjection = { width: number; height: number; transform: string };

function projectPanel(panel: THREE.Mesh<THREE.PlaneGeometry>, camera: THREE.Camera, viewport: THREE.Vector2): PanelProjection | null {
  const { width, height } = panel.geometry.parameters;
  const toViewport = (x: number, y: number) => {
    const p = new THREE.Vector4(x, y, 0, 1)
      .applyMatrix4(panel.matrixWorld)
      .applyMatrix4(camera.matrixWorldInverse)
      .applyMatrix4(camera.projectionMatrix);
    return p.set((p.x + p.w) * viewport.x / 2, (p.w - p.y) * viewport.y / 2, 0, p.w);
  };
  const origin = toViewport(-width / 2, height / 2);
  const right = toViewport(width / 2, height / 2);
  const bottom = toViewport(-width / 2, -height / 2);
  if (Math.min(origin.w, right.w, bottom.w) <= 0) return null;

  const originX = origin.x / origin.w;
  const originY = origin.y / origin.w;
  // Size the element in screen pixels before applying perspective so its text stays sharp.
  const cssWidth = Math.hypot(right.x / right.w - originX, right.y / right.w - originY);
  const cssHeight = Math.hypot(bottom.x / bottom.w - originX, bottom.y / bottom.w - originY);
  if (cssWidth < 1 || cssHeight < 1) return null;

  // Retain clip-space w so CSS uses the same perspective divide as the rendered panel.
  const across = right.sub(origin).divideScalar(cssWidth * origin.w);
  const down = bottom.sub(origin).divideScalar(cssHeight * origin.w);
  const matrix = [
    across.x, across.y, 0, across.w,
    down.x, down.y, 0, down.w,
    0, 0, 1, 0,
    originX, originY, 0, 1,
  ];
  return { width: cssWidth, height: cssHeight, transform: `matrix3d(${matrix.join(",")})` };
}

export function createCircuitScene(
  canvas: HTMLCanvasElement,
  onPanelProjection: (id: CircuitExhibitId, projection: PanelProjection | null) => void,
  onVexExhibitProjection: (projection: PanelProjection | null) => void,
) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.65));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.32;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x284552, 76, 320);
  scene.add(new THREE.HemisphereLight(0xdce9ff, 0x8c7a62, 2.15));
  const sun = new THREE.DirectionalLight(0xffe0b1, 2.45);
  sun.position.set(-45, 27, 32);
  scene.add(sun);

  const camera = new THREE.PerspectiveCamera(60, 1, 0.07, 1100);
  const ray = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const lookAt = new THREE.Vector3();
  const viewport = new THREE.Vector2();
  scene.add(camera);
  buildRoad(scene);
  const signAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()) || 1;
  const garage = buildGarage(scene, signAnisotropy);
  const competition = buildVexCompetition(scene, signAnisotropy);
  const chess = buildChessPlaza(scene);
  const research = buildResearchStop(scene, signAnisotropy);
  const math = buildMathPavilion(scene);
  const hobbies = buildHobbiesStop(scene);
  const pavilionViews = { research, math, hobbies };
  const stopByRegion = new Map<THREE.Object3D, CircuitStopId>();
  const regionMaterial = new THREE.MeshBasicMaterial();
  const clickRegions = circuitStopIds.map((id) => {
    const { left, right, length, height } = stopRegions[id];
    const { x, y, heading } = trackPoint(circuitStops[id].bay, (left + right) / 2);
    const region = box(scene, regionMaterial, [right - left, height, length], [x, height / 2, -y]);
    region.rotation.y = -heading;
    region.visible = false;
    stopByRegion.set(region, id);
    return region;
  });
  const updateSky = buildManhattanSkyline(scene);
  const cockpit = buildCockpit(camera);

  let position = 0;
  let target = 0;
  let frame = 0;
  let previous = 0;
  let destination: CircuitStopId = "cmr";
  let destinationProgress = 0;
  let entranceDuration = 1100;
  let insideDestination = false;
  let panelsProjected = false;
  let chessBoardProjected = false;
  let mathSculptureProjected = false;
  let researchPostersProjected = false;
  let vexExhibitProjected = false;
  let replayActive = false;
  let replayProgress = 0;
  let onReplayCameraSettled: (() => void) | undefined;
  let travel: {
    start: number;
    end: number;
    elapsed: number;
    duration: number;
    onPosition: (distance: number) => void;
    onArrival: () => void;
  } | null = null;
  const chessPosition = new THREE.Vector3();
  let trackFov = camera.fov;

  function render() {
    const here = trackPoint(position, RACING_LINE_OFFSET);
    const { heading } = here;
    camera.position.set(here.x, 1.74, -here.y);
    lookAt.set(here.x + 13 * Math.sin(heading), 0.82, -here.y - 13 * Math.cos(heading));
    let fov = trackFov;
    let turn = 0;

    if (destinationProgress > 0 && destination === "chess") {
      turn = THREE.MathUtils.smootherstep(destinationProgress, 0, 0.62);
      const approach = THREE.MathUtils.smootherstep(destinationProgress, 0.23, 1);
      const portrait = 1 - THREE.MathUtils.smoothstep(camera.aspect, 0.54, 1.05);
      chess.plaza.localToWorld(chessPosition.set(-3.55 - 0.55 * portrait, 6.1 + 0.25 * portrait, 0));
      camera.position.lerp(chessPosition, approach);
      lookAt.lerp(chess.focus, turn);
      const plazaFov = Math.max(46, THREE.MathUtils.radToDeg(2 * Math.atan(0.51 / camera.aspect)));
      fov = THREE.MathUtils.lerp(trackFov, plazaFov, approach);
    } else if (destinationProgress > 0 && (destination === "math" || destination === "research" || destination === "hobbies")) {
      turn = THREE.MathUtils.smootherstep(destinationProgress, 0, 0.62);
      const approach = THREE.MathUtils.smootherstep(destinationProgress, 0.23, 1);
      const exhibit = pavilionViews[destination];
      camera.position.lerp(exhibit.camera, approach);
      lookAt.lerp(exhibit.focus, turn);
      const pavilionFov = Math.max(46, THREE.MathUtils.radToDeg(2 * Math.atan(0.49 / camera.aspect)));
      fov = THREE.MathUtils.lerp(trackFov, pavilionFov, approach);
    } else if (destinationProgress > 0) {
      const { bay } = circuitStops[destination];
      const atField = destination === "vex";
      turn = THREE.MathUtils.smootherstep(destinationProgress, 0, 0.62);
      const approach = THREE.MathUtils.smootherstep(destinationProgress, 0.23, 1);
      const wideView = THREE.MathUtils.smoothstep(camera.aspect, 0.58, 1.14);
      const horizontalFraming = THREE.MathUtils.lerp(atField ? 0.85 : 1.19, 0.67, wideView);
      const interiorFov = Math.max(49, THREE.MathUtils.radToDeg(2 * Math.atan(horizontalFraming / camera.aspect)));
      const entranceOffset = atField ? THREE.MathUtils.lerp(-1.45, -3.6, wideView) : THREE.MathUtils.lerp(1.66, -2.05, wideView);
      const cameraHeight = atField ? THREE.MathUtils.lerp(3.88, 4.4, wideView) : 2.16;
      camera.position.x = THREE.MathUtils.lerp(camera.position.x, GARAGE_FRONT + entranceOffset, approach);
      camera.position.y = THREE.MathUtils.lerp(camera.position.y, cameraHeight, approach);
      camera.position.z = THREE.MathUtils.lerp(camera.position.z, -bay - (atField ? 3.25 : 0), approach);
      lookAt.x = THREE.MathUtils.lerp(lookAt.x, GARAGE_FRONT + (atField ? 6.05 : 6.7), turn);
      lookAt.y = THREE.MathUtils.lerp(lookAt.y, atField ? 1.22 : 1.95, turn);
      lookAt.z = THREE.MathUtils.lerp(lookAt.z, -bay + (atField ? 0.05 : 0), turn);
      fov = THREE.MathUtils.lerp(trackFov, interiorFov, approach);
    }

    if (replayProgress > 0) {
      const bay = circuitStops.vex.bay;
      const blend = THREE.MathUtils.smootherstep(replayProgress, 0, 1);
      camera.position.x = THREE.MathUtils.lerp(camera.position.x, GARAGE_FRONT - 0.95, blend);
      camera.position.y = THREE.MathUtils.lerp(camera.position.y, 9.3, blend);
      camera.position.z = THREE.MathUtils.lerp(camera.position.z, -bay - 5.3, blend);
      lookAt.x = THREE.MathUtils.lerp(lookAt.x, GARAGE_FRONT + 5.08, blend);
      lookAt.y = THREE.MathUtils.lerp(lookAt.y, 0.34, blend);
      lookAt.z = THREE.MathUtils.lerp(lookAt.z, -bay - 0.65, blend);
      const replayFov = Math.max(48, THREE.MathUtils.radToDeg(2 * Math.atan(0.45 / camera.aspect)));
      fov = THREE.MathUtils.lerp(fov, replayFov, blend);
    }

    const doorProgress = destination === "cmr" ? THREE.MathUtils.smootherstep(destinationProgress, 0.22, 0.84) : 0;
    garage.door.visible = doorProgress < 1;
    garage.door.scale.y = Math.max(0.01, 1 - doorProgress);
    cockpit.position.y = -0.14 - turn * 1.8;
    cockpit.visible = turn < 0.95;
    camera.lookAt(lookAt);
    camera.fov = fov;
    camera.updateProjectionMatrix();
    const garageSettled = destinationProgress === 1 && insideDestination && destination === "cmr";
    const chessSettled = destinationProgress === 1 && insideDestination && destination === "chess";
    const mathSettled = destinationProgress === 1 && insideDestination && destination === "math";
    const researchSettled = destinationProgress === 1 && insideDestination && destination === "research";
    const vexSettled = destinationProgress === 1 && insideDestination && destination === "vex" && !replayActive && replayProgress === 0;
    if (garageSettled || chessSettled || mathSettled || researchSettled || vexSettled) {
      scene.updateMatrixWorld();
      renderer.getSize(viewport);
    }
    if (garageSettled || panelsProjected) {
      for (const [id, title] of garage.titles) {
        const projection = garageSettled ? projectPanel(garage.screens[id], camera, viewport) : null;
        onPanelProjection(id, projection);
        // In-world titles remain visible through camera motion and respect scene occlusion.
        title.visible = !projection;
      }
    }
    panelsProjected = garageSettled;
    if (chessSettled || chessBoardProjected) {
      onPanelProjection("chess-board", chessSettled ? projectPanel(chess.board, camera, viewport) : null);
    }
    chessBoardProjected = chessSettled;
    if (mathSettled || mathSculptureProjected) {
      onPanelProjection("math-sculpture", mathSettled ? projectPanel(math.hitArea, camera, viewport) : null);
    }
    mathSculptureProjected = mathSettled;
    if (researchSettled || researchPostersProjected) {
      for (const { id, mesh } of research.posters) {
        onPanelProjection(id, researchSettled ? projectPanel(mesh, camera, viewport) : null);
      }
    }
    researchPostersProjected = researchSettled;
    if (vexSettled) {
      const { exhibitPlane, exhibitBottom } = competition;
      const halfHeight = exhibitPlane.geometry.parameters.height / 2;
      exhibitPlane.scale.setScalar(1);
      exhibitPlane.position.y = exhibitBottom + halfHeight;
      exhibitPlane.updateMatrixWorld();
      let projection = projectPanel(exhibitPlane, camera, viewport);
      if (projection) {
        // Keep the button legible on narrow displays while anchoring the lower edge above the ladder.
        const scale = Math.max(1, 164 / projection.width, 44 / projection.height);
        if (scale > 1) {
          exhibitPlane.scale.setScalar(scale);
          exhibitPlane.position.y = exhibitBottom + halfHeight * scale;
          exhibitPlane.updateMatrixWorld();
          projection = projectPanel(exhibitPlane, camera, viewport);
        }
      }
      onVexExhibitProjection(projection);
    } else if (vexExhibitProjected) {
      onVexExhibitProjection(null);
    }
    vexExhibitProjected = vexSettled;
    renderer.render(scene, camera);
  }

  function animate(now: number) {
    const elapsed = previous ? Math.min(now - previous, 40) : 16;
    previous = now;
    let arrive: (() => void) | undefined;
    if (travel && destinationProgress === 0 && replayProgress === 0) {
      const journey = travel;
      journey.elapsed = Math.min(journey.elapsed + elapsed, journey.duration);
      const progress = THREE.MathUtils.smootherstep(journey.elapsed, 0, journey.duration);
      position = target = THREE.MathUtils.lerp(journey.start, journey.end, progress);
      journey.onPosition(position);
      if (journey.elapsed === journey.duration) {
        travel = null;
        arrive = journey.onArrival;
      }
    } else if (!travel) {
      position += (target - position) * (1 - Math.exp(-elapsed / 105));
    }
    const trackDone = Math.abs(target - position) < 0.015;
    if (trackDone) position = target;

    const entranceStep = insideDestination ? elapsed / entranceDuration : -elapsed / (travel ? 500 : 820);
    destinationProgress = THREE.MathUtils.clamp(destinationProgress + entranceStep, 0, 1);
    const replayTarget = Number(replayActive);
    if (replayProgress !== replayTarget) {
      const replayStep = replayActive ? elapsed / 850 : -elapsed / 450;
      replayProgress = THREE.MathUtils.clamp(replayProgress + replayStep, 0, 1);
      if (replayProgress === 0) competition.setRun(null);
    }

    render();
    arrive?.();
    const replayDone = replayProgress === Number(replayActive);
    if (replayDone) finishReplayCameraMove();
    const destinationDone = destinationProgress === Number(insideDestination) && replayDone;
    frame = trackDone && destinationDone && !travel ? 0 : requestAnimationFrame(animate);
  }

  function pause() {
    cancelAnimationFrame(frame);
    frame = 0;
    previous = 0;
  }

  function setPosition(distance: number, instant = false) {
    target = distance;
    if (instant) {
      if (destinationProgress === Number(insideDestination) && replayProgress === Number(replayActive) && !travel) pause();
      position = target;
      render();
    } else if (Math.abs(target - position) >= 0.015) {
      requestFrame();
    }
  }

  function requestFrame() {
    if (frame) return;
    previous = 0;
    frame = requestAnimationFrame(animate);
  }

  function setDestination(id: CircuitStopId | null, instant = false, fromTravel = false) {
    insideDestination = id !== null;
    entranceDuration = fromTravel ? 680 : 1100;
    if (id !== "vex") {
      replayActive = false;
      onReplayCameraSettled = undefined;
      if (instant && replayProgress > 0) {
        replayProgress = 0;
        competition.setRun(null);
      }
    }
    if (id && id !== destination) {
      destination = id;
      destinationProgress = 0;
    }
    if (instant) {
      destinationProgress = Number(insideDestination);
      render();
    } else if (destinationProgress !== Number(insideDestination) || replayProgress !== Number(replayActive)) {
      requestFrame();
    }
  }

  function finishReplayCameraMove() {
    const onSettled = onReplayCameraSettled;
    onReplayCameraSettled = undefined;
    onSettled?.();
  }

  function resize() {
    const { clientWidth: width, clientHeight: height } = canvas;
    if (!width || !height) return;
    camera.aspect = width / height;
    // Keep enough horizontal room on portrait screens with a fixed lens for the whole drive.
    const portraitFov = THREE.MathUtils.radToDeg(2 * Math.atan(0.6 / camera.aspect));
    trackFov = THREE.MathUtils.clamp(portraitFov, 60, 110);
    renderer.setSize(width, height, false);
    render();
  }

  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();

  function hitDestination(clientX: number, clientY: number): CircuitStopId | null {
    const { left, top, width, height } = canvas.getBoundingClientRect();
    pointer.set((clientX - left) / width * 2 - 1, 1 - (clientY - top) / height * 2);
    ray.setFromCamera(pointer, camera);
    const [hit] = ray.intersectObjects(clickRegions, false);
    return hit ? stopByRegion.get(hit.object) ?? null : null;
  }

  return {
    setPosition,
    setDestination,
    setSunElevation(elevation: number) {
      updateSky(elevation);
      render();
    },
    travelTo(id: CircuitStopId, onPosition: (distance: number) => void, onArrival: () => void) {
      const end = circuitStops[id].stop;
      travel = {
        start: position,
        end,
        elapsed: 0,
        duration: THREE.MathUtils.clamp(480 + Math.abs(end - position) * 5.2, 540, 1150),
        onPosition,
        onArrival,
      };
      target = position;
      setDestination(null);
      // Freeze any remaining manual-scroll easing during the exit and sync to the rendered position.
      onPosition(position);
      requestFrame();
    },
    cancelTravel() {
      travel = null;
    },
    setVexReplayView(active: boolean, instant: boolean, onSettled: () => void) {
      replayActive = active;
      onReplayCameraSettled = onSettled;
      if (active) competition.setRun(0);
      if (instant || replayProgress === Number(active)) {
        replayProgress = Number(active);
        if (!active) competition.setRun(null);
        render();
        finishReplayCameraMove();
      } else {
        requestFrame();
      }
    },
    setVexReplayTime(time: number) {
      if (!replayActive) return;
      competition.setRun(time);
      render();
    },
    hitDestination,
    destroy() {
      pause();
      observer.disconnect();
      scene.traverse((object) => {
        if (!(object instanceof THREE.Mesh)) return;
        if (object instanceof THREE.InstancedMesh) object.dispose();
        object.geometry.dispose();
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        for (const material of materials) {
          if (material instanceof THREE.MeshBasicMaterial || material instanceof THREE.MeshStandardMaterial) material.map?.dispose();
          material.dispose();
        }
      });
      renderer.dispose();
    },
  };
}
