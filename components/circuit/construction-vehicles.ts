import * as THREE from "three";
import { box, paint } from "./scene-primitives";

function beamBetween(
  parent: THREE.Group,
  material: THREE.Material,
  start: THREE.Vector3,
  end: THREE.Vector3,
  width: number,
  depth: number,
) {
  const beam = new THREE.Mesh(new THREE.BoxGeometry(width, start.distanceTo(end), depth), material);
  beam.position.copy(start).lerp(end, 0.5);
  beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), end.clone().sub(start).normalize());
  parent.add(beam);
}

export function buildExcavator() {
  const excavator = new THREE.Group();
  const yellow = paint(0xdca037, 0.55);
  const steel = paint(0x333937);
  const tread = paint(0x4b4e45);
  const glass = paint(0x354f57, 0.22);
  const chrome = paint(0x9baba9, 0.32);

  for (const x of [-0.72, 0.72]) {
    const track = new THREE.Group();
    track.position.x = x;
    excavator.add(track);
    box(track, steel, [0.46, 0.44, 2.17], [0, 0.25, 0]);
    const wheelGeometry = new THREE.CylinderGeometry(0.25, 0.25, 0.44, 14);
    for (const z of [-1.04, 1.04]) {
      const wheel = new THREE.Mesh(wheelGeometry, steel);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(0, 0.25, z);
      track.add(wheel);
    }
    for (const z of [-1, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 1]) {
      box(track, tread, [0.51, 0.055, 0.12], [0, 0.48, z]);
    }
  }
  box(excavator, steel, [1.39, 0.2, 1.6], [0, 0.53, 0]);
  box(excavator, yellow, [1.72, 0.6, 1.25], [0, 0.84, -0.42]);
  box(excavator, steel, [1.72, 0.17, 0.2], [0, 0.75, -1.02]);
  box(excavator, yellow, [0.7, 1.23, 0.92], [-0.48, 1.32, 0.44]);
  box(excavator, glass, [0.52, 0.75, 0.04], [-0.48, 1.43, 0.91]);
  box(excavator, glass, [0.04, 0.7, 0.68], [-0.843, 1.43, 0.43]);
  box(excavator, yellow, [0.77, 0.095, 0.98], [-0.48, 1.96, 0.44]);

  const base = new THREE.Vector3(0.37, 0.84, 0.62);
  const shoulder = new THREE.Vector3(0.37, 2.45, 1.31);
  const elbow = new THREE.Vector3(0.37, 2.38, 2.04);
  const wrist = new THREE.Vector3(0.37, 0.66, 3.12);
  beamBetween(excavator, yellow, base, shoulder, 0.3, 0.29);
  beamBetween(excavator, yellow, shoulder, elbow, 0.3, 0.29);
  beamBetween(excavator, yellow, elbow, wrist, 0.23, 0.22);
  beamBetween(excavator, steel, new THREE.Vector3(0.57, 0.92, 0.88), new THREE.Vector3(0.57, 1.61, 1.42), 0.12, 0.11);
  beamBetween(excavator, chrome, new THREE.Vector3(0.57, 1.57, 1.39), new THREE.Vector3(0.57, 2.16, 1.84), 0.055, 0.055);

  const bucket = new THREE.Group();
  bucket.position.copy(wrist);
  bucket.rotation.x = 0.22;
  excavator.add(bucket);
  box(bucket, steel, [0.79, 0.46, 0.1], [0, -0.15, -0.1]);
  box(bucket, steel, [0.79, 0.11, 0.57], [0, -0.39, 0.13]);
  for (const side of [-1, 1]) {
    box(bucket, steel, [0.08, 0.36, 0.52], [side * 0.36, -0.22, 0.13]);
  }
  for (const x of [-0.27, 0, 0.27]) {
    box(bucket, chrome, [0.11, 0.065, 0.16], [x, -0.39, 0.46]);
  }
  return excavator;
}

export function buildDumpTruck() {
  const truck = new THREE.Group();
  const white = paint(0xd8d6c5, 0.55);
  const amber = paint(0xcf8730);
  const rubber = paint(0x292e30);
  const glass = paint(0x3a5760, 0.25);
  const rim = paint(0x8f9897);

  box(truck, rubber, [1.36, 0.28, 4.26], [0, 0.62, 0]);
  const wheelGeometry = new THREE.CylinderGeometry(0.42, 0.42, 0.28, 16);
  const hubGeometry = new THREE.CylinderGeometry(0.22, 0.22, 0.06, 12);
  for (const side of [-1, 1]) {
    for (const z of [-1.54, -0.69, 1.51]) {
      const wheel = new THREE.Mesh(wheelGeometry, rubber);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(side * 0.82, 0.42, z);
      truck.add(wheel);
      const hub = new THREE.Mesh(hubGeometry, rim);
      hub.rotation.z = Math.PI / 2;
      hub.position.set(side * 0.96, 0.42, z);
      truck.add(hub);
    }
  }
  box(truck, white, [1.61, 1.24, 1.32], [0, 1.24, 1.21]);
  box(truck, white, [1.54, 0.5, 0.58], [0, 0.93, 1.98]);
  box(truck, glass, [1.37, 0.52, 0.04], [0, 1.53, 1.88]);
  box(truck, rubber, [0.07, 0.57, 0.048], [0, 1.53, 1.9]);
  for (const side of [-1, 1]) {
    box(truck, glass, [0.045, 0.51, 0.79], [side * 0.81, 1.53, 1.29]);
    box(truck, white, [0.26, 0.15, 0.06], [side * 0.58, 0.94, 2.28]);
  }
  box(truck, rubber, [0.68, 0.21, 0.07], [0, 0.89, 2.31]);
  box(truck, rim, [1.71, 0.16, 0.16], [0, 0.63, 2.31]);

  const bed = new THREE.Group();
  bed.position.set(0, 0.79, -2.1);
  bed.rotation.x = -0.15;
  truck.add(bed);
  box(bed, amber, [1.83, 0.16, 2.62], [0, 0.1, 1.31]);
  for (const side of [-1, 1]) {
    box(bed, amber, [0.12, 0.68, 2.62], [side * 0.86, 0.49, 1.31]);
    for (const z of [0.28, 0.92, 1.56, 2.2]) {
      box(bed, amber, [0.07, 0.53, 0.11], [side * 0.95, 0.47, z]);
    }
  }
  box(bed, amber, [1.82, 0.68, 0.1], [0, 0.49, 0.08]);
  box(bed, amber, [1.82, 0.88, 0.12], [0, 0.59, 2.56]);
  return truck;
}
