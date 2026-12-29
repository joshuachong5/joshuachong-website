import * as THREE from "three";

type Block = {
  x: number;
  y: number;
  z: number;
  width: number;
  height: number;
  depth: number;
  color: number;
};

const limestone = 0x514c43;
const brick = 0x493830;
const concrete = 0x3e4747;
const steel = 0x879fa1;
const blueGlass = 0x254a55;
const greenGlass = 0x214147;
const stoneWindow = 0x152930;
const circuitQuay = -167;
const manhattanQuay = -224;

function buildSky(scene: THREE.Scene, daylight: { value: number }, night: { value: number }) {
  const canvas = document.createElement("canvas");
  canvas.width = 4096;
  canvas.height = 2048;
  const context = canvas.getContext("2d");
  if (!context) return;

  const width = canvas.width / 2;
  const height = canvas.height / 2;
  context.scale(2, 2);
  const sky = context.createLinearGradient(0, 0, 0, height * 0.6);
  sky.addColorStop(0, "#030914");
  sky.addColorStop(0.65, "#071727");
  sky.addColorStop(1, "#124353");
  context.fillStyle = sky;
  context.fillRect(0, 0, width, height);

  let seed = 11;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  }

  const glow = (x: number, y: number, spread: number, color: string) => {
    const gradient = context.createRadialGradient(x, y, 0, x, y, spread);
    gradient.addColorStop(0, color);
    gradient.addColorStop(1, "transparent");
    context.fillStyle = gradient;
    context.fillRect(x - spread, y - spread, spread * 2, spread * 2);
  };

  glow(1560, 435, 156, "rgba(17, 137, 164, .57)");
  glow(1620, 393, 112, "rgba(18, 104, 158, .48)");
  glow(1785, 502, 180, "rgba(17, 92, 117, .44)");
  for (let i = 0; i < 150; i += 1) {
    const y = 185 + random() * 290;
    const x = 1695 - (y - 185) * 0.8 + (random() - 0.5) * 126;
    glow(x, y, 8 + random() * 31, "rgba(23, 111, 173, .045)");
  }

  for (let i = 0; i < 10500; i += 1) {
    const y = 50 + random() * 468;
    const x = i < 7900 ? random() * width : 1695 - (y - 185) * 0.8 + (random() - 0.5) * 202;
    const opacity = (0.12 + random() * 0.61) * (1 - THREE.MathUtils.smoothstep(y, 460, 518));
    const size = i % 63 === 0 ? 1.38 : 0.34 + random() * 0.5;
    context.fillStyle = `rgba(179, 213, 236, ${opacity})`;
    context.fillRect(x, y, size, size);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.MeshBasicMaterial({
    map: texture, side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false,
  });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.circuitDaylight = daylight;
    shader.uniforms.circuitNight = night;
    shader.fragmentShader = shader.fragmentShader.replace("#include <map_pars_fragment>", `
      #include <map_pars_fragment>
      uniform float circuitDaylight;
      uniform float circuitNight;
    `).replace("#include <map_fragment>", `
      #include <map_fragment>
      float skyHeight = max(0.0, vMapUv.y - 0.5);
      float overhead = smoothstep(0.0, 0.25, skyHeight);
      vec3 twilight = mix(vec3(0.51, 0.23, 0.18), vec3(0.026, 0.077, 0.19), smoothstep(0.0, 0.16, skyHeight));
      vec3 day = mix(vec3(0.56, 0.72, 0.79), vec3(0.15, 0.39, 0.64), overhead);
      diffuseColor.rgb = mix(mix(twilight, day, circuitDaylight), diffuseColor.rgb, circuitNight);
    `);
  };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(520, 48, 24), material);
  dome.name = "circuit-sky";
  dome.position.set(0, 0, -85);
  dome.renderOrder = -1;
  scene.add(dome);
}

type Facade = "stone" | "glass" | "grid";

export function buildManhattanSkyline(scene: THREE.Scene) {
  const daylight = { value: 0 };
  const night = { value: 1 };
  buildSky(scene, daylight, night);
  const skyline = new THREE.Group();
  skyline.name = "manhattan-skyline";
  skyline.position.set(10, 0, -150);
  skyline.scale.set(1, 1.18, 1.06);
  scene.add(skyline);

  const blocks: Block[] = [];
  const material = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.circuitDaylight = daylight;
    // Keep the more distant skyline legible without changing fog around the circuit.
    shader.fragmentShader = shader.fragmentShader.replace("#include <common>", `
      #include <common>
      uniform float circuitDaylight;
    `).replace("#include <color_fragment>", `
      #include <color_fragment>
      // Lift shadow detail and soften the contrast of the windows in daylight.
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.085, 0.10, 0.12) + diffuseColor.rgb * 0.62, circuitDaylight);
    `).replace(
      "#include <fog_fragment>",
      THREE.ShaderChunk.fog_fragment.replace("fogFar, vFogDepth", "fogFar + 390.0, vFogDepth"),
    );
  };

  function block(x: number, base: number, z: number, width: number, height: number, depth: number, color: number) {
    blocks.push({ x, y: base + height / 2, z, width, height, depth, color });
  }

  function tower(x: number, z: number, width: number, height: number, depth: number, color: number, facade: Facade, base = 0) {
    block(x, base, z, width, height, depth, color);
    const streetFace = z + depth / 2;
    const pitch = facade === "grid" ? 2.0 : 1.8;
    for (let floor = 1; floor * pitch < height - 0.8; floor += 1) {
      const y = base + floor * pitch;
      if (facade === "glass") {
        const band = floor % 6 === 0 ? 0x3b777d : 0x193941;
        block(x, y, streetFace, width - 0.25, 0.18, 0.07, band);
        block(x - width / 2, y, z, 0.07, 0.18, depth - 0.25, band);
      }

      const gap = facade === "grid" ? 1.85 : 1.54;
      const size = facade === "grid" ? 1.34 : 0.84;
      const relief = facade === "grid" && floor % 9 === 0;
      const windowHeight = relief ? 1.45 : facade === "grid" ? 1.34 : 1.03;
      for (const [span, front] of [[width, true], [depth, false]] as const) {
        const count = Math.floor((span - 0.45) / gap);
        for (let column = 0; column < count; column += 1) {
          const offset = (column - (count - 1) / 2) * gap;
          const light = Math.abs(Math.round(x * 7 + z * 11 + floor * 13 + column * 29 + (front ? 0 : 19))) % 37;
          const lit = light < (facade === "glass" ? 12 : 14);
          const tint = lit
            ? facade === "glass" ? (light < 3 ? 0xb5f1ef : 0x76babe) : (light < 5 ? 0xf1bf81 : 0xad7953)
            : stoneWindow;
          if (facade === "glass" && !lit) continue;
          if (front) block(x + offset, y, streetFace, size, windowHeight, 0.07, tint);
          else block(x - width / 2, y, z + offset, 0.07, windowHeight, size, tint);
        }
      }
    }
    if (facade === "glass") {
      for (const [span, front] of [[width, true], [depth, false]] as const) {
        const panes = Math.round(span / 1.75);
        for (let pane = 1; pane < panes; pane += 1) {
          const offset = span * (pane / panes - 0.5);
          if (front) block(x + offset, base, streetFace, 0.11, height, 0.08, 0x447178);
          else block(x - width / 2, base, z + offset, 0.08, height, 0.11, 0x447178);
        }
      }
    }
  }

  function shadeGeometry(geometry: THREE.BufferGeometry, color: number) {
    geometry.computeVertexNormals();
    const normals = geometry.attributes.normal;
    const shades: number[] = [];
    const tint = new THREE.Color(color);
    for (let i = 0; i < normals.count; i += 1) {
      const shade = 0.86 + 0.14 * normals.getY(i) - 0.16 * normals.getX(i) + 0.09 * normals.getZ(i);
      shades.push(tint.r * shade, tint.g * shade, tint.b * shade);
    }
    geometry.setAttribute("color", new THREE.Float32BufferAttribute(shades, 3));
    return geometry;
  }

  function shapedMesh(geometry: THREE.BufferGeometry, color: number, x: number, y: number, z: number) {
    const mesh = new THREE.Mesh(shadeGeometry(geometry, color), material);
    mesh.position.set(x, y, z);
    skyline.add(mesh);
    return mesh;
  }

  function facetedTower(x: number, z: number, base: number, height: number, bottomWidth: number, topWidth: number, color: number, rotatedRoof = false) {
    const lower = bottomWidth / 2;
    const upper = topWidth / 2;
    const bottom = [[-lower, 0, lower], [lower, 0, lower], [lower, 0, -lower], [-lower, 0, -lower]];
    const top = [[-upper, height, upper], [upper, height, upper], [upper, height, -upper], [-upper, height, -upper]];
    if (rotatedRoof) {
      const radius = upper * Math.SQRT2;
      top.splice(0, 4, [-radius, height, 0], [0, height, radius], [radius, height, 0], [0, height, -radius]);
    }
    const positions: number[] = [];
    const mullions: number[] = [];

    function addGlazing(a: number[], b: number[], tip: number[]) {
      const from = new THREE.Vector3().fromArray(a);
      const to = new THREE.Vector3().fromArray(b);
      const apex = new THREE.Vector3().fromArray(tip);
      const offset = to.clone().sub(from).cross(apex.clone().sub(from)).normalize().multiplyScalar(0.03);
      const lowerLeft = new THREE.Vector3();
      const lowerRight = new THREE.Vector3();
      const upperLeft = new THREE.Vector3();
      const upperRight = new THREE.Vector3();
      for (let floor = 1.75; floor < height - 1; floor += 1.75) {
        const lowerMix = (floor - from.y) / (apex.y - from.y);
        const upperMix = (floor + 0.12 - from.y) / (apex.y - from.y);
        lowerLeft.lerpVectors(from, apex, lowerMix).add(offset);
        lowerRight.lerpVectors(to, apex, lowerMix).add(offset);
        upperLeft.lerpVectors(from, apex, upperMix).add(offset);
        upperRight.lerpVectors(to, apex, upperMix).add(offset);
        if (from.y < apex.y) {
          mullions.push(...lowerLeft, ...lowerRight, ...upperRight, ...lowerLeft, ...upperRight, ...upperLeft);
        } else {
          mullions.push(...upperLeft, ...upperRight, ...lowerRight, ...upperLeft, ...lowerRight, ...lowerLeft);
        }
      }
    }

    for (let i = 0; i < 4; i += 1) {
      const next = (i + 1) % 4;
      positions.push(...bottom[i], ...bottom[next], ...top[next], ...bottom[i], ...top[next], ...top[i]);
      if (rotatedRoof) {
        addGlazing(bottom[i], bottom[next], top[next]);
        addGlazing(top[next], top[i], bottom[i]);
      }
    }
    positions.push(...top[0], ...top[1], ...top[2], ...top[0], ...top[2], ...top[3]);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    shapedMesh(geometry, color, x, base, z);
    if (mullions.length) {
      const bands = new THREE.BufferGeometry();
      bands.setAttribute("position", new THREE.Float32BufferAttribute(mullions, 3));
      shapedMesh(bands, 0x708f9e, x, base, z);
    }
  }

  function mast(x: number, z: number, base: number, height: number, width: number) {
    shapedMesh(new THREE.CylinderGeometry(width * 0.16, width / 2, height, 8).toNonIndexed(), steel, x, base + height / 2, z);
  }

  // Midtown and Lower Manhattan share the far bank of the Hudson.
  const rearTowers = [0x223b44, 0x273a43, 0x333f42, 0x294854, 0x333538];
  for (let i = 0; i < 22; i += 1) {
    const height = 9 + (i * 13 % 22);
    tower(-411 + i * 8.9, -252 - (i * 11 % 25), 6 + (i * 5 % 7), height, 12,
      rearTowers[i % rearTowers.length], i % 3 === 0 ? "glass" : "stone");
  }
  for (let i = 0; i < 50; i += 1) {
    const x = -227 + i * 8.3;
    const z = -278 - (i * 13 % 31);
    const height = 20 + (i * 19 % 32);
    block(x, 0, z, 6 + (i * 5 % 10), height, 13, rearTowers[i % rearTowers.length]);
    if (i % 4 === 0) block(x, height, z, 5.1, 2.7, 5, concrete);
  }

  const blocksByDistrict = [
    [-178, -251, 19, 23, 17], [-154, -260, 19, 33, 19], [-132, -247, 16, 24, 13],
    [-111, -276, 16, 45, 16], [-96, -249, 16, 27, 16], [-81, -267, 18, 38, 17],
    [-62, -249, 15, 27, 16], [-43, -252, 17, 29, 15], [-31, -278, 21, 48, 19],
    [3, -247, 11, 23, 16], [12, -278, 16, 42, 19], [28, -244, 15, 30, 14],
    [69, -253, 15, 25, 16], [84, -274, 17, 36, 15], [102, -243, 17, 18, 17],
    [121, -244, 12, 18, 13], [143, -258, 15, 26, 16], [154, -240, 15, 17, 15],
    [176, -241, 16, 26, 14], [196, -261, 17, 37, 16], [220, -253, 18, 30, 18],
    [244, -268, 15, 39, 17], [263, -245, 19, 24, 14], [287, -256, 17, 32, 16],
    [309, -247, 18, 25, 13], [330, -252, 16, 21, 16],
  ];
  const facadeColors = [brick, blueGlass, limestone, greenGlass, concrete, 0x3f3530];
  blocksByDistrict.forEach(([x, z, width, height, depth], index) => {
    const style = index % facadeColors.length;
    const color = facadeColors[style];
    tower(x, z, width, height, depth, color, style === 1 || style === 3 ? "glass" : "stone");
    block(x, height, z - 1, width * 0.64, 1.8 + (index % 5), depth * 0.67, color);
    if (index % 3 !== 1) {
      block(x - 1, height + 1.8 + (index % 5), z, 2.8, 1.55, 2.4, 0x6a6257);
      block(x - 1, height + 3.35 + (index % 5), z, 2.96, 0.28, 2.56, 0x8e8170);
    }
  });

  // A continuous, low warehouse district gives the skyline a believable base along the Hudson.
  for (let i = 0; i < 58; i += 1) {
    const x = -208 + i * 9.35;
    const height = 3.8 + (i * 11 % 10) * 0.83;
    tower(x, -232 - (i * 7 % 6), 6.4 + (i * 7 % 4), height, 9, i % 3 === 0 ? concrete : brick, "stone");
    if (i % 4 === 0) block(x - 1, height, -232 - (i * 7 % 6), 3.4, 1.6, 2.8, concrete);
  }

  // 432 Park Avenue and Hudson Yards frame the start of the Midtown profile.
  for (let base = 0; base <= 60; base += 12) {
    tower(-69, -282, 8.7, 10.9, 8.7, limestone, "grid", base);
    block(-69, base + 10.9, -282, 8.72, 1.1, 8.72, 0x71838b);
  }
  tower(-50, -259, 12.5, 53, 12.5, blueGlass, "glass");
  facetedTower(-50, -259, 53, 8.1, 12.5, 5.4, blueGlass);
  block(-47.7, 50.4, -251.5, 9, 0.48, 5.6, steel);

  // Empire State Building: pylon-like piers, limestone setbacks, and the lantern above the deck.
  tower(-11, -259, 24, 15, 20, limestone, "stone");
  tower(-11, -259, 19, 10, 15, limestone, "stone", 15);
  tower(-11, -259, 14.8, 33, 13.5, limestone, "stone", 25);
  for (const offset of [-6.1, -3.05, 0, 3.05, 6.1]) {
    block(-11 + offset, 25, -252.1, 0.43, 32.8, 0.48, 0xc8bfaa);
    block(-18.45, 25, -259 + offset * 0.9, 0.48, 32.8, 0.43, 0xbcb29d);
  }
  block(-11, 58, -259, 11.2, 1.9, 10.4, limestone);
  block(-11, 59.9, -259, 12.7, 0.55, 11.7, steel);
  tower(-11, -259, 6.9, 6.1, 6.9, steel, "glass", 60.45);
  facetedTower(-11, -259, 66.55, 4.4, 6.9, 2.5, steel);
  mast(-11, -259, 70.95, 7.5, 1.5);

  // One Vanderbilt and the Chrysler Building share the Grand Central cluster.
  tower(36, -278, 13.2, 52, 12, blueGlass, "glass");
  facetedTower(36, -278, 52, 7, 12, 9, blueGlass);
  facetedTower(35.2, -278, 59, 5, 8, 6.4, steel);
  facetedTower(34.8, -278, 64, 4, 5.4, 3.3, blueGlass);
  mast(34.8, -278, 68, 7.1, 1.12);

  tower(55, -251, 17, 27, 15, limestone, "stone");
  tower(55, -251, 12.5, 18, 11.7, limestone, "stone", 27);
  block(55, 44.05, -251, 13.2, 0.95, 12.4, steel);
  // Seven intersecting stainless-steel arches, with triangular openings on the broadest tiers.
  for (let tier = 0; tier < 7; tier += 1) {
    const span = 12.4 - tier * 1.65;
    const y = 45 + tier * 1.85;
    const arch = new THREE.Shape();
    arch.moveTo(-span / 2, 0);
    arch.quadraticCurveTo(-span * 0.43, 1.8, 0, 4.5);
    arch.quadraticCurveTo(span * 0.43, 1.8, span / 2, 0);
    arch.closePath();
    for (const rotation of [0, -Math.PI / 2]) {
      const archGeometry = new THREE.ExtrudeGeometry(arch, {
        depth: span * 0.54, bevelEnabled: false, curveSegments: 8,
      });
      archGeometry.translate(0, 0, -span * 0.27);
      const mesh = shapedMesh(archGeometry, tier % 2 === 0 ? steel : 0x99aab1, 55, y, -251);
      mesh.rotation.y = rotation;

      if (span > 5) {
        const positions: number[] = [];
        for (const offset of [-0.23, 0, 0.23]) {
          const center = offset * span;
          positions.push(center - 0.52, 0.43, 0, center + 0.52, 0.43, 0, center, 1.64, 0);
        }
        const openings = new THREE.BufferGeometry();
        openings.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
        const reach = span * 0.27 + 0.02;
        const trim = shapedMesh(openings, 0x4a5f70, 55 + Math.sin(rotation) * reach, y, -251 + Math.cos(rotation) * reach);
        trim.rotation.y = rotation;
      }
    }
  }
  mast(55, -251, 58.4, 8.1, 1.12);

  // Keep One World Trade Center just off the driving line from the start to the end of the back straight.
  const wtc = { x: 172, z: -306 };
  tower(wtc.x, wtc.z, 16.5, 8.5, 16.5, 0x72818b, "glass");
  facetedTower(wtc.x, wtc.z, 8.5, 53, 16.5, 10.6, blueGlass, true);
  shapedMesh(new THREE.BoxGeometry(10.67, 0.65, 10.67), steel, wtc.x, 61.8, wtc.z).rotation.y = Math.PI / 4;
  mast(wtc.x, wtc.z, 62.15, 17.5, 1.65);
  tower(197, -296, 15, 41, 13, blueGlass, "glass");
  tower(148, -282, 13, 44, 14, greenGlass, "glass");
  tower(214, -274, 10.6, 32, 9.7, limestone, "stone");
  tower(214, -274, 6.9, 8, 6.9, limestone, "stone", 32);
  facetedTower(214, -274, 40, 5.5, 6.9, 1, 0x657e77);

  // The circuit and Manhattan have opposing banks, with one continuous river between them.
  const river = new THREE.Shape();
  const banks = [[-530, circuitQuay + 5], [-110, circuitQuay + 5], [-55, circuitQuay],
    [186, circuitQuay], [240, circuitQuay + 5], [530, circuitQuay + 5],
    [530, manhattanQuay], [-530, manhattanQuay]];
  banks.forEach(([x, z], i) => {
    if (i === 0) river.moveTo(x, -z);
    else river.lineTo(x, -z);
  });
  river.closePath();
  const riverGeometry = new THREE.ShapeGeometry(river);
  riverGeometry.rotateX(-Math.PI / 2);
  shapedMesh(riverGeometry, 0x102732, 0, 0.023, 0);

  block(65.5, 0.02, circuitQuay, 241, 0.52, 1.6, 0x455256);
  block(0, 0.02, manhattanQuay, 990, 1.05, 2.6, 0x444f52);
  block(0, 1.07, manhattanQuay, 990, 0.19, 2.75, 0x687372);

  function pier(x: number, width: number, length: number, lampColor: number) {
    const end = circuitQuay - length;
    const center = circuitQuay - length / 2;
    const deck = 1.16;
    block(x, 0.85, center, width, 0.31, length, 0x506166);
    for (const side of [-1, 1]) {
      const edge = x + side * (width / 2 - 0.35);
      block(edge, deck + 0.54, center, 0.19, 0.18, length, steel);
      for (let z = circuitQuay - 1.25; z > end; z -= 6) {
        block(edge, 0, z, 0.43, deck + 0.78, 0.43, 0x4d5a57);
      }
      for (const z of [circuitQuay - 4, center, end + 1.25]) {
        block(edge, deck, z, 0.3, 2.3, 0.3, 0x4d5a57);
        block(edge, deck + 2.3, z, 1.3, 0.63, 0.95, lampColor);
      }
    }
    block(x, deck + 0.54, end + 0.35, width, 0.18, 0.19, steel);

    const waterTint = new THREE.Color(0x102732);
    const lightTint = new THREE.Color(lampColor);
    const tint = new THREE.Color();
    for (const side of [-1, 1]) {
      for (let i = 0; i < 25; i += 1) {
        const falloff = 1 - i / 25;
        const strength = falloff * (i % 5 === 0 ? 0.74 : 0.36);
        const rippleX = x + side * (width / 2 + 3 + (i * 5 % 9) * 0.64);
        const rippleZ = circuitQuay - 2.5 - i * 2.0;
        tint.copy(waterTint).lerp(lightTint, strength);
        block(rippleX, 0.032, rippleZ, 3 + (i * 7 % 8), 0.004, 1.6, tint.getHex());
      }
    }
  }

  pier(93, 12, 29, 0x53dcda);
  pier(119, 13, 24, 0xffb86b);
  for (let i = 0; i < 100; i += 1) {
    const color = i % 4 === 0 ? 0x2a5563 : 0x183942;
    const x = -345 + (i * 157 % 695);
    const z = manhattanQuay + 3 + (i * 11 % 48);
    block(x, 0.025, z, 1.6 + (i * 7 % 10), 0.005, 0.35, color);
  }

  const geometry = shadeGeometry(new THREE.BoxGeometry(), 0xffffff);
  const buildings = new THREE.InstancedMesh(geometry, material, blocks.length);
  const transform = new THREE.Matrix4();
  const tint = new THREE.Color();
  blocks.forEach(({ x, y, z, width, height, depth, color }, index) => {
    transform.makeScale(width, height, depth).setPosition(x, y, z);
    buildings.setMatrixAt(index, transform);
    buildings.setColorAt(index, tint.setHex(color));
  });
  skyline.add(buildings);

  const nightHaze = new THREE.Color(0x284552);
  const twilightHaze = new THREE.Color(0x89666a);
  const dayHaze = new THREE.Color(0xa6bdc6);
  const fog = scene.fog;
  return (elevation: number) => {
    daylight.value = THREE.MathUtils.smoothstep(elevation, -4, 8);
    night.value = 1 - THREE.MathUtils.smoothstep(elevation, -13, -5);
    fog?.color.copy(twilightHaze).lerp(dayHaze, daylight.value).lerp(nightHaze, night.value);
  };
}
