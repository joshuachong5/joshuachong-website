import * as THREE from "three";
import { researchPublications } from "./research-publications";
import { box, canvasPanel, paint } from "./scene-primitives";
import { circuitStops, trackPoint } from "./track";

function buildPullOff(scene: THREE.Scene, bay: number) {
  const shoulder = 6.15;
  const sections = 32;
  const edges = Array.from({ length: sections + 1 }, (_, index) => {
    const distance = bay - 15 + index * 29 / sections;
    const taper = THREE.MathUtils.smoothstep(index / sections, 0, 0.3)
      * (1 - THREE.MathUtils.smoothstep(index / sections, 0.72, 1));
    return { distance, outer: shoulder + 0.1 + 10.05 * taper };
  });

  for (const { innerOffset, outerOffset, height, material } of [
    { innerOffset: -11, outerOffset: 0, height: 0.052, material: paint(0x777c78) },
    { innerOffset: -0.21, outerOffset: 0, height: 0.108, material: paint(0xb6b1a0) },
    { innerOffset: 0, outerOffset: 1.05, height: 0.058, material: paint(0x414037) },
  ]) {
    const vertices: number[] = [];
    const triangles: number[] = [];
    const samples = innerOffset === 0 ? edges.slice(4, -4) : edges;
    samples.forEach(({ distance, outer }, index) => {
      for (const offset of [Math.max(shoulder, outer + innerOffset), outer + outerOffset]) {
        const point = trackPoint(distance, offset);
        vertices.push(point.x, height, -point.y);
      }
      if (index < samples.length - 1) {
        const first = index * 2;
        triangles.push(first, first + 1, first + 2, first + 1, first + 3, first + 2);
      }
    });
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
    geometry.setIndex(triangles);
    geometry.computeVertexNormals();
    scene.add(new THREE.Mesh(geometry, material));
  }

  const foliage = new THREE.IcosahedronGeometry(1, 1);
  const greens = [paint(0x506651), paint(0x6a7b4b), paint(0x37574a)];
  edges.slice(5, -4).filter(({ distance }) => Math.abs(distance - bay) > 6).forEach(({ distance, outer }, index) => {
    const spread = 0.25 + (index % 4) * 0.035;
    const point = trackPoint(distance, outer + 0.45 + (index % 2) * 0.27);
    const shrub = new THREE.Mesh(foliage, greens[index % greens.length]);
    shrub.position.set(point.x, 0.17 + spread * 0.43, -point.y);
    shrub.scale.set(spread, 0.2 + (index % 3) * 0.075, spread * 1.22);
    shrub.rotation.y = index * 1.37;
    scene.add(shrub);
  });
}

function buildResearchPlanter(plaza: THREE.Group) {
  const planterX = (z: number) => 6.68 - 0.036 * z * z;
  const soilTop = 0.41;
  for (const { material, width, base, height } of [
    { material: paint(0x777b76), width: 1.22, base: -0.09, height: 0.47 },
    { material: paint(0xa09c8d), width: 1.34, base: 0.38, height: 0.08 },
    { material: paint(0x424039), width: 1.07, base: 0.4, height: soilTop - 0.4 },
  ]) {
    const edge = Array.from({ length: 25 }, (_, index) => -6 + index / 2);
    const footprint = new THREE.Shape([
      ...edge.map((z) => new THREE.Vector2(planterX(z) - width / 2, -z)),
      ...edge.reverse().map((z) => new THREE.Vector2(planterX(z) + width / 2, -z)),
    ]);

    // The coping sits slightly above the recessed soil.
    if (base === 0.38) {
      const opening = Array.from({ length: 23 }, (_, index) => -5.5 + index / 2);
      footprint.holes.push(new THREE.Path([
        ...opening.map((z) => new THREE.Vector2(planterX(z) - 0.53, -z)),
        ...opening.reverse().map((z) => new THREE.Vector2(planterX(z) + 0.53, -z)),
      ]));
    }
    const geometry = new THREE.ExtrudeGeometry(footprint, { depth: height, bevelEnabled: false });
    const layer = new THREE.Mesh(geometry, material);
    layer.rotation.x = -Math.PI / 2;
    layer.position.y = base;
    plaza.add(layer);
  }

  const foliage = new THREE.IcosahedronGeometry(1, 1);
  const shrubColors = [paint(0x52684d), paint(0x657753), paint(0x425e50)];
  const grassBlades = [];
  for (let blade = 0; blade < 11; blade += 1) {
    const angle = blade * 2.4;
    const x = Math.cos(angle);
    const z = Math.sin(angle);
    const height = 0.4 + (blade % 4) * 0.055;
    grassBlades.push(
      x * 0.035 - z * 0.022, 0, z * 0.035 + x * 0.022,
      x * 0.035 + z * 0.022, 0, z * 0.035 - x * 0.022,
      x * 0.15, height * 0.77, z * 0.15,
      x * 0.035 + z * 0.022, 0, z * 0.035 - x * 0.022,
      x * 0.18, height, z * 0.18,
      x * 0.15, height * 0.77, z * 0.15,
    );
  }
  const grassGeometry = new THREE.BufferGeometry();
  grassGeometry.setAttribute("position", new THREE.Float32BufferAttribute(grassBlades, 3));
  grassGeometry.computeVertexNormals();
  const grassMaterial = new THREE.MeshStandardMaterial({ color: 0x89945b, roughness: 0.93, side: THREE.DoubleSide });

  for (let index = 0; index < 12; index += 1) {
    const z = -5.25 + index * 0.92;
    const shrub = new THREE.Mesh(foliage, shrubColors[index % shrubColors.length]);
    shrub.position.set(planterX(z) - 0.12, soilTop + 0.13, z);
    shrub.scale.set(0.28, 0.22 + (index % 3) * 0.055, 0.36);
    shrub.rotation.y = index * 1.37;
    plaza.add(shrub);

    const grass = new THREE.Mesh(grassGeometry, grassMaterial);
    grass.position.set(planterX(z + 0.38) + 0.19, soilTop, z + 0.38);
    grass.rotation.y = index * 1.4;
    grass.scale.setScalar(0.8 + (index % 4) * 0.11);
    plaza.add(grass);
  }

  const tree = new THREE.Group();
  const treeZ = -4.85;
  tree.position.set(planterX(treeZ) + 0.08, soilTop, treeZ);
  plaza.add(tree);
  const bark = paint(0x6e5846);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.092, 1.26, 8), bark);
  trunk.position.y = 0.63;
  trunk.rotation.z = -0.07;
  tree.add(trunk);
  for (const [x, y, z, spread] of [
    [0.02, 1.48, 0, 0.44],
    [-0.23, 1.3, 0.2, 0.35],
    [0.24, 1.35, 0.19, 0.34],
    [0.15, 1.57, -0.32, 0.37],
    [-0.15, 1.7, -0.04, 0.35],
  ]) {
    const canopy = new THREE.Mesh(foliage, shrubColors[Math.round(y * 10) % shrubColors.length]);
    canopy.position.set(x, y, z);
    canopy.scale.set(spread, spread * 0.77, spread);
    tree.add(canopy);
  }
}

function buildWalkway(plaza: THREE.Group, steel: THREE.Material) {
  const pavers = [paint(0xaaa291), paint(0xb2a996), paint(0xa29c8c)];
  const entrancePaver = paint(0x5c625e);
  const joints = paint(0x535754);
  const step = 0.78;
  const startX = -3.66;

  // Keep the entrance narrow, then widen the paving around the bench and displays.
  for (const { firstColumn, endColumn, firstRow, endRow } of [
    { firstColumn: 0, endColumn: 4, firstRow: 0, endRow: 3 },
    { firstColumn: 4, endColumn: 7, firstRow: -7, endRow: 3 },
    { firstColumn: 7, endColumn: 9, firstRow: -7, endRow: 5 },
  ]) {
    box(plaza, joints, [(endColumn - firstColumn) * step, 0.024, (endRow - firstRow) * step], [
      startX + (firstColumn + endColumn) * step / 2,
      0.005,
      (firstRow + endRow) * step / 2,
    ]);
    for (let column = firstColumn; column < endColumn; column += 1) {
      for (let row = firstRow; row < endRow; row += 1) {
        const material = column === 0 ? entrancePaver : pavers[(column + row + 6) % pavers.length];
        box(plaza, material, [0.75, 0.025, 0.75], [
          startX + (column + 0.5) * step,
          0.018,
          (row + 0.5) * step,
        ]);
      }
    }
  }

  const diffuser = new THREE.MeshBasicMaterial({ color: 0xffd392, toneMapped: false });
  for (const x of [-2.9, -0.8, 1.1]) {
    for (const z of [-0.16, 2.5]) {
      box(plaza, steel, [0.14, 0.29, 0.14], [x, 0.145, z]);
      box(plaza, diffuser, [0.16, 0.065, 0.16], [x, 0.3, z]);
      box(plaza, steel, [0.19, 0.035, 0.19], [x, 0.35, z]);
    }
  }

  for (const x of [-2.9, 1.1]) {
    const light = new THREE.PointLight(0xffcb8b, 0.75, 2.4);
    light.position.set(x, 0.3, 0.17);
    plaza.add(light);
  }
}

function buildHeadset(table: THREE.Group) {
  const shell = paint(0xe8e4d9, 0.38);
  const padding = paint(0x30343a);
  const visor = paint(0x222b33, 0.26);
  const sensorRim = paint(0x606b71, 0.48);
  const lens = paint(0x1d3c4e, 0.18);
  const mount = new THREE.Group();
  mount.position.set(0, 0.91, -0.01);
  mount.rotation.y = -0.46;
  table.add(mount);

  const headband = new THREE.TorusGeometry(0.225, 0.035, 8, 32);
  headband.rotateX(Math.PI / 2).scale(1.23, 0.62, 1.05);
  const strap = new THREE.Mesh(headband, padding);
  strap.position.set(0, 0.015, -0.035);
  mount.add(strap);

  const strapCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.05, -0.25),
    new THREE.Vector3(0, 0.2, -0.14),
    new THREE.Vector3(0, 0.21, 0.045),
    new THREE.Vector3(0, 0.12, 0.16),
  ]);
  const topStrap = new THREE.Mesh(new THREE.TubeGeometry(strapCurve, 16, 0.022, 6), padding);
  topStrap.scale.x = 1.5;
  mount.add(topStrap);

  for (const [material, width, height, depth, bevel, corner, z] of [
    [padding, 0.59, 0.235, 0.09, 0.022, 0.052, 0.075],
    [shell, 0.66, 0.275, 0.225, 0.038, 0.061, 0.181],
    [visor, 0.583, 0.203, 0.064, 0.016, 0.054, 0.285],
  ] as const) {
    const x = width / 2 - bevel;
    const y = height / 2 - bevel;
    const outline = new THREE.Shape();
    outline.moveTo(-x + corner, y);
    outline.lineTo(x - corner, y);
    outline.quadraticCurveTo(x, y, x, y - corner);
    outline.lineTo(x, -y + corner);
    outline.quadraticCurveTo(x, -y, x - corner, -y);
    outline.lineTo(-x + corner, -y);
    outline.quadraticCurveTo(-x, -y, -x, -y + corner);
    outline.lineTo(-x, y - corner);
    outline.quadraticCurveTo(-x, y, -x + corner, y);
    const coreDepth = depth - 2 * bevel;
    const geometry = new THREE.ExtrudeGeometry(outline, {
      curveSegments: 8,
      depth: coreDepth,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelSegments: 5,
    });
    const piece = new THREE.Mesh(geometry, material);
    piece.position.z = z - coreDepth / 2;
    mount.add(piece);
  }

  const sensorHousing = new THREE.SphereGeometry(0.026, 12, 8).scale(1, 1, 0.28);
  const sensorLens = new THREE.SphereGeometry(0.017, 12, 8).scale(1, 1, 0.32);
  for (const side of [-1, 1]) {
    for (const [x, y] of [[0.197, 0.034], [0.145, -0.042]]) {
      const housing = new THREE.Mesh(sensorHousing, sensorRim);
      housing.position.set(side * x, y, 0.316);
      const glass = new THREE.Mesh(sensorLens, lens);
      glass.position.set(side * x, y, 0.322);
      mount.add(housing, glass);
    }
  }
}

function buildModelCar(table: THREE.Group) {
  const road = paint(0x3c454a);
  const marking = paint(0xe0d9ba);
  const body = paint(0x839da9, 0.4);
  const glass = paint(0x233845, 0.35);
  box(table, road, [1.17, 0.055, 0.66], [0, 0.76, 0]);
  for (const x of [-0.4, 0, 0.4]) {
    box(table, marking, [0.22, 0.005, 0.02], [x, 0.79, 0.2]);
  }

  const car = new THREE.Group();
  car.position.set(0, 0.79, -0.05);
  car.rotation.y = -0.23;
  table.add(car);
  box(car, body, [0.79, 0.13, 0.31], [0, 0.13, 0]);
  box(car, glass, [0.37, 0.125, 0.262], [-0.045, 0.23, 0]);
  box(car, body, [0.35, 0.025, 0.255], [-0.045, 0.3, 0]);
  box(car, glass, [0.12, 0.039, 0.13], [-0.02, 0.33, 0]);

  const wheelGeometry = new THREE.CylinderGeometry(0.084, 0.084, 0.055, 14);
  for (const x of [-0.25, 0.25]) {
    for (const z of [-0.16, 0.16]) {
      const wheel = new THREE.Mesh(wheelGeometry, road);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(x, 0.085, z);
      car.add(wheel);
    }
  }
}

function buildPosterLight(station: THREE.Group, steel: THREE.Material) {
  box(station, steel, [0.085, 0.29, 0.085], [0, 3.32, 0]);
  box(station, steel, [0.085, 0.075, 0.42], [0, 3.46, 0.18]);
  box(station, steel, [0.73, 0.12, 0.22], [0, 3.4, 0.39]);
  const diffuser = new THREE.MeshBasicMaterial({ color: 0xffdb9b });
  box(station, diffuser, [0.65, 0.027, 0.16], [0, 3.334, 0.39]);

  const light = new THREE.PointLight(0xffc88a, 11, 4.2);
  light.position.set(0, 3.19, 0.62);
  station.add(light);
}

export function buildResearchStop(scene: THREE.Scene, anisotropy: number) {
  const { bay } = circuitStops.research;
  buildPullOff(scene, bay);
  const origin = trackPoint(bay, 9.8);
  const plaza = new THREE.Group();
  plaza.position.set(origin.x, 0.055, -origin.y);
  plaza.rotation.y = -origin.heading;
  scene.add(plaza);

  const steel = paint(0x25333b);
  const wood = paint(0xa8895f);
  const concrete = paint(0x93978d);

  buildWalkway(plaza, steel);
  buildResearchPlanter(plaza);

  const display = new THREE.Group();
  display.position.x = 4.8;
  display.rotation.y = -Math.PI / 2 + 0.16;
  plaza.add(display);

  const posters = researchPublications.map((paper, index) => {
    const station = new THREE.Group();
    station.position.x = (index - 0.5) * 3.12;
    station.rotation.y = (0.5 - index) * 0.16;
    display.add(station);

    box(station, steel, [2.94, 2.3, 0.15], [0, 2.06, 0]);
    for (const x of [-1.04, 1.04]) {
      box(station, steel, [0.1, 0.99, 0.13], [x, 0.495, 0]);
      box(station, concrete, [0.28, 0.05, 0.44], [x, 0.025, 0]);
    }

    const poster = canvasPanel(2.8, 2.16, (context, width, height) => {
      context.fillStyle = "#f3efe3";
      context.fillRect(0, 0, width, height);
      context.fillStyle = "#192e35";
      context.fillRect(0, 0, width, 58);
      context.fillStyle = paper.posterAccent;
      context.fillRect(0, 58, width, 7);
      context.font = "700 19px sans-serif";
      context.fillText(paper.posterTheme, 22, 36, width - 44);

      context.fillStyle = "#192e35";
      context.font = "700 37px sans-serif";
      paper.question.forEach((line, row) => {
        context.fillText(line, 22, 116 + row * 45, width - 44);
      });

      context.fillStyle = "#53645e";
      context.fillRect(22, 220, width - 44, 2);
      context.font = "600 21px sans-serif";
      context.fillText(paper.topics, 22, 248, width - 44);

      const footerY = 267;
      const badgeWidth = 132;
      const badgeLeft = width - 22 - badgeWidth;
      context.fillStyle = "#e6dfd0";
      context.fillRect(0, footerY, width, height - footerY);
      context.fillStyle = "#192e35";
      context.font = "700 18px sans-serif";
      context.fillText(paper.posterVenue, 22, 300, badgeLeft - 44);
      context.fillRect(badgeLeft, 278, badgeWidth, 31);
      context.fillStyle = "#ffe3b9";
      context.textAlign = "center";
      context.fillText("Read paper ↗", badgeLeft + badgeWidth / 2, 300, badgeWidth - 16);
    }, anisotropy);
    poster.position.set(0, 2.06, 0.081);
    station.add(poster);
    buildPosterLight(station, steel);

    const table = new THREE.Group();
    table.position.set(0, 0, 0.93);
    station.add(table);
    box(table, steel, [1.13, 0.69, 0.53], [0, 0.345, 0]);
    box(table, wood, [1.29, 0.07, 0.72], [0, 0.725, 0]);
    if (index === 0) buildHeadset(table);
    else buildModelCar(table);

    return { id: paper.id, mesh: poster };
  });

  const bench = new THREE.Group();
  bench.position.set(2.6, 0.031, -3.5);
  bench.rotation.y = Math.atan2(display.position.x - bench.position.x, display.position.z - bench.position.z);
  plaza.add(bench);
  box(bench, wood, [2.02, 0.085, 0.48], [0, 0.48, 0]);
  box(bench, wood, [2.02, 0.23, 0.078], [0, 0.81, -0.235]).rotation.x = -0.13;
  for (const x of [-0.72, 0.72]) {
    box(bench, steel, [0.12, 0.44, 0.37], [x, 0.22, 0]);
    box(bench, steel, [0.07, 0.41, 0.075], [x, 0.66, -0.2]).rotation.x = -0.13;
  }

  return {
    camera: plaza.localToWorld(new THREE.Vector3(-2.2, 2.16, 0.95)),
    focus: display.localToWorld(new THREE.Vector3(0, 1.7, 0)),
    posters,
    hotspots: posters.map(({ mesh }) => mesh),
  };
}
