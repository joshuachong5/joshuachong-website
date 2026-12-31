import * as THREE from "three";
import { buildDumpTruck, buildExcavator } from "./construction-vehicles";
import { box, canvasPanel, paint } from "./scene-primitives";
import { circuitStops, trackPoint } from "./track";

function buildWorksiteDetails(site: THREE.Group, frame: THREE.Material, orange: THREE.Material) {
  const plywood = paint(0x9d774d);
  const cutEdge = paint(0xc7a16b);
  const pallet = new THREE.Group();
  pallet.position.set(1.1, 0.065, -2.8);
  pallet.rotation.y = -0.08;
  site.add(pallet);
  for (const z of [-0.65, 0, 0.65]) {
    box(pallet, plywood, [1.65, 0.12, 0.13], [0, 0.06, z]);
  }
  for (const x of [-0.68, -0.34, 0, 0.34, 0.68]) {
    box(pallet, cutEdge, [0.28, 0.055, 1.55], [x, 0.148, 0]);
  }
  for (let layer = 0; layer < 6; layer += 1) {
    const x = layer % 2 === 0 ? -0.045 : 0.045;
    box(pallet, layer % 2 === 0 ? plywood : cutEdge, [1.58, 0.048, 1.37], [x, 0.199 + layer * 0.048, 0]);
  }
  const crate = box(pallet, plywood, [0.87, 0.58, 1.05], [0.12, 0.754, 0.04]);
  box(crate, cutEdge, [0.038, 0.55, 0.96], [-0.43, 0, 0]);
  for (const z of [-0.37, 0.37]) {
    box(crate, plywood, [0.045, 0.58, 0.085], [-0.46, 0, z]);
  }

  const bench = new THREE.Group();
  bench.position.set(0.72, 0.065, 2.38);
  bench.rotation.y = 0.13;
  site.add(bench);
  box(bench, plywood, [1.08, 0.1, 2.23], [0, 1.03, 0]);
  for (const z of [-0.86, 0.86]) {
    box(bench, frame, [0.93, 0.055, 0.13], [0, 0.028, z]);
    for (const x of [-0.37, 0.37]) {
      box(bench, frame, [0.075, 0.98, 0.075], [x, 0.49, z]);
    }
  }
  const paper = paint(0xe0e7e0);
  const ink = paint(0x57707c);
  const plans = box(bench, paper, [0.64, 0.014, 0.87], [-0.03, 1.087, -0.35]);
  plans.rotation.y = -0.13;
  for (const z of [-0.27, -0.14, -0.01, 0.12, 0.25]) {
    box(plans, ink, [0.43, 0.002, 0.009], [0.009, 0.008, z]);
  }
  const toolCase = box(bench, frame, [0.53, 0.23, 0.66], [0.08, 1.195, 0.59]);
  box(toolCase, orange, [0.54, 0.045, 0.67], [0, 0.09, 0]);
  box(toolCase, frame, [0.08, 0.07, 0.24], [0, 0.15, 0]);

  const stand = new THREE.Group();
  stand.position.set(1.73, 0.065, -0.42);
  stand.rotation.y = -0.24;
  site.add(stand);
  for (const angle of [0, 2 * Math.PI / 3, 4 * Math.PI / 3]) {
    const leg = new THREE.Group();
    leg.rotation.y = angle;
    stand.add(leg);
    box(leg, frame, [0.055, 0.67, 0.055], [0, 0.28, 0.17]).rotation.x = -0.52;
  }
  box(stand, orange, [0.055, 1.84, 0.055], [0, 0.96, 0]);
  box(stand, frame, [0.075, 0.065, 0.85], [0, 1.83, 0]);
  const lens = new THREE.MeshBasicMaterial({ color: 0xffefc7, toneMapped: false });
  for (const z of [-0.27, 0.27]) {
    const head = box(stand, frame, [0.14, 0.25, 0.43], [0, 1.97, z]);
    head.rotation.z = 0.25;
    box(head, lens, [0.012, 0.17, 0.34], [-0.075, 0, 0]);
  }
  const light = new THREE.PointLight(0xffe6b5, 13, 6);
  light.position.set(-0.27, 1.92, 0);
  stand.add(light);
}

function buildConstructionYard(site: THREE.Group) {
  const dirt = paint(0x76614d);
  const compactedDirt = paint(0x695543);
  const aggregate = [paint(0x8c7865), paint(0x796954), paint(0x968270)];
  box(site, dirt, [8.8, 0.13, 15.2], [6.3, -0.015, 0]);
  box(site, compactedDirt, [3.7, 0.014, 4.5], [4.7, 0.053, -3.6]);

  const rubble = new THREE.DodecahedronGeometry(1, 0);
  for (const [index, x, z, width, height, depth] of [
    [0, 8.83, -3.7, 1.25, 0.85, 1.3],
    [1, 8.8, -4.85, 1.08, 0.6, 0.98],
    [2, 7.92, -3.33, 0.77, 0.41, 0.62],
    [2, 9.28, -2.97, 0.6, 0.43, 0.75],
    [1, 3.06, -4.96, 0.67, 0.28, 0.88],
  ]) {
    const pile = new THREE.Mesh(rubble, aggregate[index]);
    pile.position.set(x, 0.06, z);
    pile.rotation.y = x;
    pile.scale.set(width, height, depth);
    site.add(pile);
  }

  const excavator = buildExcavator();
  excavator.position.set(4.55, 0.06, -3.55);
  excavator.rotation.y = -0.44;
  site.add(excavator);

  const truck = buildDumpTruck();
  truck.position.set(6.68, 0.05, 3.05);
  truck.rotation.y = -0.94;
  site.add(truck);

  const fenceFrame = paint(0x858f8d);
  const feet = paint(0x525753);
  const panelWidth = 2.5;
  const mesh = canvasPanel(panelWidth, 1.35, (context, width, height) => {
    context.strokeStyle = "#b7c3bf83";
    context.lineWidth = 3;
    context.beginPath();
    for (let x = -height; x < width + height; x += 42) {
      context.moveTo(x, 0);
      context.lineTo(x + height, height);
      context.moveTo(x, 0);
      context.lineTo(x - height, height);
    }
    context.stroke();
  });
  mesh.material.transparent = true;
  mesh.material.depthWrite = false;
  mesh.material.side = THREE.DoubleSide;

  for (const { x, z, rotation, panels } of [
    { x: 10.52, z: 0, rotation: -Math.PI / 2, panels: 6 },
    { x: 6.77, z: -7.5, rotation: 0, panels: 3 },
    { x: 6.77, z: 7.5, rotation: 0, panels: 3 },
  ]) {
    const fence = new THREE.Group();
    fence.position.set(x, 0.05, z);
    fence.rotation.y = rotation;
    site.add(fence);
    const width = panels * panelWidth;
    for (const y of [0.16, 1.51]) {
      box(fence, fenceFrame, [width, 0.04, 0.05], [0, y, 0]);
    }
    for (let post = 0; post <= panels; post += 1) {
      const x = post * panelWidth - width / 2;
      box(fence, fenceFrame, [0.052, 1.54, 0.052], [x, 0.77, 0]);
      box(fence, feet, [0.3, 0.1, 0.51], [x, 0.05, 0]);
    }
    for (let panel = 0; panel < panels; panel += 1) {
      const infill = mesh.clone();
      infill.position.set((panel + 0.5) * panelWidth - width / 2, 0.835, 0);
      fence.add(infill);
    }
  }
}

export function buildHobbiesStop(scene: THREE.Scene) {
  const origin = trackPoint(circuitStops.hobbies.bay, 11.6);
  const site = new THREE.Group();
  site.position.set(origin.x, 0, -origin.y);
  site.rotation.y = -origin.heading;
  scene.add(site);

  const concrete = paint(0x85847d);
  const workSurface = paint(0x57564f);
  const frame = paint(0x40484c);
  const reflective = paint(0xe5e3d6);
  const orange = paint(0xde751e);
  box(site, concrete, [6.6, 0.14, 10.2], [0.5, -0.015, 0]);
  box(site, workSurface, [6.2, 0.02, 9.8], [0.5, 0.055, 0]);
  box(site, concrete, [1.5, 0.06, 3.4], [-3.53, 0, 1.2]);

  for (const z of [-2.25, 2.25]) {
    const barricade = new THREE.Group();
    barricade.position.set(-2.2, 0.065, z);
    site.add(barricade);
    for (const leg of [-1.67, 1.67]) {
      box(barricade, frame, [0.65, 0.07, 0.18], [0, 0.035, leg]);
      box(barricade, frame, [0.08, 0.98, 0.09], [0, 0.5, leg]);
    }
    for (const y of [0.53, 0.85]) {
      box(barricade, reflective, [0.09, 0.19, 4.45], [0, y, 0]);
      for (const stripe of [-1.78, -0.89, 0, 0.89, 1.78]) {
        box(barricade, orange, [0.015, 0.19, 0.445], [-0.047, y, stripe]);
      }
    }
  }

  const coneBody = new THREE.CylinderGeometry(0.037, 0.18, 0.48, 10);
  const coneBand = new THREE.CylinderGeometry(0.101, 0.127, 0.085, 10);
  for (const z of [-4.65, -1.36, 1.36, 4.65]) {
    box(site, frame, [0.4, 0.053, 0.4], [-3.05, 0.052, z]);
    const cone = new THREE.Mesh(coneBody, orange);
    cone.position.set(-3.05, 0.317, z);
    const band = new THREE.Mesh(coneBand, reflective);
    band.position.set(-3.05, 0.322, z);
    site.add(cone, band);
  }

  buildWorksiteDetails(site, frame, orange);
  buildConstructionYard(site);

  return {
    camera: site.localToWorld(new THREE.Vector3(-9.4, 3.42, 4.8)),
    focus: site.localToWorld(new THREE.Vector3(2.8, 0.95, 0)),
  };
}
