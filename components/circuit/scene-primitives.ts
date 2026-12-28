import * as THREE from "three";

export function paint(color: number, roughness = 0.88) {
  return new THREE.MeshStandardMaterial({ color, roughness });
}

export function box(parent: THREE.Object3D, material: THREE.Material, size: number[], position: number[]) {
  const [width, height, depth] = size;
  const [x, y, z] = position;
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

export function canvasPanel(width: number, height: number, draw: (context: CanvasRenderingContext2D, width: number, height: number) => void, anisotropy = 1) {
  const canvas = document.createElement("canvas");
  canvas.height = 320;
  canvas.width = Math.min(4096, Math.round(canvas.height * width / height));
  const context = canvas.getContext("2d");
  const material = new THREE.MeshBasicMaterial({ color: 0x18252e, toneMapped: false });

  if (context) {
    draw(context, canvas.width, canvas.height);
    material.color.set(0xffffff);
    material.map = new THREE.CanvasTexture(canvas);
    material.map.colorSpace = THREE.SRGBColorSpace;
    material.map.anisotropy = anisotropy;
  }

  return new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
}

export function signPanel(lines: readonly string[], width: number, height: number, { trimColor = "#f4b962", fontSize = 108, anisotropy = 1 } = {}) {
  return canvasPanel(width, height, (context, panelWidth, panelHeight) => {
    context.fillStyle = "#18252e";
    context.fillRect(0, 0, panelWidth, panelHeight);
    context.fillStyle = trimColor;
    context.fillRect(0, 0, panelWidth, 12);
    context.fillStyle = "#f6f3ea";
    context.font = `700 ${fontSize}px sans-serif`;
    context.textAlign = "center";
    context.textBaseline = "middle";
    lines.forEach((line, row) => {
      const y = 164 + (row - (lines.length - 1) / 2) * 112;
      context.fillText(line, panelWidth / 2, y, panelWidth - 40);
    });
  }, anisotropy);
}
