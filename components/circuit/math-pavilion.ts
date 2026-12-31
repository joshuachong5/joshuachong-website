import * as THREE from "three";
import { box, paint } from "./scene-primitives";
import { circuitStops, trackPoint } from "./track";

// Four corners and the central diamond fit together to make a square.
const puzzlePieces = [
  { outline: [[0, 1], [1, 0], [0, -1], [-1, 0]], color: 0xbab5a0 },
  { outline: [[-1, 1], [0, 1], [-1, 0]], color: 0x4b8c80 },
  { outline: [[-1, -1], [-1, 0], [0, -1]], color: 0x976047 },
  { outline: [[1, -1], [0, -1], [1, 0]], color: 0x56766e },
  { outline: [[1, 1], [0, 1], [1, 0]], color: 0xc59253, offset: [0.46, 0.31], angle: -0.13 },
];

function buildPavilionForecourt(pavilion: THREE.Group) {
  const asphalt = paint(0x686d6b);
  const stone = paint(0x8e8e79);
  const pavers = [paint(0xbab6a6), paint(0xaaa999), paint(0xb1ae9e)];

  // The short approach starts on the shoulder, clear of the track markings.
  box(pavilion, asphalt, [2.5, 0.08, 2.36], [-1.65, -0.04, 2.36]);
  for (let row = 0; row < 10; row += 1) {
    const z = (row - 4.5) * 1.18;
    const firstColumn = row === 6 || row === 7 ? -2 : 0;
    for (let column = firstColumn; column < 4; column += 1) {
      const material = column === 0 ? stone : pavers[(row + column * 2) % pavers.length];
      box(pavilion, material, [1.23, 0.02, 1.16], [0.225 + column * 1.25, 0.006, z]);
    }
  }

  const wallStone = paint(0x777e7c);
  const wallCap = paint(0xa7aca7);
  for (const { x, z, length, height } of [
    { x: 3.45, z: -5.46, length: 4.8, height: 0.6 },
    { x: 4.95, z: 4.67, length: 2.75, height: 0.44 },
  ]) {
    const blockLength = length / 3;
    for (const block of [-1, 0, 1]) {
      const center = x + block * blockLength;
      box(pavilion, wallStone, [blockLength - 0.025, height, 0.42], [center, height / 2, z]);
      box(pavilion, wallCap, [blockLength - 0.012, 0.075, 0.49], [center, height + 0.0375, z]);
    }
  }

  const planter = new THREE.Group();
  planter.position.set(5.27, 0, 3.53);
  pavilion.add(planter);
  const soil = paint(0x414239);
  box(planter, stone, [3.0, 0.27, 0.96], [0, 0.135, 0]);
  box(planter, soil, [2.76, 0.02, 0.73], [0, 0.27, 0]);
  for (const side of [-1, 1]) {
    box(planter, stone, [3.05, 0.065, 0.13], [0, 0.298, side * 0.43]);
    box(planter, stone, [0.13, 0.065, 0.73], [side * 1.46, 0.298, 0]);
  }

  const foliage = new THREE.IcosahedronGeometry(1, 1);
  const greens = [paint(0x516944), paint(0x6f8053), paint(0x607349)];
  for (const [index, x, z, spread, height] of [
    [0, -1.08, 0.03, 0.27, 0.18],
    [1, -0.71, -0.13, 0.28, 0.23],
    [2, 0.02, 0.12, 0.27, 0.19],
    [0, 0.34, -0.07, 0.31, 0.24],
    [1, 0.93, 0.11, 0.25, 0.15],
  ]) {
    const shrub = new THREE.Mesh(foliage, greens[index]);
    shrub.position.set(x, 0.32, z);
    shrub.scale.set(spread, height, spread * 0.78);
    shrub.rotation.y = x * 2;
    planter.add(shrub);
  }

  const blades: number[] = [];
  for (const [x, z, height] of [[-1.19, -0.14, 0.34], [-0.36, 0.13, 0.41], [0.61, -0.11, 0.39], [1.19, -0.1, 0.33]]) {
    for (let blade = 0; blade < 9; blade += 1) {
      const angle = blade * 2.4;
      const dx = Math.cos(angle);
      const dz = Math.sin(angle);
      const reach = 0.08 + (blade % 4) * 0.03;
      blades.push(x + dz * 0.022, 0.28, z - dx * 0.022,
        x - dz * 0.022, 0.28, z + dx * 0.022,
        x + dx * reach, 0.28 + height * (0.67 + (blade % 3) * 0.16), z + dz * reach);
    }
  }
  const grass = new THREE.BufferGeometry();
  grass.setAttribute("position", new THREE.Float32BufferAttribute(blades, 3));
  grass.computeVertexNormals();
  planter.add(new THREE.Mesh(grass, new THREE.MeshStandardMaterial({
    color: 0xaaa16b,
    side: THREE.DoubleSide,
    roughness: 1,
  })));

  // The tree sits in the back corner by the bench, outside the approach.
  const tree = new THREE.Group();
  tree.position.set(6.45, 0, -5.04);
  pavilion.add(tree);
  const mulch = new THREE.Mesh(new THREE.CylinderGeometry(0.53, 0.58, 0.09, 12), soil);
  mulch.position.y = 0.01;
  tree.add(mulch);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.105, 1.9, 8), paint(0x675240));
  trunk.position.set(0, 0.98, 0);
  trunk.rotation.z = -0.09;
  tree.add(trunk);
  for (const [index, x, y, z, width, height] of [
    [0, -0.35, 1.98, 0.06, 0.67, 0.66],
    [1, 0.19, 2.46, -0.16, 0.72, 0.79],
    [2, 0.46, 2.04, 0.15, 0.62, 0.61],
  ]) {
    const crown = new THREE.Mesh(foliage, greens[index]);
    crown.position.set(x, y, z);
    crown.scale.set(width, height, width * 0.88);
    tree.add(crown);
  }
}

function buildPuzzlePieces(parent: THREE.Group, showDisplacedCorner: boolean) {
  for (const { outline, color, offset = [0, 0], angle = 0 } of puzzlePieces) {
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
    piece.position.set(center.x, center.y, 0);
    if (showDisplacedCorner) {
      piece.position.x += offset[0];
      piece.position.y += offset[1];
      piece.rotation.z = angle;
    }
    parent.add(piece);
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

  const sculpture = new THREE.Group();
  sculpture.position.set(0, 1.64, -0.07);
  display.add(sculpture);
  buildPuzzlePieces(sculpture, true);

  const fixture = new THREE.Group();
  fixture.position.set(-1.45, 0.22, 2.44);
  const spotlight = new THREE.SpotLight(0xf5f6fa, 56, 7, 0.53, 0.56);
  spotlight.target.position.set(0.18, 1.72, 0);
  fixture.quaternion.setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    spotlight.target.position.clone().sub(fixture.position).normalize(),
  );
  const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.086, 0.19, 12), mount);
  fixture.add(housing);
  const lens = new THREE.Mesh(
    new THREE.CircleGeometry(0.089, 12),
    new THREE.MeshBasicMaterial({ color: 0xe4e8ea }),
  );
  lens.rotation.x = -Math.PI / 2;
  lens.position.y = 0.096;
  fixture.add(lens);
  box(display, mount, [0.25, 0.17, 0.24], [fixture.position.x, 0.101, fixture.position.z]);
  spotlight.position.copy(fixture.position);
  display.add(fixture, spotlight, spotlight.target);

  const hitArea = new THREE.Mesh(new THREE.PlaneGeometry(3.52, 3.13));
  hitArea.position.set(0.15, 1.75, 0.58);
  hitArea.visible = false;
  display.add(hitArea);
  return hitArea;
}

export function buildMathPavilion(scene: THREE.Scene) {
  const { bay } = circuitStops.math;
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
  bench.position.set(3.35, 0.016, -3.92);
  bench.rotation.y = Math.atan2(display.position.x - bench.position.x, display.position.z - bench.position.z);
  pavilion.add(bench);
  box(bench, wood, [2.32, 0.12, 0.68], [0, 0.49, 0]);
  box(bench, wood, [2.32, 0.22, 0.07], [0, 0.79, -0.31]).rotation.x = -0.1;
  for (const x of [-0.9, 0.9]) {
    box(bench, steel, [0.14, 0.43, 0.54], [x, 0.215, 0]);
    box(bench, steel, [0.055, 0.4, 0.06], [x, 0.63, -0.27]);
  }

  const table = new THREE.Group();
  table.position.set(-1.78, 0, 0.04);
  bench.add(table);
  box(table, wood, [1.1, 0.075, 0.78], [0, 0.56, 0]);
  box(table, steel, [0.065, 0.48, 0.065], [0, 0.28, 0]);
  box(table, steel, [0.72, 0.055, 0.52], [0, 0.028, 0]);

  const notebook = new THREE.Group();
  notebook.position.set(-0.23, 0.598, -0.045);
  notebook.rotation.y = -0.12;
  notebook.scale.setScalar(0.86);
  table.add(notebook);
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
  const pencil = box(table, paint(0xd9a250), [0.025, 0.025, 0.32], [-0.23, 0.61, 0.24]);
  pencil.rotation.y = 1.45;

  box(table, steel, [0.42, 0.032, 0.28], [0.27, 0.614, 0]);
  const studyModel = new THREE.Group();
  studyModel.position.set(0.27, 0.758, -0.01);
  studyModel.rotation.x = -0.73;
  studyModel.scale.setScalar(0.17);
  table.add(studyModel);
  box(studyModel, steel, [2.08, 2.08, 0.12], [0, 0, -0.06]);
  buildPuzzlePieces(studyModel, false);

  return {
    camera: pavilion.localToWorld(new THREE.Vector3(-1.2, 2.32, 4.65)),
    focus: display.localToWorld(new THREE.Vector3(0.15, 1.6, 0)),
    hitArea,
  };
}
