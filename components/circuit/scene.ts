import * as THREE from "three";
import { garageNumber, garages, RACING_LINE_OFFSET, TRACK_HALF_WIDTH, TRACK_LENGTH, trackHeading, trackPoint } from "./track";

const GARAGE_FRONT = 10.75;
const GARAGE_DEPTH = 11.1;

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
  box(scene, concrete, [16, 0.2, 92], [15.4, 0.02, -59]);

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

function buildPits(scene: THREE.Scene) {
  const wall = paint(0xaab2b1);
  const roof = paint(0x434e58);
  const columns = paint(0xd8dace);
  const doorPaint = paint(0x303943);
  const slat = paint(0x4c5962);
  const glass = paint(0x4a697e, 0.28);
  const amber = new THREE.MeshBasicMaterial({ color: 0xf7b957 });
  const concrete = paint(0x858981);
  const innerWall = paint(0x9aa4aa);
  const wallBase = paint(0x505c63);
  const ceiling = paint(0x66727c);
  const ceilingLight = new THREE.MeshBasicMaterial({ color: 0xe2efff });
  const coneMaterial = paint(0xf48242);
  const coneGeometry = new THREE.CylinderGeometry(0.048, 0.23, 0.55, 12);
  box(scene, roof, [12.9, 0.33, 82], [16.4, 4.46, -59]);
  box(scene, columns, [0.19, 0.17, 82], [9.96, 4.5, -59]);
  for (const z of [10 - garages[0].bay, -10 - garages[garages.length - 1].bay]) {
    box(scene, wall, [GARAGE_DEPTH, 4.17, 0.25], [GARAGE_FRONT + GARAGE_DEPTH / 2, 2.15, z]);
  }

  return garages.map((garage, index) => {
    const bay = new THREE.Group();
    bay.name = garage.id;
    bay.position.set(GARAGE_FRONT, 0.14, -garage.bay);
    scene.add(bay);

    const interior = new THREE.Group();
    interior.name = "interior";
    bay.add(interior);
    box(interior, concrete, [GARAGE_DEPTH + 0.2, 0.08, 13.05], [GARAGE_DEPTH / 2, 0, 0]);
    box(interior, innerWall, [0.25, 4.05, 19.98], [GARAGE_DEPTH, 2.02, 0]);
    box(interior, wallBase, [0.025, 0.55, 12.8], [GARAGE_DEPTH - 0.14, 0.31, 0]);
    box(interior, ceiling, [GARAGE_DEPTH, 0.16, 13.13], [GARAGE_DEPTH / 2, 3.99, 0]);
    for (const side of [-1, 1]) {
      box(interior, innerWall, [GARAGE_DEPTH, 4.05, 0.23], [GARAGE_DEPTH / 2, 2.02, side * 6.47]);
      box(interior, wallBase, [GARAGE_DEPTH, 0.55, 0.025], [GARAGE_DEPTH / 2, 0.31, side * 6.34]);
      box(interior, ceilingLight, [7.3, 0.06, 0.24], [6.1, 3.89, side * 3.15]);
      box(bay, wall, [0.64, 4.15, 3.85], [0.36, 2.05, side * 8.09]);
      box(bay, columns, [0.95, 3.43, 0.38], [0.21, 1.7, side * 6.35]);
      box(bay, amber, [0.09, 1.28, 0.11], [-0.29, 0.84, side * 6.35]);
    }
    box(bay, columns, [0.84, 0.8, 19.98], [0.22, 3.75, 0]);
    box(bay, amber, [0.24, 0.075, 12.65], [-0.26, 3.35, 0]);

    const door = new THREE.Group();
    door.position.y = 3.3;
    bay.add(door);
    const doorFace = box(door, doorPaint, [0.14, 3.23, 12.46], [0.11, -1.61, 0]);
    doorFace.userData.garage = index;
    const hotspots: THREE.Mesh[] = [doorFace];
    box(door, glass, [0.1, 0.41, 11.85], [0.02, -0.68, 0]);
    for (let row = 0; row < 6; row += 1) {
      box(door, slat, [0.04, 0.024, 12.2], [0.02, -2.88 + row * 0.36, 0]);
    }

    const canvas = document.createElement("canvas");
    canvas.width = 768;
    canvas.height = 320;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.fillStyle = "#18252e";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "#f4b962";
      ctx.fillRect(24, 26, 155, 268);
      ctx.fillStyle = "#1b242d";
      ctx.font = "700 91px monospace";
      ctx.textAlign = "center";
      ctx.fillText(garageNumber(index), 101, 193);
      ctx.textAlign = "left";
      ctx.fillStyle = "#f6f3ea";
      ctx.font = "700 69px sans-serif";
      garage.sign.forEach((line, row) => ctx.fillText(line, 222, garage.sign.length === 1 ? 185 : 133 + row * 83));
      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      const material = new THREE.MeshBasicMaterial({ map: texture });
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.75), material);
      const angle = -0.21;
      sign.position.set(-1.95, 2.86, 7.6);
      sign.rotation.y = angle;
      sign.userData.garage = index;
      bay.add(sign);
      hotspots.push(sign);
      const back = box(bay, roof, [4.31, 1.86, 0.095], [-1.94, 2.86, 7.54]);
      back.rotation.y = angle;
      box(bay, roof, [0.11, 2.2, 0.13], [-1.94, 0.96, 7.55]);
    }

    for (const distance of [garage.bay - 6.5, garage.bay + 6.5]) {
      const cone = new THREE.Mesh(coneGeometry, coneMaterial);
      cone.position.set(7.6, 0.41, -distance);
      scene.add(cone);
    }

    return { door, hotspots };
  });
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

export function createCircuitScene(canvas: HTMLCanvasElement) {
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
  const bays = buildPits(scene);
  const hotspots = bays.flatMap((bay) => bay.hotspots);
  buildBackdrop(scene);
  const cockpit = buildCockpit(camera);

  let position = 0;
  let target = 0;
  let frame = 0;
  let previous = 0;
  let garageView: { index: number; progress: number; entering: boolean } | null = null;

  function moveDoor(index: number, progress: number) {
    const door = bays[index].door;
    door.visible = progress < 1;
    door.scale.y = Math.max(0.01, 1 - progress);
  }

  function render() {
    const here = trackPoint(position, RACING_LINE_OFFSET);
    const heading = trackHeading(position);
    camera.position.set(here.x, 1.74, -here.y);
    lookAt.set(here.x + 13 * Math.sin(heading), 0.82, -here.y - 13 * Math.cos(heading));
    const trackFov = camera.aspect < 0.8 ? 77 : 60;
    let fov = trackFov;
    let turn = 0;

    if (garageView) {
      const { index, progress } = garageView;
      const bay = garages[index];
      turn = THREE.MathUtils.smootherstep(progress, 0, 0.62);
      const approach = THREE.MathUtils.smootherstep(progress, 0.23, 1);
      const garageFov = Math.max(49, THREE.MathUtils.radToDeg(2 * Math.atan(0.67 / camera.aspect)));
      const standOff = THREE.MathUtils.lerp(0.42, 2.05, THREE.MathUtils.smoothstep(camera.aspect, 0.55, 1.5));
      camera.position.x = THREE.MathUtils.lerp(camera.position.x, GARAGE_FRONT - standOff, approach);
      camera.position.y = THREE.MathUtils.lerp(camera.position.y, 2.16, approach);
      camera.position.z = THREE.MathUtils.lerp(camera.position.z, -bay.bay, approach);
      lookAt.x = THREE.MathUtils.lerp(lookAt.x, GARAGE_FRONT + 6.7, turn);
      lookAt.y = THREE.MathUtils.lerp(lookAt.y, 1.95, turn);
      lookAt.z = THREE.MathUtils.lerp(lookAt.z, -bay.bay, turn);
      fov = THREE.MathUtils.lerp(trackFov, garageFov, approach);
      moveDoor(index, THREE.MathUtils.smootherstep(progress, 0.22, 0.84));
    }

    cockpit.position.y = -0.14 - turn * 1.8;
    cockpit.visible = turn < 0.95;
    camera.lookAt(lookAt);
    camera.fov = fov;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  }

  function animate(now: number) {
    const elapsed = previous ? Math.min(now - previous, 40) : 16;
    previous = now;
    position += (target - position) * (1 - Math.exp(-elapsed / 105));
    const trackDone = Math.abs(target - position) < 0.015;
    if (trackDone) position = target;

    let garageDone = true;
    if (garageView) {
      const goal = garageView.entering ? 1 : 0;
      const change = elapsed / (garageView.entering ? 1100 : 820);
      garageView.progress = THREE.MathUtils.clamp(garageView.progress + (garageView.entering ? change : -change), 0, 1);
      garageDone = garageView.progress === goal;
      if (garageDone && goal === 0) {
        moveDoor(garageView.index, 0);
        garageView = null;
      }
    }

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
      if (!garageView) pause();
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

  function setGarage(index: number | null, instant = false) {
    if (index === null) {
      if (!garageView) return;
      if (instant) {
        moveDoor(garageView.index, 0);
        garageView = null;
      } else {
        garageView.entering = false;
      }
    } else if (garageView?.index === index) {
      garageView.entering = true;
      if (instant) garageView.progress = 1;
    } else {
      if (garageView) moveDoor(garageView.index, 0);
      garageView = { index, progress: instant ? 1 : 0, entering: true };
    }

    if (instant) render();
    else requestFrame();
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

  return {
    setPosition,
    setGarage,
    garageAt(clientX: number, clientY: number): number | null {
      const { left, top, width, height } = canvas.getBoundingClientRect();
      pointer.set((clientX - left) / width * 2 - 1, 1 - (clientY - top) / height * 2);
      ray.setFromCamera(pointer, camera);
      return ray.intersectObjects(hotspots, false)[0]?.object.userData.garage ?? null;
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
