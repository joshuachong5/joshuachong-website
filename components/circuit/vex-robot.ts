import * as THREE from "three";
import { rearClampOffset, vexHang, vexIntakeSpeed, vexWallStakeArmPivot, vexRingRadius, vexRobotScale } from "./vex-run";

export function buildVexRobot() {
  const robot = new THREE.Group();
  const aluminum = new THREE.MeshStandardMaterial({ color: 0xb7c1c7, metalness: 0.24, roughness: 0.42 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x1b2228, roughness: 0.8 });
  const roller = new THREE.MeshStandardMaterial({ color: 0x788084, roughness: 0.64 });
  const red = new THREE.MeshStandardMaterial({ color: 0xaa172a, roughness: 0.53 });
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

  const cable = (points: readonly THREE.Vector3Tuple[], material: THREE.Material, radius = 0.009) => {
    const path = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
    add(new THREE.TubeGeometry(path, 16, radius, 5, false), material, 0, 0, 0);
  };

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
  const intakeHalfWidth = 0.19;
  const beltStart = new THREE.Vector3(-0.4, 0.16, 0);
  const beltEnd = new THREE.Vector3(0.18, 1.015, 0);
  const beltCenter = beltStart.clone().lerp(beltEnd, 0.5);
  const beltAngle = -Math.atan2(beltEnd.x - beltStart.x, beltEnd.y - beltStart.y);
  for (const side of [-1, 1]) {
    const z = side * 0.408;
    const gearZ = side * intakeHalfWidth;
    channel([-0.49, 0.173, z], [0.49, 0.173, z]);
    channel([-0.36, 0.22, gearZ], [beltEnd.x, beltEnd.y, gearZ], 0.060);
    channel([-0.36, 0.24, z * 0.88], [-0.11, 0.74, z * 0.92]);
    channel([-0.52, 0.145, z], [0.47, 0.145, z], 0.088);
    block(steel, 0.074, 0.114, 0.036, 0.13, 0.88, gearZ).rotation.z = -0.38;
    for (const [x, y, offset] of [[-0.36, 0.163, 1.08], [0.37, 0.163, 1.08], [-0.27, 0.40, 0.86], [0.34, 0.56, 0.93]]) {
      add(bolt, steel, x, y, z * offset).rotation.x = Math.PI / 2;
    }
    add(bolt, steel, 0.13, 0.94, gearZ).rotation.x = Math.PI / 2;
    block(dark, 0.10, 0.133, 0.068, 0.12, 0.93, gearZ).rotation.z = -0.49;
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
    for (const [x, y] of [[beltEnd.x, beltEnd.y], [-0.13, 0.84], [-0.42, 0.19]] as const) {
      const sprocket = new THREE.Group();
      sprocket.position.set(x, y, gearZ);
      sprocket.scale.setScalar(0.76);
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
  channel([beltEnd.x, beltEnd.y - 0.01, -0.21], [beltEnd.x, beltEnd.y - 0.01, 0.21], 0.047);
  channel([-0.13, 0.83, -0.205], [-0.13, 0.83, 0.205], 0.047);
  channel([-0.38, 0.43, -0.205], [-0.38, 0.43, 0.205], 0.047);

  const goalOutlet = new THREE.Vector3(0.24, 1.13, 0);
  const goalFlipPivot = goalOutlet.clone();
  goalFlipPivot.x += 0.15;
  for (const side of [-1, 1]) {
    channel([beltEnd.x, beltEnd.y, side * intakeHalfWidth], [goalOutlet.x, goalOutlet.y, side * 0.17], 0.036);
  }

  // Two chain runs and cleats are visible through the open intake frame.
  for (const offset of [-0.08, 0.08]) {
    block(dark, 0.028, beltStart.distanceTo(beltEnd), 0.025, beltCenter.x, beltCenter.y, offset).rotation.z = beltAngle;
  }
  const cleats = new THREE.InstancedMesh(new THREE.BoxGeometry(0.050, 0.013, 0.17), roller, 15);
  cleats.frustumCulled = false;
  robot.add(cleats);
  const link = new THREE.Object3D();
  link.rotation.z = beltAngle;
  // The front intake shaft carries four rubber flywheels with red hubs.
  const intakeShaft = new THREE.Group();
  intakeShaft.position.set(-0.454, 0.14, 0);
  robot.add(intakeShaft);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.54, 10), steel);
  shaft.rotation.x = Math.PI / 2;
  intakeShaft.add(shaft);
  const flywheelCore = new THREE.CylinderGeometry(0.054, 0.054, 0.061, 16);
  const flywheelHub = new THREE.CylinderGeometry(0.027, 0.027, 0.074, 10);
  const tread = new THREE.BoxGeometry(0.031, 0.019, 0.058);
  for (const z of [-0.225, -0.075, 0.075, 0.225]) {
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
      lug.position.set(-Math.sin(angle) * 0.052, Math.cos(angle) * 0.052, z);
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
  cable([[-0.32, 0.35, -0.26], [-0.41, 0.58, -0.28], [-0.2, 0.77, -0.32], [0.13, 0.9, -0.36]], dark);
  cable([[0.32, 0.31, 0.17], [0.07, 0.36, 0.32], [-0.34, 0.43, 0.29], [-0.42, 0.21, 0.28]], dark);
  for (const side of [-1, 1]) {
    block(dark, 0.032, 0.035, 0.055, 0.267, 0.259, side * 0.24);
    cable([[0.274, 0.269, side * 0.257], [0.351, 0.277, side * 0.29], [0.373, 0.341, side * 0.325],
      [0.238, 0.411, side * 0.308], [0.088, 0.361, side * 0.265], [-0.107, 0.345, -0.182]], dark);
    cable([[0.274, 0.270, side * 0.229], [0.343, 0.285, side * 0.269], [0.359, 0.35, side * 0.303],
      [0.219, 0.39, side * 0.287], [0.068, 0.345, side * 0.241], [-0.106, 0.331, -0.163]], red, 0.0065);
  }

  // The rear pneumatic actuators pivot with the goal clamp plate.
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
  const cylinderLength = 0.165;
  const barrelGeometry = new THREE.CylinderGeometry(0.032, 0.032, cylinderLength, 12);
  const cylinderCap = new THREE.CylinderGeometry(0.037, 0.037, 0.018, 12);
  const pistonGeometry = new THREE.CylinderGeometry(0.012, 0.012, 1, 10);
  const pinWorld = new THREE.Vector3();
  const cylinderAxis = new THREE.Vector3();
  block(dark, 0.065, 0.04, 0.11, 0.193, 0.391, 0);
  const tankRadius = 0.060;
  const tankX = 0.36;
  const tankY = 0.55;
  const tank = add(new THREE.CapsuleGeometry(tankRadius, 0.23, 5, 16), dark, tankX, tankY, 0);
  tank.rotation.x = Math.PI / 2;
  const tankBand = new THREE.TorusGeometry(tankRadius, 0.006, 6, 20);
  for (const z of [-0.086, 0.086]) {
    add(tankBand, aluminum, tankX, tankY, z);
    block(steel, 0.075, 0.093, 0.026, tankX, tankY - tankRadius - 0.04, z);
  }
  const tankFitting = add(new THREE.CylinderGeometry(0.018, 0.018, 0.042, 8), steel, tankX, tankY, 0.18);
  tankFitting.rotation.x = Math.PI / 2;
  cable([[tankX, tankY, 0.20], [0.325, 0.535, 0.216], [0.22, 0.457, 0.17], [0.193, 0.409, 0.049]], dark, 0.007);
  const clampActuators = [-1, 1].map((side) => {
    const base = new THREE.Vector3(0.29, 0.46, side * 0.12);
    const pin = new THREE.Vector3(0.14, 0.035, side * 0.12);
    const cylinder = new THREE.Group();
    cylinder.add(new THREE.Mesh(barrelGeometry, aluminum));
    for (const end of [-1, 1]) {
      const cap = new THREE.Mesh(cylinderCap, steel);
      cap.position.y = end * (cylinderLength / 2 - 0.009);
      cylinder.add(cap);
    }
    robot.add(cylinder);
    const piston = add(pistonGeometry, aluminum, 0, 0, 0);
    block(steel, 0.06, 0.072, 0.075, base.x, base.y, base.z);
    const linkage = new THREE.Mesh(bolt, steel);
    linkage.position.copy(pin);
    linkage.rotation.x = Math.PI / 2;
    clamp.add(linkage);
    cable([[0.192, 0.408, side * 0.047], [0.152, 0.457, side * 0.089],
      [0.217, 0.497, side * 0.155], [base.x, base.y, base.z]], dark, 0.007);
    return { base, pin, cylinder, piston };
  });

  // The raised pivot lets the fork sit flat at the existing conveyor handoff.
  const forkSeat = new THREE.Vector3(0.482, 0.053, 0);
  const armAxis = new THREE.Vector3(0, 0, 1);
  const wallStakeArm = new THREE.Group();
  wallStakeArm.position.set(...vexWallStakeArmPivot);
  robot.add(wallStakeArm);
  const pivot = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.76, 12), steel);
  pivot.rotation.x = Math.PI / 2;
  wallStakeArm.add(pivot);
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
  // Straddle the conveyor so a mobile-goal ring can pass through the lowered fork.
  const ringOuterRadius = vexRingRadius / vexRobotScale;
  const guideOffset = ringOuterRadius + 0.021;
  for (const side of [-1, 1]) {
    const railZ = side * (ringOuterRadius + 0.035);
    const guideZ = side * guideOffset;
    channel([0.015, 0, railZ], [forkSeat.x - 0.095, 0, railZ], 0.061, wallStakeArm);
    channel([forkSeat.x - 0.155, 0.002, railZ], [forkSeat.x - 0.015, forkSeat.y, railZ], 0.044, wallStakeArm);
    const hubGear = new THREE.Mesh(pivotGear, red);
    hubGear.position.z = side * 0.285;
    hubGear.rotation.x = Math.PI / 2;
    wallStakeArm.add(hubGear);
    for (let i = 0; i < 16; i += 1) {
      const angle = i * Math.PI / 8;
      const edge = new THREE.Mesh(tooth, red);
      edge.position.set(Math.cos(angle) * 0.093, Math.sin(angle) * 0.093, side * 0.285);
      edge.rotation.z = angle;
      wallStakeArm.add(edge);
    }
    channel([0.035, 0.19, side * 0.43], [wallStakeArm.position.x, wallStakeArm.position.y, side * 0.355], 0.073);
    block(dark, 0.18, 0.107, 0.11, wallStakeArm.position.x, wallStakeArm.position.y - 0.08, side * 0.187);
    const jaw = new THREE.Mesh(jawGeometry, dark);
    jaw.position.set(forkSeat.x - 0.025, 0.026, guideZ);
    wallStakeArm.add(jaw);
    const hook = new THREE.Mesh(hookGeometry, aluminum);
    hook.position.copy(hangSeat);
    hook.position.z = guideZ;
    hook.rotation.z = -vexHang.angle;
    wallStakeArm.add(hook);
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

  function animateMechanisms(intakeTime: number, clampClosure: number, armAngle: number) {
    clamp.rotation.z = THREE.MathUtils.lerp(0.92, -0.24, clampClosure);
    clamp.updateMatrix();
    for (const { base, pin, cylinder, piston } of clampActuators) {
      pinWorld.copy(pin).applyMatrix4(clamp.matrix);
      cylinderAxis.subVectors(pinWorld, base);
      const pistonLength = cylinderAxis.length() - cylinderLength;
      cylinderAxis.normalize();
      cylinder.position.copy(base).addScaledVector(cylinderAxis, cylinderLength / 2);
      cylinder.quaternion.setFromUnitVectors(THREE.Object3D.DEFAULT_UP, cylinderAxis);
      piston.position.copy(pinWorld).addScaledVector(cylinderAxis, -pistonLength / 2);
      piston.quaternion.copy(cylinder.quaternion);
      piston.scale.y = pistonLength;
    }
    wallStakeArm.rotation.z = armAngle;
    const conveyorTime = intakeTime * vexIntakeSpeed;
    intakeShaft.rotation.z = conveyorTime * 28;
    const offset = (conveyorTime * 6) % 1;
    sprockets.forEach((sprocket) => { sprocket.rotation.z = conveyorTime * 9; });
    for (let i = 0; i < cleats.count; i += 1) {
      const progress = (i + offset) / cleats.count;
      link.position.lerpVectors(beltStart, beltEnd, progress);
      link.updateMatrix();
      cleats.setMatrixAt(i, link.matrix);
    }
    cleats.instanceMatrix.needsUpdate = true;
  }

  return {
    robot,
    wheels,
    goalOutlet,
    goalFlipPivot,
    animateMechanisms,
    hangHookPosition: hangSeat.clone().applyAxisAngle(armAxis, vexHang.angle).add(wallStakeArm.position),
    armRingPosition: (position: THREE.Vector3, angle = wallStakeArm.rotation.z) =>
      position.copy(forkSeat).applyAxisAngle(armAxis, angle).add(wallStakeArm.position),
  };
}
