import * as THREE from "three";
import { box, paint, signPanel } from "./scene-primitives";
import { circuitStops, trackHeading, trackPoint } from "./track";

const squareSize = 0.215;
const boardWidth = 8 * squareSize;
const boardScale = 4.3;
const boardCenter = 5.6;

function chessPieceGeometries() {
  const lathe = (profile: number[][]) => new THREE.LatheGeometry(
    [[0, 0], [0.075, 0], [0.075, 0.019], [0.065, 0.032], ...profile]
      .map(([radius, height]) => new THREE.Vector2(radius, height)),
    16,
  );

  return {
    pawn: lathe([[0.038, 0.074], [0.044, 0.092], [0.037, 0.105], [0.038, 0.131], [0.029, 0.151], [0, 0.164]]),
    rook: lathe([[0.049, 0.054], [0.049, 0.141], [0.067, 0.15], [0.067, 0.179], [0, 0.179]]),
    knight: lathe([[0.046, 0.055], [0.054, 0.077], [0, 0.077]]),
    bishop: lathe([[0.039, 0.074], [0.036, 0.129], [0.055, 0.145], [0.033, 0.158], [0.043, 0.183], [0.028, 0.211], [0.014, 0.221], [0.018, 0.233], [0, 0.245]]),
    queen: lathe([[0.04, 0.082], [0.035, 0.159], [0.056, 0.178], [0.048, 0.197], [0.062, 0.236], [0.032, 0.233], [0.018, 0.245], [0.021, 0.258], [0, 0.271]]),
    king: lathe([[0.043, 0.076], [0.038, 0.178], [0.058, 0.199], [0.043, 0.218], [0.056, 0.251], [0.021, 0.253], [0, 0.253]]),
  };
}

function buildChessBoard(plaza: THREE.Group) {
  const board = new THREE.Group();
  board.position.set(boardCenter, 0.05, 0);
  board.scale.setScalar(boardScale);
  plaza.add(board);

  const limestone = paint(0xe0d2a7);
  const slate = paint(0x4c625c);
  const edging = paint(0x7f897c);
  const ivory = paint(0xffedc4, 0.46);
  const ebony = paint(0x242631, 0.43);
  const shadowGeometry = new THREE.CircleGeometry(0.087, 16);
  const shadowMaterial = new THREE.MeshBasicMaterial({ color: 0x171e1c, transparent: true, opacity: 0.19, depthWrite: false });

  box(board, edging, [boardWidth + 0.15, 0.027, boardWidth + 0.15], [0, 0.0135, 0]);

  const geometries = chessPieceGeometries();
  const knightOutline = new THREE.Shape();
  knightOutline.moveTo(-0.051, 0.074);
  knightOutline.lineTo(-0.032, 0.153);
  knightOutline.lineTo(0.028, 0.222);
  knightOutline.lineTo(0.058, 0.222);
  knightOutline.lineTo(0.048, 0.193);
  knightOutline.lineTo(0.079, 0.149);
  knightOutline.lineTo(0.052, 0.127);
  knightOutline.lineTo(0.006, 0.133);
  knightOutline.lineTo(0.023, 0.074);
  knightOutline.closePath();
  const knightHead = new THREE.ExtrudeGeometry(knightOutline, {
    depth: 0.048, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 1,
  });
  knightHead.translate(0, 0, -0.024);

  const backRank = ["rook", "knight", "bishop", "queen", "king", "bishop", "knight", "rook"] as const;

  for (let rank = 0; rank < 8; rank += 1) {
    for (let file = 0; file < 8; file += 1) {
      const x = (rank - 3.5) * squareSize;
      const z = (file - 3.5) * squareSize;
      const color = (rank + file) % 2 === 0 ? slate : limestone;
      box(board, color, [squareSize, 0.008, squareSize], [x, 0.031, z]);

      const piece = rank === 0 || rank === 7 ? backRank[file] : rank === 1 || rank === 6 ? "pawn" : null;
      if (!piece) continue;

      const set = rank < 2 ? ivory : ebony;
      const base = new THREE.Mesh(geometries[piece], set);
      base.position.set(x, 0.035, z);
      const shadow = new THREE.Mesh(shadowGeometry, shadowMaterial);
      shadow.position.set(x + 0.013, 0.0355, z - 0.012);
      shadow.rotation.x = -Math.PI / 2;
      board.add(shadow);
      base.rotation.y = rank < 2 ? 0 : Math.PI;
      board.add(base);

      if (piece === "knight") base.add(new THREE.Mesh(knightHead, set));
      if (piece === "king") {
        box(base, set, [0.024, 0.068, 0.024], [0, 0.273, 0]);
        box(base, set, [0.071, 0.024, 0.024], [0, 0.281, 0]);
      }
      if (piece === "rook") {
        for (let turret = 0; turret < 4; turret += 1) {
          const angle = turret * Math.PI / 2;
          const block = box(base, set, [0.029, 0.025, 0.044], [0.052 * Math.cos(angle), 0.19, 0.052 * Math.sin(angle)]);
          block.rotation.y = -angle;
        }
      }
    }
  }

  // The HTML hit target matches the paved playing surface.
  const hitArea = new THREE.Mesh(new THREE.PlaneGeometry(boardWidth + 0.15, boardWidth + 0.15));
  hitArea.visible = false;
  hitArea.rotation.set(-Math.PI / 2, 0, -Math.PI / 2);
  hitArea.position.y = 0.036;
  board.add(hitArea);
  return hitArea;
}

function buildParkFurniture(plaza: THREE.Group) {
  const stone = paint(0x8e8e79);
  const soil = paint(0x344239);
  const wood = paint(0x725046);
  const metal = paint(0x314440, 0.54);
  const bark = paint(0x66513d);
  const leaves = [paint(0x536c47), paint(0x768955), paint(0x49614b)];
  const canopyGeometry = new THREE.IcosahedronGeometry(1, 1);

  for (const side of [-1, 1]) {
    const bench = new THREE.Group();
    bench.position.set(10.52, 0.04, side * 2.78);
    plaza.add(bench);
    for (const z of [-0.84, 0.84]) {
      box(bench, metal, [0.47, 0.09, 0.13], [0.05, 0.08, z]);
      box(bench, metal, [0.10, 0.94, 0.10], [0.28, 0.47, z]);
      box(bench, metal, [0.10, 0.44, 0.10], [-0.21, 0.22, z]);
    }
    for (const depth of [-0.21, -0.05, 0.11, 0.27]) {
      box(bench, wood, [0.14, 0.064, 2.02], [depth, 0.46, 0]);
    }
    for (const y of [0.67, 0.86]) box(bench, wood, [0.077, 0.15, 2.02], [0.32, y, 0]);

    const planterX = 11.6;
    const planterZ = side * 5.15;
    box(plaza, stone, [2.34, 0.46, 2.2], [planterX, 0.23, planterZ]);
    box(plaza, soil, [2.14, 0.024, 2.0], [planterX, 0.468, planterZ]);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.23, 2.57, 8), bark);
    trunk.position.set(planterX, 1.7, planterZ);
    plaza.add(trunk);
    for (const [index, x, y, z, radius] of [
      [0, -0.41, 3.48, 0.22, 1.19], [1, 0.31, 3.94, -0.37, 1.13], [2, 0.55, 3.2, 0.48, 1.02],
    ]) {
      const crown = new THREE.Mesh(canopyGeometry, leaves[index]);
      crown.position.set(planterX + x, y, planterZ + z * side);
      crown.scale.set(radius, radius * 0.92, radius);
      plaza.add(crown);
    }
  }
}

export function buildChessPlaza(scene: THREE.Scene, anisotropy: number) {
  const { bay } = circuitStops.chess;
  const origin = trackPoint(bay, -9.4);
  const plaza = new THREE.Group();
  plaza.name = "chess-plaza";
  plaza.position.set(origin.x, 0.09, -origin.y);
  plaza.rotation.y = Math.PI - trackHeading(bay) - 0.22;
  scene.add(plaza);

  const concrete = paint(0xa9a491);
  const joints = paint(0x878878);
  const signFrame = paint(0x213636);
  const brass = paint(0xc09254, 0.57);

  box(plaza, concrete, [13.8, 0.14, 12.7], [5.68, -0.07, 0]);
  for (const x of [0.55, 2.25, 4, 5.75, 7.5, 9.25, 11]) {
    box(plaza, joints, [0.021, 0.011, 12.5], [x, 0.004, 0]);
  }
  for (const z of [-4.8, -3.2, -1.6, 0, 1.6, 3.2, 4.8]) {
    box(plaza, joints, [13.6, 0.011, 0.021], [5.68, 0.004, z]);
  }

  const board = buildChessBoard(plaza);
  buildParkFurniture(plaza);

  const roadsideSign = new THREE.Group();
  roadsideSign.position.set(0.06, 0, -5.62);
  roadsideSign.rotation.y = 0.18;
  plaza.add(roadsideSign);

  const sign = signPanel(["Chess"], 2.84, 0.91, { trimColor: "#e0ae64", fontSize: 145, anisotropy });
  sign.position.set(0, 2.31, -0.09);
  sign.rotation.y = Math.PI;
  roadsideSign.add(sign);
  box(roadsideSign, signFrame, [2.99, 1.04, 0.16], [0, 2.31, 0]);
  for (const x of [-1.21, 1.21]) {
    box(roadsideSign, signFrame, [0.125, 2.04, 0.125], [x, 1.03, 0]);
    box(roadsideSign, brass, [0.2, 0.11, 0.2], [x, 0.1, 0]);
  }

  const focus = plaza.localToWorld(new THREE.Vector3(boardCenter, 0.42, 0));
  return { plaza, board, focus, hotspots: [sign] };
}
