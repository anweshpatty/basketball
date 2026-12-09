/
Three.js 3D Arena, Court, Hoop, Basketball & Trajectory Dots Builder
*/
export const HOOP_POS = new THREE.Vector3(0, 3.05, -9.5);
export const RIM_RADIUS = 0.48;
export const BALL_RADIUS = 0.245;
export function createArenaScene(container) {
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x090a0d);
scene.fog = new THREE.FogExp2(0x090a0d, 0.016);
const camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.1, 150);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.18;
container.appendChild(renderer.domElement);
// Arena Lighting
const ambientLight = new THREE.AmbientLight(0xffdfb8, 0.48);
scene.add(ambientLight);
const mainSpot = new THREE.SpotLight(0xfff4e6, 1.85);
mainSpot.position.set(0, 22, 8);
mainSpot.angle = Math.PI / 3;
mainSpot.penumbra = 0.45;
mainSpot.castShadow = true;
mainSpot.shadow.mapSize.width = 2048;
mainSpot.shadow.mapSize.height = 2048;
mainSpot.shadow.bias = -0.0005;
scene.add(mainSpot);
const orangeRimLight = new THREE.PointLight(0xff5500, 1.5, 36);
orangeRimLight.position.set(-10, 8, -8);
scene.add(orangeRimLight);
const warmFillLight = new THREE.PointLight(0xff9933, 1.2, 36);
warmFillLight.position.set(10, 8, 6);
scene.add(warmFillLight);
// Hardwood Court
const courtW = 18;
const courtL = 24;
const courtMesh = new THREE.Mesh(
new THREE.BoxGeometry(courtW, 0.4, courtL),
new THREE.MeshStandardMaterial({
map: createHardwoodTexture(),
roughness: 0.22,
metalness: 0.08
})
);
courtMesh.position.set(0, -0.2, -1);
courtMesh.receiveShadow = true;
scene.add(courtMesh);
// Arena Apron
const apronMesh = new THREE.Mesh(
new THREE.BoxGeometry(28, 0.36, 32),
new THREE.MeshStandardMaterial({ color: 0x111216, roughness: 0.85 })
);
apronMesh.position.set(0, -0.22, -1);
apronMesh.receiveShadow = true;
scene.add(apronMesh);
buildCourtLines(scene, courtW, courtL);
const { netMesh } = createBasketballHoop(scene);
// Textured Basketball
const basketball = new THREE.Mesh(
new THREE.SphereGeometry(BALL_RADIUS, 32, 32),
new THREE.MeshStandardMaterial({
map: createBasketballTexture(),
roughness: 0.45,
metalness: 0.05
})
);
basketball.castShadow = true;
scene.add(basketball);
// Glowing Court Shadow Ring beneath Ball
const ballRing = new THREE.Mesh(
new THREE.RingGeometry(0.34, 0.44, 32),
new THREE.MeshBasicMaterial({ color: 0xff6b00, side: THREE.DoubleSide, transparent: true, opacity: 0.8 })
);
ballRing.rotation.x = -Math.PI / 2;
ballRing.position.y = 0.02;
scene.add(ballRing);
// 3D Dotted Trajectory Preview Dots
const previewDots = [];
const dotGeo = new THREE.SphereGeometry(0.065, 10, 10);
for (let i = 0; i < 18; i++) {
const dotMat = new THREE.MeshBasicMaterial({
color: 0xff8800,
transparent: true,
opacity: 1 - (i / 18) * 0.85
});
const dot = new THREE.Mesh(dotGeo, dotMat);
dot.visible = false;
scene.add(dot);
previewDots.push(dot);
}
return {
scene,
camera,
renderer,
basketball,
ballRing,
netMesh,
previewDots
};
}
function createHardwoodTexture() {
const canvas = document.createElement('canvas');
canvas.width = 1024;
canvas.height = 1024;
const ctx = canvas.getContext('2d');
ctx.fillStyle = '#c88344';
ctx.fillRect(0, 0, 1024, 1024);
const plankH = 32;
for (let y = 0; y < 1024; y += plankH) {
const shade = (Math.random() - 0.5) * 18;
ctx.fillStyle = rgb(${202 + shade}, ${130 + shade * 0.7}, ${66 + shade * 0.4});
ctx.fillRect(0, y, 1024, plankH - 1);
ctx.fillStyle = 'rgba(92, 48, 16, 0.35)';
ctx.fillRect(0, y + plankH - 1, 1024, 1);
const offset = (y * 3) % 256;
for (let x = offset; x < 1024; x += 256) {
ctx.fillRect(x, y, 2, plankH);
}
}
const texture = new THREE.CanvasTexture(canvas);
texture.wrapS = THREE.RepeatWrapping;
texture.wrapT = THREE.RepeatWrapping;
texture.repeat.set(4, 4);
return texture;
}
function buildCourtLines(scene, courtW, courtL) {
const lineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
const keyMat = new THREE.MeshStandardMaterial({
color: 0xe65100,
roughness: 0.3,
polygonOffset: true,
polygonOffsetFactor: -1
});
const keyMesh = new THREE.Mesh(new THREE.PlaneGeometry(4.9, 5.8), keyMat);
keyMesh.rotation.x = -Math.PI / 2;
keyMesh.position.set(0, 0.01, -8.1);
scene.add(keyMesh);
const ftRing = new THREE.RingGeometry(1.75, 1.88, 48);
const ftMesh = new THREE.Mesh(ftRing, lineMat);
ftMesh.rotation.x = -Math.PI / 2;
ftMesh.position.set(0, 0.015, -5.2);
scene.add(ftMesh);
const threeArc = new THREE.RingGeometry(6.75, 6.9, 64, 1, Math.PI * 0.04, Math.PI * 0.92);
const threeMesh = new THREE.Mesh(threeArc, lineMat);
threeMesh.rotation.x = -Math.PI / 2;
threeMesh.position.set(0, 0.015, -9.5);
scene.add(threeMesh);
const borderEdges = new THREE.LineSegments(
new THREE.EdgesGeometry(new THREE.BoxGeometry(courtW, 0.05, courtL)),
new THREE.LineBasicMaterial({ color: 0xff6b00 })
);
borderEdges.position.set(0, 0.02, -1);
scene.add(borderEdges);
const ledBoard = new THREE.Mesh(
new THREE.BoxGeometry(26, 0.85, 0.4),
new THREE.MeshBasicMaterial({ color: 0xff5500 })
);
ledBoard.position.set(0, 2.2, -15.2);
scene.add(ledBoard);
const standMat = new THREE.MeshStandardMaterial({ color: 0x16181d, roughness: 0.9 });
for (let i = 0; i < 5; i++) {
const tier = new THREE.Mesh(new THREE.BoxGeometry(30, 0.8, 2.2), standMat);
tier.position.set(0, 0.6 + i * 0.85, -16.5 - i * 1.6);
scene.add(tier);
}
}
function createBasketballHoop(scene) {
const rimGroup = new THREE.Group();
const metalMat = new THREE.MeshStandardMaterial({ color: 0x1e2026, roughness: 0.4, metalness: 0.65 });
const orangePadMat = new THREE.MeshStandardMaterial({ color: 0xff5500, roughness: 0.45 });
const stanchion = new THREE.Mesh(new THREE.BoxGeometry(1.2, 3.7, 1.4), orangePadMat);
stanchion.position.set(0, 1.85, -12.4);
stanchion.castShadow = true;
rimGroup.add(stanchion);
const arm = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 2.3), metalMat);
arm.position.set(0, 3.45, -11.2);
arm.rotation.x = -0.14;
rimGroup.add(arm);
const boardGeo = new THREE.BoxGeometry(2.15, 1.35, 0.1);
const boardMat = new THREE.MeshPhysicalMaterial({
color: 0xffffff,
transparent: true,
opacity: 0.36,
roughness: 0.08,
metalness: 0.1
});
const backboard = new THREE.Mesh(boardGeo, boardMat);
backboard.position.set(0, 3.45, -10.12);
rimGroup.add(backboard);
const frameEdges = new THREE.LineSegments(
new THREE.EdgesGeometry(boardGeo),
new THREE.LineBasicMaterial({ color: 0xff7700 })
);
frameEdges.position.copy(backboard.position);
rimGroup.add(frameEdges);
const sqEdges = new THREE.LineSegments(
new THREE.EdgesGeometry(new THREE.BoxGeometry(0.68, 0.52, 0.12)),
new THREE.LineBasicMaterial({ color: 0xffffff })
);
sqEdges.position.set(0, 3.3, -10.1);
rimGroup.add(sqEdges);
const rimGeo = new THREE.TorusGeometry(RIM_RADIUS, 0.036, 16, 40);
const rimMat = new THREE.MeshStandardMaterial({ color: 0xff4500, roughness: 0.28, metalness: 0.55 });
const rim = new THREE.Mesh(rimGeo, rimMat);
rim.rotation.x = Math.PI / 2;
rim.position.copy(HOOP_POS);
rim.castShadow = true;
rimGroup.add(rim);
const netGeo = new THREE.CylinderGeometry(0.45, 0.29, 0.62, 18, 5, true);
const netMat = new THREE.MeshBasicMaterial({
color: 0xf8fafc,
wireframe: true,
transparent: true,
opacity: 0.88
});
const netMesh = new THREE.Mesh(netGeo, netMat);
netMesh.position.set(HOOP_POS.x, HOOP_POS.y - 0.31, HOOP_POS.z);
rimGroup.add(netMesh);
scene.add(rimGroup);
return { rimGroup, netMesh };
}
function createBasketballTexture() {
const canvas = document.createElement('canvas');
canvas.width = 512;
canvas.height = 256;
const ctx = canvas.getContext('2d');
ctx.fillStyle = '#e85d04';
ctx.fillRect(0, 0, 512, 256);
ctx.fillStyle = 'rgba(120, 35, 0, 0.22)';
for (let i = 0; i < 2400; i++) {
ctx.fillRect(Math.random() * 512, Math.random() * 256, 2, 2);
}
ctx.strokeStyle = '#18181b';
ctx.lineWidth = 6;
ctx.beginPath();
ctx.moveTo(0, 128);
ctx.lineTo(512, 128);
ctx.stroke();
ctx.beginPath();
ctx.moveTo(128, 0);
ctx.lineTo(128, 256);
ctx.moveTo(384, 0);
ctx.lineTo(384, 256);
ctx.stroke();
ctx.beginPath();
ctx.arc(128, 128, 92, -Math.PI / 2, Math.PI / 2);
ctx.stroke();
ctx.beginPath();
ctx.arc(384, 128, 92, Math.PI / 2, -Math.PI / 2);
ctx.stroke();
return new THREE.CanvasTexture(canvas);
  }
