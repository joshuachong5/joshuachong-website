import * as THREE from "three";
import { box, paint, signPanel } from "./scene-primitives";
import { circuitStops, trackHeading, trackPoint } from "./track";

const squareSize = 0.215;
const boardWidth = 8 * squareSize;
const tableHeight = 1.12;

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

function buildChessTable(room: THREE.Group, wood: THREE.Material, trim: THREE.Material) {
  const table = new THREE.Group();
  table.position.x = 5.1;
  room.add(table);
  box(table, wood, [2.42, 0.12, 2.64], [0, tableHeight - 0.06, 0]);
  box(table, trim, [2.5, 0.046, 2.72], [0, tableHeight - 0.095, 0]);

  for (const x of [-0.99, 0.99]) {
    for (const z of [-1.07, 1.07]) {
      box(table, wood, [0.18, 1.03, 0.18], [x, 0.52, z]);
    }
  }

  const maple = paint(0xe9cc9f);
  const walnut = paint(0x79503b);
  const ivory = paint(0xffe5b6, 0.38);
  const ebony = paint(0x282534, 0.38);
  const boardTop = tableHeight + 0.072;
  box(table, walnut, [boardWidth + 0.16, 0.072, boardWidth + 0.16], [0, tableHeight + 0.036, 0]);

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
      const color = (rank + file) % 2 === 0 ? walnut : maple;
      box(table, color, [squareSize, 0.012, squareSize], [x, boardTop + 0.006, z]);

      const piece = rank === 0 || rank === 7 ? backRank[file] : rank === 1 || rank === 6 ? "pawn" : null;
      if (!piece) continue;

      const set = rank < 2 ? ivory : ebony;
      const base = new THREE.Mesh(geometries[piece], set);
      base.position.set(x, boardTop + 0.012, z);
      base.rotation.y = rank < 2 ? 0 : Math.PI;
      table.add(base);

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

  // The HTML control follows this plane, so it covers the board at any viewport size.
  const board = new THREE.Mesh(new THREE.PlaneGeometry(boardWidth + 0.16, boardWidth + 0.16));
  board.visible = false;
  board.rotation.set(-Math.PI / 2, 0, -Math.PI / 2);
  board.position.y = boardTop + 0.014;
  table.add(board);
  return board;
}

export function buildChessRoom(scene: THREE.Scene, anisotropy: number) {
  const { bay } = circuitStops.chess;
  const origin = trackPoint(bay, 9);
  const room = new THREE.Group();
  room.name = "chess-analysis-room";
  room.position.set(origin.x, 0.14, -origin.y);
  room.rotation.y = -trackHeading(bay) + 0.27;
  scene.add(room);

  const stone = paint(0x9f9784);
  const green = paint(0x233e3a);
  const ceiling = new THREE.MeshStandardMaterial({ color: 0x273d36, emissive: 0x192720, emissiveIntensity: 0.5 });
  const dark = paint(0x172b2d);
  const wood = paint(0x684035);
  const brass = paint(0xaf8351, 0.48);
  const plaster = paint(0xa89170);
  const floorboards = [paint(0x7e614a), paint(0x88684e), paint(0x735743)];

  box(room, stone, [11, 0.18, 11], [3.45, -0.08, 0]);
  box(room, ceiling, [8.45, 0.25, 8.3], [4.05, 4.14, 0]);
  box(room, dark, [0.34, 0.59, 8.38], [-0.12, 3.83, 0]);
  box(room, brass, [0.36, 0.046, 8.43], [-0.13, 3.54, 0]);

  for (const side of [-1, 1]) {
    box(room, green, [8.02, 3.99, 0.22], [4.17, 2.01, side * 4.03]);
    box(room, green, [0.3, 3.56, 1.97], [0.03, 1.79, side * 3.1]);
    box(room, dark, [0.48, 3.58, 0.18], [0, 1.79, side * 2.15]);
    box(room, brass, [0.026, 0.92, 0.043], [-0.252, 2.07, side * 2.15]);
    box(room, wood, [7.74, 0.14, 0.06], [4.11, 1.01, side * 3.9]);
  }

  box(room, plaster, [0.22, 3.99, 7.88], [8.13, 2.01, 0]);
  box(room, green, [0.12, 1.09, 7.88], [7.97, 0.56, 0]);
  box(room, wood, [0.18, 0.12, 7.9], [7.91, 1.12, 0]);

  floorboards.forEach((material, shade) => {
    for (let plank = shade; plank < 24; plank += floorboards.length) {
      box(room, material, [7.99, 0.03, 0.325], [4.09, 0.02, (plank - 11.5) * 0.328]);
    }
  });

  // A bookcase and a low bench frame the table from the entrance.
  box(room, wood, [0.48, 2.56, 1.77], [7.72, 1.29, -2.76]);
  const bookColors = [green, dark, brass, plaster, paint(0x784b43)];
  for (const y of [0.28, 0.82, 1.38, 1.94, 2.55]) {
    box(room, wood, [0.57, 0.07, 1.82], [7.46, y, -2.76]);
    if (y === 2.55) continue;
    for (let index = 0; index < 8; index += 1) {
      const height = 0.23 + ((index * 3 + Math.round(y * 10)) % 5) * 0.035;
      box(room, bookColors[(index + Math.round(y * 10)) % bookColors.length], [0.16, height, 0.14], [7.38, y + 0.035 + height / 2, -3.4 + 0.181 * index]);
    }
  }

  box(room, wood, [0.64, 0.47, 2.08], [7.63, 0.28, 2.66]);
  box(room, green, [0.65, 0.14, 2.04], [7.61, 0.58, 2.66]);
  box(room, brass, [0.065, 1.72, 2.9], [7.975, 2.39, 0]);
  box(room, green, [0.07, 1.62, 2.8], [7.929, 2.39, 0]);

  box(room, dark, [3.5, 0.022, 3.58], [5.14, 0.044, 0]);
  box(room, green, [3.35, 0.023, 3.43], [5.14, 0.05, 0]);
  const board = buildChessTable(room, wood, brass);

  const lampStem = new THREE.Mesh(new THREE.CylinderGeometry(0.023, 0.023, 1.04, 12), brass);
  lampStem.position.set(5.1, 3.5, 0);
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.42, 0.29, 24), green);
  shade.position.set(5.1, 2.86, 0);
  const diffuser = new THREE.Mesh(
    new THREE.CircleGeometry(0.386, 24),
    new THREE.MeshBasicMaterial({ color: 0xffe0a1 }),
  );
  diffuser.rotation.x = Math.PI / 2;
  diffuser.position.set(5.1, 2.711, 0);
  const lamp = new THREE.SpotLight(0xffce8c, 32, 7, 0.73, 0.65);
  lamp.position.set(5.1, 2.7, 0);
  lamp.target.position.set(5.1, 1.16, 0);
  room.add(lampStem, shade, diffuser, lamp, lamp.target);

  const sign = signPanel(["Chess"], 3.05, 0.94, { trimColor: "#d8b176", fontSize: 155, anisotropy });
  sign.position.set(-1.02, 3.2, 3.3);
  sign.rotation.y = -0.26;
  room.add(sign);
  const signCase = box(room, dark, [3.14, 1.04, 0.12], [-1, 3.2, 3.22]);
  signCase.rotation.y = sign.rotation.y;
  box(room, dark, [0.73, 0.11, 0.15], [-0.21, 3.23, 3.22]);

  return { room, board, hotspots: [sign] };
}
