import * as THREE from "three";
import silverstone from "@/data/silverstone-lines.json";
import { cmrGarage, projectStations, RACING_LINE_OFFSET, TRACK_HALF_WIDTH, TRACK_LENGTH, trackHeading, trackPoint } from "./track";

const GARAGE_FRONT = 10.75;
const GARAGE_DEPTH = 11.1;
const GARAGE_WIDTH = 15.6;

function paint(color: number, roughness = 0.88) {
  return new THREE.MeshStandardMaterial({ color, roughness });
}

function box(parent: THREE.Object3D, material: THREE.Material, size: number[], position: number[]) {
  const [width, height, depth] = size;
  const [x, y, z] = position;
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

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
  const end = TRACK_LENGTH + 28;
  const asphalt = paint(0x383f48);
  const apron = paint(0x696e6c);
  const concrete = paint(0xd9d4be);
  const white = paint(0xefeee2);
  const red = paint(0xa43e42);
  const guide = new THREE.MeshBasicMaterial({ color: 0x2589ed });
  const guideEdge = new THREE.MeshBasicMaterial({ color: 0x205a9d });

  box(scene, paint(0x707769), [700, 0.2, 700], [0, -0.13, -90]);
  ribbon(scene, apron, -20, end, -7.4, 9.7, 0);
  ribbon(scene, asphalt, -20, end, -TRACK_HALF_WIDTH, TRACK_HALF_WIDTH, 0.014);
  ribbon(scene, white, -20, end, -5.22, -5.11, 0.024);
  ribbon(scene, white, -20, end, 5.11, 5.22, 0.024);
  ribbon(scene, guideEdge, -20, end, RACING_LINE_OFFSET - 0.235, RACING_LINE_OFFSET + 0.235, 0.027);
  ribbon(scene, guide, -20, end, RACING_LINE_OFFSET - 0.145, RACING_LINE_OFFSET + 0.145, 0.029);
  box(scene, concrete, [16, 0.2, 25], [15.4, 0.02, -cmrGarage.bay]);

  for (let distance = 3; distance < 104; distance += 5) {
    ribbon(scene, white, distance, distance + 2.4, 6.44, 6.53, 0.038);
  }

  for (let distance = 96; distance < end; distance += 2.3) {
    const material = Math.round((distance - 96) / 2.3) % 2 === 0 ? red : white;
    ribbon(scene, material, distance, distance + 2.3, 5.24, 5.88, 0.04);
  }

  for (let row = 0; row < 2; row += 1) {
    for (let column = 0; column < 12; column += 1) {
      if ((row + column) % 2 === 0) {
        ribbon(scene, white, 9 + row * 0.44, 9 + (row + 1) * 0.44, -5.1 + column * 0.85, -4.25 + column * 0.85, 0.034);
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

function canvasPanel(width: number, height: number, draw: (context: CanvasRenderingContext2D, width: number, height: number) => void, anisotropy = 1) {
  const canvas = document.createElement("canvas");
  canvas.height = 320;
  canvas.width = Math.min(4096, Math.round(canvas.height * width / height));
  const context = canvas.getContext("2d");
  const material = new THREE.MeshBasicMaterial({ color: 0x18252e, toneMapped: false });

  if (context) {
    draw(context, canvas.width, canvas.height);
    material.color.set(0xffffff);
    material.map = new THREE.CanvasTexture(canvas);
    material.map.colorSpace = THREE.SRGBColorSpace;
    material.map.anisotropy = anisotropy;
  }

  return new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
}

function signPanel(lines: readonly string[], width: number, height: number, { trimColor = "#f4b962", fontSize = 108, anisotropy = 1 } = {}) {
  return canvasPanel(width, height, (context, panelWidth, panelHeight) => {
    context.fillStyle = "#18252e";
    context.fillRect(0, 0, panelWidth, panelHeight);
    context.fillStyle = trimColor;
    context.fillRect(0, 0, panelWidth, 12);
    context.fillStyle = "#f6f3ea";
    context.font = `700 ${fontSize}px sans-serif`;
    context.textAlign = "center";
    context.textBaseline = "middle";
    lines.forEach((line, row) => {
      const y = 164 + (row - (lines.length - 1) / 2) * 112;
      context.fillText(line, panelWidth / 2, y, panelWidth - 40);
    });
  }, anisotropy);
}

function mountPanel<T extends THREE.Mesh>(parent: THREE.Group, panel: T, x: number, y: number): T {
  panel.position.set(x, y, 0);
  panel.rotation.y = -Math.PI / 2;
  parent.add(panel);
  return panel;
}

function trajectoryMonitor(anisotropy: number) {
  const screen = canvasPanel(2.63, 1.39, (context, width, height) => {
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

  const { width, height } = screen.geometry.parameters;
  const title = canvasPanel(width, height, (context, panelWidth, panelHeight) => {
    context.fillStyle = "#eef7fe";
    context.font = `750 ${panelWidth * 0.079}px sans-serif`;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(projectStations[0].sign.join(" "), panelWidth / 2, panelHeight * 0.14, panelWidth * 0.92);
  }, anisotropy);
  title.material.transparent = true;
  title.material.depthWrite = false;
  title.position.z = 0.003;
  screen.add(title);

  return { screen, title };
}

function localizationMonitor(anisotropy: number) {
  return canvasPanel(2.53, 1.18, (context, width, height) => {
    context.fillStyle = "#10232e";
    context.fillRect(0, 0, width, height);
    context.fillStyle = "#72dfd0";
    context.fillRect(0, 0, width, 10);
    context.fillStyle = "#eef7fe";
    context.font = `750 ${width * 0.079}px sans-serif`;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText("EKF Localization", width / 2, height * 0.155);

    context.save();
    context.translate(width / 2, height * 0.62);
    context.rotate(-0.3);
    context.strokeStyle = "#72dfd0";
    context.fillStyle = "#72dfd022";
    context.lineWidth = 5;
    context.beginPath();
    context.ellipse(0, 0, width * 0.21, height * 0.22, 0, 0, 2 * Math.PI);
    context.fill();
    context.stroke();
    context.fillStyle = "#72dfd0";
    context.beginPath();
    context.moveTo(33, 0);
    context.lineTo(-23, -17);
    context.lineTo(-12, 0);
    context.lineTo(-23, 17);
    context.closePath();
    context.fill();
    context.restore();
  }, anisotropy);
}

function placeholderBoard(title: string, design: "slam" | "leadership") {
  return canvasPanel(2.53, 2.21, (context, width, height) => {
    context.scale(width / 400, height / 320);
    context.fillStyle = design === "leadership" ? "#e5e1d5" : "#dbe5e7";
    context.fillRect(0, 0, 400, 320);
    context.fillStyle = design === "leadership" ? "#773f43" : "#223743";
    context.fillRect(0, 0, 400, 57);
    context.fillStyle = "#f5f5ef";
    context.font = "bold 33px sans-serif";
    context.fillText(title, 18, 40, 364);

    if (design === "slam") {
      const nodes = [[65, 190], [100, 118], [199, 102], [302, 128], [334, 223], [260, 257], [155, 243], [65, 190]];
      context.beginPath();
      nodes.forEach(([x, y]) => context.lineTo(x, y));
      context.strokeStyle = "#446b7b";
      context.lineWidth = 5;
      context.stroke();
      for (const [x, y] of nodes) {
        context.beginPath();
        context.arc(x, y, 10, 0, Math.PI * 2);
        context.fillStyle = "#326e8d";
        context.fill();
      }
      return;
    }

    ["Plan", "Build", "Test"].forEach((column, index) => {
      const x = 16 + index * 128;
      context.fillStyle = "#cecac0";
      context.fillRect(x, 81, 112, 211);
      context.fillStyle = "#362e2d";
      context.font = "bold 22px sans-serif";
      context.fillText(column, x + 12, 112);
      context.fillStyle = ["#edc889", "#aac8d1", "#d5a5a0"][index];
      context.fillRect(x + 12, 132, 81, 38);
      context.fillRect(x + 12, 186, 81, 38);
    });
  });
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
  const coneGeometry = new THREE.CylinderGeometry(0.048, 0.23, 0.55, 12);
  const garage = new THREE.Group();
  garage.name = "cmr-garage";
  garage.position.set(GARAGE_FRONT, 0.14, -cmrGarage.bay);
  scene.add(garage);

  const interior = new THREE.Group();
  interior.name = "interior";
  garage.add(interior);
  box(garage, roof, [12.9, 0.27, GARAGE_WIDTH + 0.8], [5.4, 4.59, 0]);
  box(garage, fascia, [0.65, 1.16, GARAGE_WIDTH + 0.48], [-0.66, 4.03, 0]);
  box(garage, raceRed, [0.08, 0.085, GARAGE_WIDTH + 0.48], [-1.02, 3.49, 0]);
  box(interior, concrete, [GARAGE_DEPTH + 0.2, 0.08, GARAGE_WIDTH], [GARAGE_DEPTH / 2, 0, 0]);
  box(interior, innerWall, [0.25, 4.05, GARAGE_WIDTH], [GARAGE_DEPTH, 2.02, 0]);
  box(interior, wallBase, [0.025, 0.55, 12.8], [GARAGE_DEPTH - 0.14, 0.31, 0]);
  box(interior, ceiling, [GARAGE_DEPTH, 0.16, 13.13], [GARAGE_DEPTH / 2, 3.99, 0]);
  for (const side of [-1, 1]) {
    box(garage, wall, [GARAGE_DEPTH, 4.05, 1.45], [GARAGE_DEPTH / 2, 2.02, side * 7.075]);
    box(garage, fascia, [GARAGE_DEPTH + 0.78, 0.56, 0.19], [5.24, 4.27, side * 7.8]);
    box(garage, raceRed, [GARAGE_DEPTH + 1.42, 0.085, 0.08], [5.27, 3.49, side * 7.84]);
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
  const doorFace = box(door, doorPaint, [0.14, 3.23, 12.46], [0.11, -1.61, 0]);
  for (let row = 0; row < 13; row += 1) {
    box(door, slat, [0.055, 0.072, 12.3], [0.026, -3 + row * 0.238, 0]);
  }
  box(door, doorTrack, [0.14, 0.11, 12.44], [0.068, -3.14, 0]);

  const blade = signPanel(["Carnegie Mellon", "Racing"], 4.9, 1.5, {
    trimColor: "#b7333e",
    fontSize: 132,
    anisotropy: signAnisotropy,
  });
  blade.position.set(-2.35, 3.79, 8.37);
  garage.add(blade);
  box(garage, fascia, [5.02, 1.62, 0.18], [-2.35, 3.79, 8.25]);
  box(garage, doorTrack, [1.08, 0.18, 0.56], [-0.28, 3.79, 8.02]);

  const { screen: trajectoryScreen, title: monitorTitle } = trajectoryMonitor(signAnisotropy);
  const screens = {
    "trajectory-optimization": trajectoryScreen,
    localization: localizationMonitor(signAnisotropy),
  };
  projectStations.forEach((project, index) => {
    const station = new THREE.Group();
    station.name = project.id;
    station.position.set(GARAGE_DEPTH - 0.95, 0, (index - (projectStations.length - 1) / 2) * 3.08);
    interior.add(station);

    box(station, fascia, [0.32, 0.12, 2.17], [-1.06, 3.82, 0]);
    box(station, ceilingLight, [0.22, 0.055, 2.01], [-1.06, 3.746, 0]);
    const workLight = new THREE.PointLight(0xffce99, 20, 5.8);
    workLight.position.set(-1.06, 3.64, 0);
    station.add(workLight);
    if (project.id === "trajectory-optimization") {
      box(station, doorTrack, [1.5, 1.05, 2.75], [-0.23, 0.55, 0]);
      box(station, roof, [1.68, 0.14, 2.86], [-0.23, 1.12, 0]);
      box(station, fascia, [0.22, 1.51, 2.75], [0.26, 1.98, 0]);
      mountPanel(station, screens[project.id], 0.14, 1.98);
    } else if (project.id === "localization") {
      box(station, roof, [1.38, 0.11, 2.55], [-0.19, 1.12, 0]);
      box(station, wallBase, [0.96, 1.06, 0.66], [-0.19, 0.57, 0.86]);
      box(station, doorTrack, [1.04, 1.06, 0.11], [-0.19, 0.57, -0.95]);
      box(station, fascia, [0.16, 1.28, 2.63], [0.4, 2.2, 0]);
      mountPanel(station, screens[project.id], 0.31, 2.2);
      const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.08, 10, 24), fascia);
      wheel.rotation.y = Math.PI / 2;
      wheel.position.set(-0.51, 1.52, -0.68);
      station.add(wheel);
      const testCone = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.17, 0.42, 12), coneMaterial);
      testCone.position.set(-0.5, 1.39, 0.65);
      station.add(testCone);
      box(station, slat, [0.48, 0.1, 0.37], [-0.53, 1.23, 0.01]);
    } else {
      const isSlam = project.id === "slam";
      const boardHeight = isSlam ? 2.06 : 2.24;
      const board = placeholderBoard(project.sign.join(" "), isSlam ? "slam" : "leadership");
      const boardY = isSlam ? 2.25 : 2.01;
      board.scale.y = boardHeight / 2.21;
      box(station, isSlam ? slat : raceRed, [0.13, boardHeight + 0.11, 2.64], [0.67, boardY, 0]);
      mountPanel(station, board, 0.59, boardY);
      if (isSlam) {
        box(station, slat, [0.29, 0.08, 2.4], [0.53, 1.15, 0]);
      } else {
        for (const side of [-1, 1]) {
          box(station, doorTrack, [0.12, 1.45, 0.12], [0.53, 0.78, side]);
          box(station, doorTrack, [0.65, 0.07, 0.16], [0.39, 0.07, side]);
        }
      }
    }
  });

  return { door, hotspots: [doorFace, blade], screens, monitorTitle };
}

function buildBackdrop(scene: THREE.Scene) {
  const ridge = paint(0x788984);
  ridge.flatShading = true;
  for (const [x, z, width, height, depth] of [
    [-170, -173, 74, 31, 48], [-106, -199, 79, 24, 55], [-35, -237, 75, 32, 56],
    [40, -248, 81, 27, 57], [121, -258, 73, 34, 57], [208, -272, 84, 38, 62], [261, -229, 63, 30, 48],
  ]) {
    const hill = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), ridge);
    hill.position.set(x, 0, z);
    hill.scale.set(width, height, depth);
    scene.add(hill);
  }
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

type MonitorBounds = [left: number, top: number, width: number, height: number];
export type ExhibitId = "trajectory-optimization" | "localization";

export function createCircuitScene(canvas: HTMLCanvasElement, onMonitorBounds: (id: ExhibitId, bounds: MonitorBounds | null) => void) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.65));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.32;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xa5b3b5, 61, 280);
  scene.add(new THREE.HemisphereLight(0xdce9ff, 0x8c7a62, 2.15));
  const sun = new THREE.DirectionalLight(0xffe0b1, 2.45);
  sun.position.set(-45, 27, 32);
  scene.add(sun);

  const camera = new THREE.PerspectiveCamera(60, 1, 0.07, 420);
  const ray = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const lookAt = new THREE.Vector3();
  scene.add(camera);
  buildRoad(scene);
  const signAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()) || 1;
  const { door, hotspots, screens, monitorTitle } = buildGarage(scene, signAnisotropy);
  const exhibitIds = Object.keys(screens) as ExhibitId[];
  buildBackdrop(scene);
  const cockpit = buildCockpit(camera);

  let position = 0;
  let target = 0;
  let frame = 0;
  let previous = 0;
  let garageProgress = 0;
  let garageOpen = false;
  let monitorsInteractive = false;

  function projectMonitorBounds(monitor: (typeof screens)[ExhibitId]): MonitorBounds | null {
    const { width, height } = monitor.geometry.parameters;
    const corners = [-1, 1].flatMap((x) => [-1, 1].map((y) => (
      monitor.localToWorld(new THREE.Vector3(x * width / 2, y * height / 2, 0)).project(camera)
    )));
    const left = Math.max(0, Math.min(...corners.map(({ x }) => (1 + x) * 50)));
    const right = Math.min(100, Math.max(...corners.map(({ x }) => (1 + x) * 50)));
    const top = Math.max(0, Math.min(...corners.map(({ y }) => (1 - y) * 50)));
    const bottom = Math.min(100, Math.max(...corners.map(({ y }) => (1 - y) * 50)));
    return right > left && bottom > top ? [left, top, right - left, bottom - top] : null;
  }

  function render() {
    const here = trackPoint(position, RACING_LINE_OFFSET);
    const heading = trackHeading(position);
    camera.position.set(here.x, 1.74, -here.y);
    lookAt.set(here.x + 13 * Math.sin(heading), 0.82, -here.y - 13 * Math.cos(heading));
    const trackFov = camera.aspect < 0.8 ? 77 : 60;
    let fov = trackFov;
    let turn = 0;

    if (garageProgress > 0) {
      turn = THREE.MathUtils.smootherstep(garageProgress, 0, 0.62);
      const approach = THREE.MathUtils.smootherstep(garageProgress, 0.23, 1);
      const garageFov = Math.max(49, THREE.MathUtils.radToDeg(2 * Math.atan(0.67 / camera.aspect)));
      const standOff = THREE.MathUtils.lerp(0.42, 2.05, THREE.MathUtils.smoothstep(camera.aspect, 0.55, 1.5));
      camera.position.x = THREE.MathUtils.lerp(camera.position.x, GARAGE_FRONT - standOff, approach);
      camera.position.y = THREE.MathUtils.lerp(camera.position.y, 2.16, approach);
      camera.position.z = THREE.MathUtils.lerp(camera.position.z, -cmrGarage.bay, approach);
      lookAt.x = THREE.MathUtils.lerp(lookAt.x, GARAGE_FRONT + 6.7, turn);
      lookAt.y = THREE.MathUtils.lerp(lookAt.y, 1.95, turn);
      lookAt.z = THREE.MathUtils.lerp(lookAt.z, -cmrGarage.bay, turn);
      fov = THREE.MathUtils.lerp(trackFov, garageFov, approach);
    }

    const doorProgress = THREE.MathUtils.smootherstep(garageProgress, 0.22, 0.84);
    door.visible = doorProgress < 1;
    door.scale.y = Math.max(0.01, 1 - doorProgress);
    cockpit.position.y = -0.14 - turn * 1.8;
    cockpit.visible = turn < 0.95;
    camera.lookAt(lookAt);
    camera.fov = fov;
    camera.updateProjectionMatrix();
    // The scene title follows the monitor and stays behind the garage door while it opens.
    const monitorInteractive = garageProgress === 1 && garageOpen;
    monitorTitle.visible = !monitorInteractive;
    renderer.render(scene, camera);
    if (monitorInteractive || monitorsInteractive) {
      for (const id of exhibitIds) {
        onMonitorBounds(id, monitorInteractive ? projectMonitorBounds(screens[id]) : null);
      }
    }
    monitorsInteractive = monitorInteractive;
  }

  function animate(now: number) {
    const elapsed = previous ? Math.min(now - previous, 40) : 16;
    previous = now;
    position += (target - position) * (1 - Math.exp(-elapsed / 105));
    const trackDone = Math.abs(target - position) < 0.015;
    if (trackDone) position = target;

    const garageStep = garageOpen ? elapsed / 1100 : -elapsed / 820;
    garageProgress = THREE.MathUtils.clamp(garageProgress + garageStep, 0, 1);
    const garageDone = garageProgress === Number(garageOpen);

    render();
    frame = trackDone && garageDone ? 0 : requestAnimationFrame(animate);
  }

  function pause() {
    cancelAnimationFrame(frame);
    frame = 0;
    previous = 0;
  }

  function setPosition(distance: number, instant = false) {
    target = distance;
    if (instant) {
      if (garageProgress === Number(garageOpen)) pause();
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

  function setGarage(open: boolean, instant = false) {
    garageOpen = open;
    if (instant) {
      garageProgress = Number(open);
      render();
    } else if (garageProgress !== Number(open)) {
      requestFrame();
    }
  }

  function resize() {
    const { clientWidth: width, clientHeight: height } = canvas;
    if (!width || !height) return;
    camera.aspect = width / height;
    renderer.setSize(width, height, false);
    render();
  }

  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();

  function hits(clientX: number, clientY: number, targets: THREE.Mesh[]) {
    const { left, top, width, height } = canvas.getBoundingClientRect();
    pointer.set((clientX - left) / width * 2 - 1, 1 - (clientY - top) / height * 2);
    ray.setFromCamera(pointer, camera);
    return ray.intersectObjects(targets, false).length > 0;
  }

  return {
    setPosition,
    setGarage,
    hitsGarage(clientX: number, clientY: number) {
      return hits(clientX, clientY, hotspots);
    },
    destroy() {
      pause();
      observer.disconnect();
      scene.traverse((object) => {
        if (!(object instanceof THREE.Mesh)) return;
        object.geometry.dispose();
        const { material } = object;
        if (material instanceof THREE.MeshBasicMaterial) material.map?.dispose();
        material.dispose();
      });
      renderer.dispose();
    },
  };
}
