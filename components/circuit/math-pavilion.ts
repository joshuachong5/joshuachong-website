import * as THREE from "three";
import { box, paint, signPanel } from "./scene-primitives";
import { circuitStops, trackPoint } from "./track";

function buildPavilionForecourt(pavilion: THREE.Group) {
  const asphalt = paint(0x686d6b);
  const stone = paint(0x8e8e79);
  const pavers = [paint(0xbab6a6), paint(0xaaa999), paint(0xb1ae9e)];

  // The short approach starts on the shoulder, clear of the track markings.
  box(pavilion, asphalt, [2.5, 0.08, 2.36], [-1.65, -0.04, 2.36]);
  for (let row = 0; row < 10; row += 1) {
    const z = (row - 4.5) * 1.18;
    for (let column = 0; column < 3; column += 1) {
      const material = column === 0 ? stone : pavers[(row + column * 2) % pavers.length];
      box(pavilion, material, [1.23, 0.02, 1.16], [0.225 + column * 1.25, 0.006, z]);
    }
    if (row === 6 || row === 7) {
      for (const x of [-2.275, -1.025]) {
        box(pavilion, pavers[row - 6], [1.23, 0.02, 1.16], [x, 0.006, z]);
      }
    }
  }

  const planter = new THREE.Group();
  planter.position.set(4.88, 0, 3.08);
  pavilion.add(planter);
  const soil = paint(0x414239);
  box(planter, stone, [2.05, 0.27, 0.96], [0, 0.135, 0]);
  box(planter, soil, [1.82, 0.02, 0.73], [0, 0.27, 0]);
  for (const side of [-1, 1]) {
    box(planter, stone, [2.1, 0.065, 0.13], [0, 0.298, side * 0.43]);
    box(planter, stone, [0.13, 0.065, 0.73], [side * 0.96, 0.298, 0]);
  }

  const foliage = new THREE.IcosahedronGeometry(1, 1);
  const greens = [paint(0x516944), paint(0x6f8053), paint(0x607349)];
  for (const [index, x, z, spread, height] of [
    [0, -0.64, 0.03, 0.24, 0.18],
    [1, -0.34, -0.13, 0.28, 0.23],
    [2, 0.02, 0.12, 0.27, 0.19],
    [0, 0.34, -0.07, 0.31, 0.24],
    [1, 0.67, 0.11, 0.21, 0.15],
  ]) {
    const shrub = new THREE.Mesh(foliage, greens[index]);
    shrub.position.set(x, 0.32, z);
    shrub.scale.set(spread, height, spread * 0.78);
    shrub.rotation.y = x * 2;
    planter.add(shrub);
  }
}

function buildPuzzleSculpture(display: THREE.Group) {
  const stone = paint(0x777c77);
  const capstone = paint(0xa6a594);
  const mount = paint(0x34423e);
  box(display, stone, [3.62, 0.58, 1.12], [0.15, 0.29, 0]);
  box(display, capstone, [3.72, 0.1, 1.2], [0.15, 0.63, 0]);
  box(display, mount, [0.24, 1.9, 0.17], [0, 1.61, -0.19]);
  box(display, mount, [0.85, 0.07, 0.17], [0.35, 2.55, -0.16]).rotation.z = 0.35;

  // Four corners and the central diamond fit together to make a square.
  const pieces = [
    { outline: [[0, 1], [1, 0], [0, -1], [-1, 0]], color: 0xbab5a0 },
    { outline: [[-1, 1], [0, 1], [-1, 0]], color: 0x4b8c80 },
    { outline: [[-1, -1], [-1, 0], [0, -1]], color: 0x976047 },
    { outline: [[1, -1], [0, -1], [1, 0]], color: 0x56766e },
    { outline: [[1, 1], [0, 1], [1, 0]], color: 0xc59253, offset: [0.46, 0.31], angle: -0.13 },
  ];

  for (const { outline, color, offset = [0, 0], angle = 0 } of pieces) {
    const center = new THREE.Vector2();
    for (const [x, y] of outline) center.add(new THREE.Vector2(x, y));
    center.divideScalar(outline.length);
    const points = outline.map(([x, y]) => new THREE.Vector2(x, y).lerp(center, 0.11).sub(center));
    const geometry = new THREE.ExtrudeGeometry(new THREE.Shape(points), {
      depth: 0.19,
      bevelThickness: 0.025,
      bevelSize: 0.022,
      bevelSegments: 2,
      steps: 1,
    });
    const material = new THREE.MeshStandardMaterial({ color, roughness: 0.39, metalness: 0.28 });
    const piece = new THREE.Mesh(geometry, material);
    piece.position.set(center.x + offset[0], 1.64 + center.y + offset[1], -0.07);
    piece.rotation.z = angle;
    display.add(piece);
  }

  const fill = new THREE.PointLight(0xffddaa, 12, 5.5);
  fill.position.set(-1.1, 2.5, 2.15);
  display.add(fill);

  const hitArea = new THREE.Mesh(new THREE.PlaneGeometry(3.52, 3.13));
  hitArea.position.set(0.15, 1.75, 0.58);
  hitArea.visible = false;
  display.add(hitArea);
  return hitArea;
}

export function buildMathPavilion(scene: THREE.Scene, anisotropy: number) {
  const { label, bay } = circuitStops.math;
  const origin = trackPoint(bay, 9.6);
  const pavilion = new THREE.Group();
  pavilion.position.set(origin.x, 0.08, -origin.y);
  pavilion.rotation.y = -origin.heading;
  scene.add(pavilion);

  const concrete = paint(0xa9a79c);
  const steel = paint(0x2b3944);
  const wood = paint(0x967449);

  box(pavilion, concrete, [7.6, 0.14, 11.8], [3.4, -0.07, 0]);
  buildPavilionForecourt(pavilion);

  const display = new THREE.Group();
  display.position.set(5.48, 0, 0);
  display.rotation.y = -Math.PI / 2 + 0.27;
  pavilion.add(display);

  const hitArea = buildPuzzleSculpture(display);

  const bench = new THREE.Group();
  bench.position.set(5.1, 0, -4.0);
  pavilion.add(bench);
  box(bench, wood, [0.78, 0.12, 2.32], [0, 0.49, 0]);
  for (const z of [-0.9, 0.9]) {
    box(bench, steel, [0.59, 0.43, 0.14], [0, 0.215, z]);
  }

  const notebook = new THREE.Group();
  notebook.position.set(0, 0.55, -0.25);
  notebook.rotation.y = -0.21;
  bench.add(notebook);
  const paper = paint(0xf3e6c8);
  const ink = paint(0x798378);
  box(notebook, steel, [0.63, 0.026, 0.44], [0, 0.014, 0]);
  for (const side of [-1, 1]) {
    const page = box(notebook, paper, [0.3, 0.033, 0.41], [side * 0.15, 0.036, 0]);
    page.rotation.z = side * -0.065;
    for (const z of [-0.1, -0.033, 0.033, 0.1]) {
      box(page, ink, [0.23, 0.001, 0.003], [0, 0.017, z]);
    }
  }
  const pencil = box(notebook, wood, [0.022, 0.022, 0.32], [0.39, 0.02, 0.02]);
  pencil.rotation.y = -0.29;

  const roadside = new THREE.Group();
  roadside.position.set(0.1, 0, 5.4);
  roadside.rotation.y = -0.55;
  pavilion.add(roadside);
  const sign = signPanel([label], 3.1, 0.62, { trimColor: "#d3a96e", fontSize: 116, anisotropy });
  sign.position.set(0, 2.2, 0.08);
  roadside.add(sign);
  box(roadside, steel, [3.22, 0.74, 0.15], [0, 2.2, 0]);
  for (const x of [-1.27, 1.27]) {
    box(roadside, steel, [0.12, 1.88, 0.12], [x, 0.94, 0]);
  }

  return {
    camera: pavilion.localToWorld(new THREE.Vector3(-1.2, 2.32, 4.65)),
    focus: display.localToWorld(new THREE.Vector3(0.15, 1.6, 0)),
    hitArea,
    hotspots: [sign],
  };
}
