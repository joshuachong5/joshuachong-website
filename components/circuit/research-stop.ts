import * as THREE from "three";
import { researchPublications } from "./research-publications";
import { box, canvasPanel, paint, signPanel } from "./scene-primitives";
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
  edges.slice(5, -4).forEach(({ distance, outer }, index) => {
    const spread = 0.25 + (index % 4) * 0.035;
    const point = trackPoint(distance, outer + 0.45 + (index % 2) * 0.27);
    const shrub = new THREE.Mesh(foliage, greens[index % greens.length]);
    shrub.position.set(point.x, 0.17 + spread * 0.43, -point.y);
    shrub.scale.set(spread, 0.2 + (index % 3) * 0.075, spread * 1.22);
    shrub.rotation.y = index * 1.37;
    scene.add(shrub);
  });
}

function buildHeadset(table: THREE.Group) {
  const shell = paint(0xe0ded1);
  const visor = paint(0x253039, 0.35);
  const mount = new THREE.Group();
  mount.position.set(0, 0.88, 0.03);
  mount.rotation.y = -0.24;
  table.add(mount);

  const strap = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.039, 8, 28), visor);
  strap.rotation.x = Math.PI / 2;
  strap.scale.set(1.17, 0.9, 1);
  mount.add(strap);
  box(mount, shell, [0.61, 0.24, 0.26], [0, 0.02, 0.15]);
  box(mount, visor, [0.56, 0.17, 0.05], [0, 0.02, 0.29]);
  for (const x of [-0.2, 0.2]) {
    const lens = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 8), paint(0x80b9be, 0.3));
    lens.position.set(x, 0.02, 0.32);
    mount.add(lens);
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
  bench.position.set(2.3, 0, -4.5);
  bench.rotation.y = -0.3;
  plaza.add(bench);
  box(bench, wood, [2.02, 0.085, 0.48], [0, 0.48, 0]);
  for (const x of [-0.72, 0.72]) {
    box(bench, steel, [0.12, 0.44, 0.37], [x, 0.22, 0]);
  }

  const entrance = trackPoint(bay - 8.5, 9.25);
  const roadside = new THREE.Group();
  roadside.position.set(entrance.x, 0.06, -entrance.y);
  roadside.rotation.y = -entrance.heading - 0.49;
  scene.add(roadside);
  box(roadside, steel, [3.76, 0.83, 0.16], [0, 2.19, 0]);
  for (const x of [-1.48, 1.48]) {
    box(roadside, steel, [0.13, 1.8, 0.15], [x, 0.9, 0]);
  }
  const sign = signPanel(["Technology Ethics"], 3.62, 0.7, { trimColor: "#77d5c4", fontSize: 103, anisotropy });
  sign.position.set(0, 2.19, 0.085);
  roadside.add(sign);

  return {
    camera: plaza.localToWorld(new THREE.Vector3(-2.2, 2.16, 0.95)),
    focus: display.localToWorld(new THREE.Vector3(0, 1.7, 0)),
    posters,
    hotspots: [sign, ...posters.map(({ mesh }) => mesh)],
  };
}
