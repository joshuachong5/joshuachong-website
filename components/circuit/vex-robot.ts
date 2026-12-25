import * as THREE from "three";
import { rearClampOffset, vexHang, vexIntakeSpeed, vexLadyBrownPivot, vexRingRadius, vexRobotScale } from "./vex-run";

export function buildVexRobot() {
  const robot = new THREE.Group();
  const aluminum = new THREE.MeshStandardMaterial({ color: 0xb7c1c7, metalness: 0.24, roughness: 0.42 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x1b2228, roughness: 0.8 });
  const roller = new THREE.MeshStandardMaterial({ color: 0x788084, roughness: 0.64 });
  const red = new THREE.MeshStandardMaterial({ color: 0xaa172a, roughness: 0.53 });
  const orange = new THREE.MeshStandardMaterial({ color: 0xee7839, roughness: 0.7 });
  const plastic = new THREE.MeshStandardMaterial({ color: 0xecebe4, roughness: 0.68 });
  const steel = new THREE.MeshStandardMaterial({ color: 0x59646e, metalness: 0.34, roughness: 0.38 });

  const add = (geometry: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z: number) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    robot.add(mesh);
    return mesh;
  };

  const block = (material: THREE.Material, width: number, height: number, depth: number, x: number, y: number, z: number) =>
    add(new THREE.BoxGeometry(width, height, depth), material, x, y, z);

  const channel = (start: THREE.Vector3Tuple, end: THREE.Vector3Tuple, height = 0.068, parent: THREE.Object3D = robot) => {
    const a = new THREE.Vector3(...start);
    const b = new THREE.Vector3(...end);
    const vector = b.clone().sub(a);
    const length = vector.length();
    const center = a.addScaledVector(vector, 0.5);
    const face = new THREE.Shape();
    face.moveTo(-length / 2, -height / 2);
    face.lineTo(length / 2, -height / 2);
    face.lineTo(length / 2, height / 2);
    face.lineTo(-length / 2, height / 2);
    face.closePath();
    for (const y of height > 0.08 ? [-0.018, 0.018] : [0]) {
      for (let x = -length / 2 + 0.036; x < length / 2 - 0.02; x += 0.041) {
        const hole = new THREE.Path();
        const r = 0.011;
        hole.moveTo(x - r, y - r);
        hole.lineTo(x - r, y + r);
        hole.lineTo(x + r, y + r);
        hole.lineTo(x + r, y - r);
        hole.closePath();
        face.holes.push(hole);
      }
    }
    const beam = new THREE.Mesh(new THREE.ExtrudeGeometry(face, { depth: 0.016, bevelEnabled: false }), aluminum);
    beam.position.copy(center);
    parent.add(beam);
    beam.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), vector.normalize());
    for (const side of [-1, 1]) {
      const lip = new THREE.Mesh(new THREE.BoxGeometry(length, 0.009, 0.037), aluminum);
      lip.position.set(0, side * (height / 2 - 0.004), -0.014);
      beam.add(lip);
    }
  };

  block(dark, 0.67, 0.035, 0.56, 0.06, 0.107, 0);
  for (const x of [-0.48, 0.48]) {
    channel([x, 0.16, -0.45], [x, 0.16, 0.45]);
  }
  const tire = new THREE.CylinderGeometry(0.112, 0.112, 0.063, 20);
  const omniRoller = new THREE.CylinderGeometry(0.014, 0.017, 0.055, 7);
  const gearCore = new THREE.CylinderGeometry(0.077, 0.077, 0.027, 20);
  const tooth = new THREE.BoxGeometry(0.022, 0.026, 0.017);
  const axle = new THREE.CylinderGeometry(0.019, 0.019, 0.049, 10);
  const bolt = new THREE.CylinderGeometry(0.016, 0.016, 0.012, 6);
  const wheels: THREE.Group[] = [];
  const sprockets: THREE.Group[] = [];
  for (const side of [-1, 1]) {
    const z = side * 0.408;
    channel([-0.49, 0.173, z], [0.49, 0.173, z]);
    channel([-0.32, 0.23, z * 0.73], [0.22, 1.105, z * 0.74], 0.088);
    channel([0.41, 0.20, z * 0.83], [0.21, 1.105, z * 0.74]);
    channel([-0.39, 0.38, z * 0.88], [0.29, 0.66, z * 0.89]);
    channel([-0.36, 0.24, z * 0.88], [-0.11, 0.74, z * 0.92]);
    channel([-0.52, 0.145, z], [0.47, 0.145, z], 0.088);
    channel([-0.31, 0.27, z * 0.75], [0.26, 1.12, z * 0.75], 0.089);
    channel([-0.41, 0.47, z * 0.79], [0.41, 0.77, z * 0.84]);
    block(steel, 0.093, 0.15, 0.042, 0.15, 0.88, z * 0.9).rotation.z = -0.38;
    for (const [x, y, offset] of [[-0.36, 0.163, 1.08], [0.37, 0.163, 1.08], [0.18, 0.94, 0.93], [-0.27, 0.40, 0.86], [0.34, 0.56, 0.93]]) {
      add(bolt, steel, x, y, z * offset).rotation.x = Math.PI / 2;
    }
    block(dark, 0.13, 0.18, 0.085, 0.135, 0.95, z * 0.83).rotation.z = -0.49;
    block(orange, 0.37, 0.012, 0.014, -0.032, 0.398, z * 0.85).rotation.z = -0.73;
    block(plastic, 0.045, 0.13, 0.25, 0.505, 0.13, side * 0.219).rotation.z = -0.28;
    for (const x of [-0.33, 0, 0.33]) {
      const wheel = new THREE.Group();
      wheel.position.set(x, 0.113, z);
      robot.add(wheel);
      wheels.push(wheel);
      const body = new THREE.Mesh(tire, dark);
      body.rotation.x = Math.PI / 2;
      wheel.add(body);
      const hub = new THREE.Mesh(gearCore, steel);
      hub.scale.set(0.71, 0.8, 0.71);
      hub.rotation.x = Math.PI / 2;
      hub.position.z = side * 0.029;
      wheel.add(hub);
      for (let i = 0; i < 8; i += 1) {
        const angle = i * Math.PI / 4;
        const barrel = new THREE.Mesh(omniRoller, roller);
        barrel.position.set(0.104 * Math.cos(angle), 0.104 * Math.sin(angle), 0);
        barrel.rotation.z = angle;
        wheel.add(barrel);
      }
    }
    for (const [x, y] of [[0.22, 1.105], [-0.13, 0.91], [-0.42, 0.21]] as const) {
      const gearZ = z * 0.77;
      const sprocket = new THREE.Group();
      sprocket.position.set(x, y, gearZ);
      robot.add(sprocket);
      sprockets.push(sprocket);
      const core = new THREE.Mesh(gearCore, red);
      core.rotation.x = Math.PI / 2;
      sprocket.add(core);
      const pin = new THREE.Mesh(axle, aluminum);
      pin.rotation.x = Math.PI / 2;
      sprocket.add(pin);
      for (let i = 0; i < 18; i += 1) {
        const angle = i * Math.PI / 9;
        const tip = new THREE.Mesh(tooth, red);
        tip.position.set(Math.cos(angle) * 0.082, Math.sin(angle) * 0.082, 0);
        tip.rotation.z = angle;
        sprocket.add(tip);
      }
    }
  }
  channel([0.22, 1.095, -0.345], [0.22, 1.095, 0.345]);
  channel([-0.13, 0.91, -0.34], [-0.13, 0.91, 0.34]);
  channel([-0.38, 0.45, -0.34], [-0.38, 0.45, 0.34]);

  const goalOutlet = new THREE.Vector3(0.24, 1.13, 0);
  const goalFlipPivot = goalOutlet.clone();
  goalFlipPivot.x += 0.15;

  // Two chain runs and cleats are visible through the open intake frame.
  for (const offset of [-0.112, 0.112]) {
    block(dark, 0.036, 1.03, 0.033, -0.045, 0.62, offset).rotation.z = -0.53;
  }
  const cleats = new THREE.InstancedMesh(new THREE.BoxGeometry(0.054, 0.013, 0.235), roller, 15);
  cleats.frustumCulled = false;
  robot.add(cleats);
  const link = new THREE.Object3D();
  link.rotation.z = -0.53;
  // The front intake shaft carries four rubber flywheels with red hubs.
  const intakeShaft = new THREE.Group();
  intakeShaft.position.set(-0.454, 0.14, 0);
  robot.add(intakeShaft);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.74, 10), steel);
  shaft.rotation.x = Math.PI / 2;
  intakeShaft.add(shaft);
  const flywheelCore = new THREE.CylinderGeometry(0.068, 0.068, 0.074, 16);
  const flywheelHub = new THREE.CylinderGeometry(0.033, 0.033, 0.088, 10);
  const tread = new THREE.BoxGeometry(0.037, 0.023, 0.072);
  for (const z of [-0.285, -0.105, 0.105, 0.285]) {
    const core = new THREE.Mesh(flywheelCore, dark);
    const hub = new THREE.Mesh(flywheelHub, red);
    for (const part of [core, hub]) {
      part.rotation.x = Math.PI / 2;
      part.position.z = z;
      intakeShaft.add(part);
    }
    for (let i = 0; i < 8; i += 1) {
      const angle = i * Math.PI / 4;
      const lug = new THREE.Mesh(tread, roller);
      lug.position.set(-Math.sin(angle) * 0.066, Math.cos(angle) * 0.066, z);
      lug.rotation.z = angle;
      intakeShaft.add(lug);
    }
  }
  block(dark, 0.20, 0.19, 0.225, -0.19, 0.3, -0.18).rotation.z = -0.24;
  const screen = new THREE.MeshBasicMaterial({ color: 0x5c93ae });
  block(screen, 0.012, 0.092, 0.126, -0.294, 0.329, -0.18).rotation.z = -0.24;
  for (const offset of [-0.24, 0.24]) {
    block(dark, 0.244, 0.118, 0.14, 0.155, 0.205, offset);
    for (let rib = 0; rib < 4; rib += 1) {
      block(steel, 0.022, 0.013, 0.109, 0.076 + rib * 0.047, 0.267, offset);
    }
  }
  block(dark, 0.22, 0.111, 0.265, 0.27, 0.32, 0).rotation.z = -0.14;
  block(steel, 0.025, 0.088, 0.18, 0.376, 0.34, 0);
  for (const [points, material] of [
    [[[-0.32, 0.35, -0.26], [-0.41, 0.58, -0.28], [-0.2, 0.77, -0.32], [0.13, 0.9, -0.36]], dark],
    [[[0.32, 0.31, 0.17], [0.07, 0.36, 0.32], [-0.34, 0.43, 0.29], [-0.42, 0.21, 0.28]], dark],
    [[[0.38, 0.2, -0.27], [0.27, 0.26, -0.36], [0.09, 0.5, -0.33], [0.02, 0.69, -0.34]], orange],
  ] as const) {
    const path = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
    add(new THREE.TubeGeometry(path, 16, 0.009, 5, false), material, 0, 0, 0);
  }

  // The pneumatic cylinder lowers a single metal plate onto the goal base.
  const clamp = new THREE.Group();
  clamp.position.set(0.45, 0.224, 0);
  robot.add(clamp);
  const clampHinge = add(new THREE.CylinderGeometry(0.028, 0.028, 0.37, 12), steel, clamp.position.x, clamp.position.y, 0);
  clampHinge.rotation.x = Math.PI / 2;
  const plateReach = rearClampOffset / vexRobotScale - clamp.position.x - 0.13;
  const clampOutline = new THREE.Shape();
  clampOutline.moveTo(0, -0.165);
  clampOutline.lineTo(plateReach, -0.165);
  clampOutline.lineTo(plateReach, -0.085);
  clampOutline.lineTo(plateReach - 0.065, -0.062);
  clampOutline.lineTo(plateReach - 0.065, 0.062);
  clampOutline.lineTo(plateReach, 0.085);
  clampOutline.lineTo(plateReach, 0.165);
  clampOutline.lineTo(0, 0.165);
  clampOutline.closePath();
  const clampPlate = new THREE.Mesh(new THREE.ExtrudeGeometry(clampOutline, { depth: 0.024, bevelEnabled: false }), aluminum);
  clampPlate.rotation.x = -Math.PI / 2;
  clampPlate.position.y = -0.012;
  clamp.add(clampPlate);
  const actuatorBase = new THREE.Vector3(0.29, 0.46, 0.12);
  const actuatorPin = new THREE.Vector3(0.14, 0.035, 0.12);
  const cylinderLength = 0.165;
  const cylinder = add(new THREE.CylinderGeometry(0.035, 0.035, cylinderLength, 12), dark, 0, 0, 0);
  const piston = add(new THREE.CylinderGeometry(0.013, 0.013, 1, 10), aluminum, 0, 0, 0);
  const pinWorld = new THREE.Vector3();
  const cylinderAxis = new THREE.Vector3();
  block(steel, 0.06, 0.072, 0.087, actuatorBase.x, actuatorBase.y, actuatorBase.z);
  const linkage = new THREE.Mesh(bolt, steel);
  linkage.position.copy(actuatorPin);
  linkage.rotation.x = Math.PI / 2;
  clamp.add(linkage);

  // The raised pivot lets the fork sit flat at the existing conveyor handoff.
  const forkSeat = new THREE.Vector3(0.482, 0.053, 0);
  const armAxis = new THREE.Vector3(0, 0, 1);
  const ladyBrown = new THREE.Group();
  ladyBrown.position.set(...vexLadyBrownPivot);
  robot.add(ladyBrown);
  const pivot = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.69, 12), steel);
  pivot.rotation.x = Math.PI / 2;
  ladyBrown.add(pivot);
  const pivotGear = new THREE.CylinderGeometry(0.091, 0.091, 0.026, 24);
  const jawShape = new THREE.Shape();
  jawShape.moveTo(-0.10, -0.055);
  jawShape.lineTo(0.115, -0.048);
  jawShape.lineTo(0.108, 0.023);
  jawShape.lineTo(0.059, 0.039);
  jawShape.lineTo(0.019, -0.001);
  jawShape.lineTo(-0.105, 0.012);
  jawShape.closePath();
  const jawDepth = 0.033;
  const jawGeometry = new THREE.ExtrudeGeometry(jawShape, { depth: jawDepth, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.006, bevelSegments: 1 });
  jawGeometry.translate(0, 0, -jawDepth / 2);
  const hangSeat = new THREE.Vector3(...vexHang.hookSeat);
  const hookProfile = new THREE.Shape();
  hookProfile.moveTo(-0.085, -0.018);
  hookProfile.lineTo(-0.085, 0.091);
  hookProfile.lineTo(0.105, 0.091);
  hookProfile.lineTo(0.105, 0.072);
  hookProfile.lineTo(0.072, 0.055);
  hookProfile.lineTo(-0.055, 0.055);
  hookProfile.lineTo(-0.055, -0.018);
  hookProfile.closePath();
  const hookGeometry = new THREE.ExtrudeGeometry(hookProfile, { depth: 0.025, bevelEnabled: false });
  hookGeometry.translate(0, 0, -0.0125);
  // Leave the ring hole open and support the outside of the rim on each side.
  const guideOffset = vexRingRadius / vexRobotScale - jawDepth / 2 - 0.009;
  for (const side of [-1, 1]) {
    const offset = side * 0.228;
    const guideZ = side * guideOffset;
    channel([0.015, 0, offset], [forkSeat.x - 0.095, 0, guideZ], 0.061, ladyBrown);
    channel([forkSeat.x - 0.155, 0.002, guideZ], [forkSeat.x - 0.015, forkSeat.y, guideZ], 0.044, ladyBrown);
    const hubGear = new THREE.Mesh(pivotGear, red);
    hubGear.position.z = side * 0.285;
    hubGear.rotation.x = Math.PI / 2;
    ladyBrown.add(hubGear);
    for (let i = 0; i < 16; i += 1) {
      const angle = i * Math.PI / 8;
      const edge = new THREE.Mesh(tooth, red);
      edge.position.set(Math.cos(angle) * 0.093, Math.sin(angle) * 0.093, side * 0.285);
      edge.rotation.z = angle;
      ladyBrown.add(edge);
    }
    channel([-0.13, 0.91, side * 0.29], [ladyBrown.position.x, ladyBrown.position.y, side * 0.29]);
    block(dark, 0.18, 0.107, 0.11, ladyBrown.position.x, ladyBrown.position.y - 0.08, offset * 0.82);
    const jaw = new THREE.Mesh(jawGeometry, dark);
    jaw.position.set(forkSeat.x - 0.025, 0.026, guideZ);
    ladyBrown.add(jaw);
    const hook = new THREE.Mesh(hookGeometry, aluminum);
    hook.position.copy(hangSeat);
    hook.position.z = guideZ;
    hook.rotation.z = -vexHang.angle;
    ladyBrown.add(hook);
  }

  const plate = document.createElement("canvas");
  plate.width = 256;
  plate.height = 128;
  const label = plate.getContext("2d");
  if (label) {
    label.fillStyle = "#ac1427";
    label.fillRect(0, 0, 256, 128);
    label.strokeStyle = "#d96162";
    label.lineWidth = 5;
    label.strokeRect(8, 8, 240, 112);
    label.fillStyle = "#fff1e9";
    label.font = "bold 23px sans-serif";
    label.textAlign = "center";
    label.fillText("VEX", 128, 33);
    label.font = "bold 64px sans-serif";
    label.textAlign = "center";
    label.textBaseline = "middle";
    label.fillText("955R", 128, 77);
  }
  const plateTexture = new THREE.CanvasTexture(plate);
  plateTexture.colorSpace = THREE.SRGBColorSpace;
  const plateMaterial = new THREE.MeshBasicMaterial({ map: plateTexture });
  for (const side of [-1, 1]) {
    add(new THREE.PlaneGeometry(0.32, 0.16), plateMaterial, -0.20, 0.625, side * 0.414).rotation.y = side < 0 ? Math.PI : 0;
  }

  function animateMechanisms(intakeTime: number, clampClosure: number, armExtension: number, hangArmAngle?: number) {
    clamp.rotation.z = THREE.MathUtils.lerp(0.92, -0.24, clampClosure);
    clamp.updateMatrix();
    pinWorld.copy(actuatorPin).applyMatrix4(clamp.matrix);
    cylinderAxis.subVectors(pinWorld, actuatorBase);
    const pistonLength = cylinderAxis.length() - cylinderLength;
    cylinderAxis.normalize();
    cylinder.position.copy(actuatorBase).addScaledVector(cylinderAxis, cylinderLength / 2);
    cylinder.quaternion.setFromUnitVectors(THREE.Object3D.DEFAULT_UP, cylinderAxis);
    piston.position.copy(pinWorld).addScaledVector(cylinderAxis, -pistonLength / 2);
    piston.quaternion.copy(cylinder.quaternion);
    piston.scale.y = pistonLength;
    ladyBrown.rotation.z = hangArmAngle ?? 2.78 * armExtension;
    const conveyorTime = intakeTime * vexIntakeSpeed;
    intakeShaft.rotation.z = conveyorTime * 28;
    const offset = (conveyorTime * 6) % 1;
    sprockets.forEach((sprocket) => { sprocket.rotation.z = conveyorTime * 9; });
    for (let i = 0; i < cleats.count; i += 1) {
      const progress = (i + offset) / cleats.count;
      link.position.set(-0.4 + progress * 0.63, 0.16 + progress * 0.94, 0);
      link.updateMatrix();
      cleats.setMatrixAt(i, link.matrix);
    }
    cleats.instanceMatrix.needsUpdate = true;
    return ladyBrown.rotation.z;
  }

  return {
    robot,
    wheels,
    goalOutlet,
    goalFlipPivot,
    animateMechanisms,
    hangHookPosition: hangSeat.clone().applyAxisAngle(armAxis, vexHang.angle).add(ladyBrown.position),
    armRingPosition: (position: THREE.Vector3, angle = ladyBrown.rotation.z) =>
      position.copy(forkSeat).applyAxisAngle(armAxis, angle).add(ladyBrown.position),
  };
}
