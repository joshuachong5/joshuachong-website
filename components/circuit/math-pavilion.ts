import * as THREE from "three";
import { box, canvasPanel, paint, signPanel } from "./scene-primitives";
import { circuitStops, trackPoint } from "./track";

function drawChalkDiagram(context: CanvasRenderingContext2D, width: number, height: number) {
  context.fillStyle = "#253e37";
  context.fillRect(0, 0, width, height);

  const centerX = width / 2;
  const centerY = height / 2;
  const radius = height * 0.34;
  const vertices = [-1.28, 0.62, 2.64].map((angle) => ({
    x: centerX + radius * Math.cos(angle),
    y: centerY + radius * Math.sin(angle),
  }));
  const [top, right, left] = vertices;
  context.strokeStyle = "#c5cdb686";
  context.lineWidth = 2.3;
  context.lineCap = "round";
  context.beginPath();
  context.arc(centerX, centerY, radius, 0, Math.PI * 2);
  context.stroke();

  context.strokeStyle = "#ece2c4";
  context.lineWidth = 3;
  context.beginPath();
  context.moveTo(top.x, top.y);
  context.lineTo(right.x, right.y);
  context.lineTo(left.x, left.y);
  context.closePath();
  context.stroke();

  context.strokeStyle = "#dcb587";
  context.setLineDash([6, 7]);
  context.beginPath();
  context.moveTo(top.x, top.y);
  context.lineTo(centerX, centerY);
  context.stroke();
  context.setLineDash([]);

  context.fillStyle = "#ece2c4";
  for (const { x, y } of vertices) {
    context.beginPath();
    context.arc(x, y, 3.4, 0, Math.PI * 2);
    context.fill();
  }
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
  const brass = paint(0xcba36d);

  box(pavilion, concrete, [7.6, 0.14, 11.8], [3.4, -0.07, 0]);
  box(pavilion, steel, [5.6, 0.18, 9], [4.2, 3.87, 0]);
  box(pavilion, brass, [0.08, 0.09, 9], [1.39, 3.84, 0]);
  for (const z of [-4.25, 4.25]) {
    box(pavilion, steel, [0.17, 3.8, 0.17], [1.6, 1.9, z]);
    box(pavilion, steel, [0.17, 3.8, 0.17], [6.8, 1.9, z]);
  }

  const display = new THREE.Group();
  display.position.set(5.48, 0, 0);
  display.rotation.y = -Math.PI / 2 + 0.27;
  pavilion.add(display);

  const board = canvasPanel(5.2, 2.05, drawChalkDiagram, anisotropy);
  const { map } = board.material;
  board.material.dispose();
  const surface = new THREE.Mesh(board.geometry, new THREE.MeshStandardMaterial({ map, roughness: 0.94, emissive: 0x27342b, emissiveIntensity: 0.42 }));
  surface.position.set(0, 2.02, 0.101);
  display.add(surface);
  box(display, wood, [5.4, 2.25, 0.2], [0, 2.02, 0]);
  box(display, wood, [5.15, 0.055, 0.23], [0, 0.91, 0.16]);
  for (const x of [-2.27, 2.27]) {
    box(display, steel, [0.19, 2.18, 0.19], [x, 1.09, -0.14]);
  }

  box(display, wood, [3.45, 0.12, 0.85], [0, 0.55, 0.99]);
  for (const x of [-1.36, 1.36]) {
    box(display, steel, [0.14, 0.49, 0.66], [x, 0.245, 0.99]);
  }

  const notebook = new THREE.Group();
  notebook.position.set(0.36, 0.615, 1.03);
  notebook.rotation.y = -0.21;
  display.add(notebook);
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
  const pencil = box(notebook, brass, [0.022, 0.022, 0.32], [0.39, 0.02, 0.02]);
  pencil.rotation.y = -0.29;

  box(display, steel, [1.72, 0.12, 0.33], [0, 3.38, 0.68]);
  const diffuser = new THREE.MeshBasicMaterial({ color: 0xffdc9e, toneMapped: false });
  box(display, diffuser, [1.54, 0.025, 0.22], [0, 3.31, 0.68]);
  const boardLight = new THREE.SpotLight(0xffd395, 33, 5.8, Math.PI / 3, 0.67);
  boardLight.position.set(0, 3.29, 0.9);
  boardLight.target.position.set(0, 1.65, 0.1);
  display.add(boardLight, boardLight.target);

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
    camera: pavilion.localToWorld(new THREE.Vector3(-1.2, 2.4, 2.25)),
    focus: display.localToWorld(new THREE.Vector3(0, 1.82, 0)),
    board: surface,
    hotspots: [sign],
  };
}
