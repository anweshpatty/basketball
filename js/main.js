import { ArenaAudioEngine } from './audio.js';
import { createArenaScene, HOOP_POS, RIM_RADIUS, BALL_RADIUS } from './scene.js';
// Register PWA Service Worker
if ('serviceWorker' in navigator) {
window.addEventListener('load', () => {
navigator.serviceWorker.register('./sw.js').catch((err) => {
console.warn('ServiceWorker registration failed:', err);
});
});
}
// Handle PWA Install Prompt
let deferredPrompt;
const installBtn = document.getElementById('btn-install-pwa');
window.addEventListener('beforeinstallprompt', (e) => {
e.preventDefault();
deferredPrompt = e;
installBtn.classList.remove('hidden');
installBtn.classList.add('flex');
});
installBtn.addEventListener('click', async () => {
if (!deferredPrompt) return;
deferredPrompt.prompt();
const { outcome } = await deferredPrompt.userChoice;
if (outcome === 'accepted') {
installBtn.classList.add('hidden');
installBtn.classList.remove('flex');
}
deferredPrompt = null;
});
// Initialize Audio & 3D Scene
const arenaAudio = new ArenaAudioEngine();
const container = document.getElementById('canvas-container');
const { scene, camera, renderer, basketball, ballRing, netMesh, previewDots } = createArenaScene(container);
// Court Shooting Spots
const SPOTS = {
'free-throw': { pos: new THREE.Vector3(0, 1.35, -3.8), points: 2, label: 'FREE THROW LINE' },
'top-key': { pos: new THREE.Vector3(0, 1.35, -1.6), points: 3, label: 'TOP OF THE ARC' },
'corner-three': { pos: new THREE.Vector3(6.2, 1.35, -7.2), points: 3, label: 'RIGHT CORNER THREE' },
'dynamic': { pos: new THREE.Vector3(0, 1.35, -2.5), points: 3, label: 'DYNAMIC DRIFT' }
};
// Persist Best Score in LocalStorage
const savedBest = parseInt(localStorage.getItem('hoops_swipe_26_best') || '0', 10);
document.getElementById('best-score').textContent = String(savedBest).padStart(2, '0');
const state = {
score: 0,
bestScore: savedBest,
streak: 0,
timeLeft: 90,
spotKey: 'free-throw',
anchorPos: SPOTS['free-throw'].pos.clone(),
ballPos: SPOTS['free-throw'].pos.clone(),
ballVel: new THREE.Vector3(0, 0, 0),
ballSpin: new THREE.Vector3(0, 0, 0),
phase: 'ready', // 'ready' | 'flying' | 'resetting'
shotPoints: 2,
touchedRim: false,
netRipple: 0,
resetTimer: 0
};
// 2D Swipe Ribbon Overlay
const swipeCanvas = document.getElementById('swipe-overlay');
const swipeCtx = swipeCanvas.getContext('2d');
function resizeSwipeCanvas() {
swipeCanvas.width = window.innerWidth;
swipeCanvas.height = window.innerHeight;
}
resizeSwipeCanvas();
const swipe = {
active: false,
startX: 0,
startY: 0,
currX: 0,
currY: 0,
startTime: 0,
trail: []
};
function showBanner(text, subtext = '', colorClass = 'text-orange-400') {
const slot = document.getElementById('feedback-slot');
slot.innerHTML = <div class="feedback-banner scorebug-glass px-5 py-2 rounded-2xl border border-orange-500/50 text-center shadow-2xl"> <div class="font-sport text-lg sm:text-xl font-extrabold tracking-wider ${colorClass}">${text}</div> ${subtext ?<div class="text-[11px] font-semibold text-neutral-200 uppercase tracking-widest">${subtext}</div>: ''} </div>;
}
// Compute Launch Velocity from Swipe Vector
function computeShotVelocity(dx, dy, durationMs) {
const upwardPull = Math.max(40, -dy);
const screenH = window.innerHeight;
const screenW = window.innerWidth;
const pullRatio = THREE.MathUtils.clamp(upwardPull / (screenH * 0.36), 0.45, 1.55);
const flickFactor = THREE.MathUtils.clamp(260 / Math.max(durationMs, 90), 0.92, 1.12);
const power = pullRatio * flickFactor;
const toHoop = new THREE.Vector3().subVectors(HOOP_POS, state.ballPos);
const horizDist = Math.hypot(toHoop.x, toHoop.z);
const flightTime = THREE.MathUtils.clamp(0.78 + horizDist * 0.042, 0.85, 1.25);
const gravity = 13.8;
const lateralAim = (dx / screenW) * (horizDist * 1.45);
const forwardDir = new THREE.Vector3(toHoop.x, 0, toHoop.z).normalize();
const rightDir = new THREE.Vector3(-forwardDir.z, 0, forwardDir.x);
const effectiveDist = horizDist * power;
const landingPoint = new THREE.Vector3(
state.ballPos.x + forwardDir.x * effectiveDist + rightDir.x * lateralAim,
HOOP_POS.y,
state.ballPos.z + forwardDir.z * effectiveDist + rightDir.z * lateralAim
);
const vx = (landingPoint.x - state.ballPos.x) / flightTime;
const vz = (landingPoint.z - state.ballPos.z) / flightTime;
const vy = (HOOP_POS.y - state.ballPos.y + 0.5 * gravity * flightTime * flightTime) / flightTime;
return new THREE.Vector3(vx, vy, vz);
}
function updateTrajectoryPreview(vel) {
const gravity = 13.8;
for (let i = 0; i < previewDots.length; i++) {
const t = (i + 1) * 0.045;
const dot = previewDots[i];
dot.visible = true;
dot.position.set(
state.ballPos.x + vel.x * t,
state.ballPos.y + vel.y * t - 0.5 * gravity * t * t,
state.ballPos.z + vel.z * t
);
}
}
function hideTrajectoryPreview() {
previewDots.forEach(d => d.visible = false);
}
// Pointer Events for Swipe-to-Shoot
container.addEventListener('pointerdown', (e) => {
if (document.getElementById('start-overlay').style.display !== 'none') return;
if (state.phase !== 'ready') return;
swipe.active = true;
swipe.startX = e.clientX;
swipe.startY = e.clientY;
swipe.currX = e.clientX;
swipe.currY = e.clientY;
swipe.startTime = performance.now();
swipe.trail = [{ x: e.clientX, y: e.clientY }];
document.getElementById('swipe-prompt').style.opacity = '0';
});
window.addEventListener('pointermove', (e) => {
if (!swipe.active || state.phase !== 'ready') return;
swipe.currX = e.clientX;
swipe.currY = e.clientY;
swipe.trail.push({ x: e.clientX, y: e.clientY });
if (swipe.trail.length > 16) swipe.trail.shift();
const dx = swipe.currX - swipe.startX;
const dy = swipe.currY - swipe.startY;
if (dy < -25) {
const previewVel = computeShotVelocity(dx, dy, 220);
updateTrajectoryPreview(previewVel);
} else {
hideTrajectoryPreview();
}
});
window.addEventListener('pointerup', (e) => {
if (!swipe.active) return;
swipe.active = false;
swipe.trail = [];
hideTrajectoryPreview();
if (state.phase !== 'ready') return;
const dx = e.clientX - swipe.startX;
const dy = e.clientY - swipe.startY;
const duration = performance.now() - swipe.startTime;
if (dy < -35) {
const launchVel = computeShotVelocity(dx, dy, duration);
state.ballVel.copy(launchVel);
state.ballSpin.set(-11, 0, -dx * 0.015);
state.phase = 'flying';
state.touchedRim = false;
state.resetTimer = 2.8;
arenaAudio.playWhoosh();
}
});
// Spot Selector Buttons
document.querySelectorAll('.spot-btn').forEach(btn => {
btn.addEventListener('click', () => {
document.querySelectorAll('.spot-btn').forEach(b => b.classList.remove('active'));
btn.classList.add('active');
const spotKey = btn.dataset.spot;
state.spotKey = spotKey;
const spot = SPOTS[spotKey];
state.anchorPos.copy(spot.pos);
state.shotPoints = spot.points;
resetBallToSpot();
showBanner(spot.label, ${spot.points} POINT ZONE, 'text-amber-400');
});
});
function resetBallToSpot() {
state.phase = 'ready';
if (state.spotKey === 'dynamic') {
const randX = (Math.random() - 0.5) * 9.5;
const randZ = -2.2 - Math.random() * 4.2;
state.anchorPos.set(randX, 1.35, randZ);
const dist = Math.hypot(randX, randZ - HOOP_POS.z);
state.shotPoints = dist > 6.8 ? 3 : 2;
}
state.ballPos.copy(state.anchorPos);
state.ballVel.set(0, 0, 0);
state.ballSpin.set(0, 0, 0);
}
// Reset Round Button
document.getElementById('btn-reset-round').addEventListener('click', () => {
state.score = 0;
state.streak = 0;
state.timeLeft = 90;
document.getElementById('home-score').textContent = '00';
document.getElementById('streak-count').textContent = '0x';
resetBallToSpot();
showBanner('SHOOTOUT RESET', 'FRESH 90 SECONDS', 'text-orange-400');
});
// Audio & Start Overlay Controls
document.getElementById('btn-audio').addEventListener('click', () => arenaAudio.toggle());
document.getElementById('btn-start-match').addEventListener('click', async () => {
document.getElementById('start-overlay').style.display = 'none';
await arenaAudio.start();
showBanner('SWIPE TO SHOOT!', 'BUILD YOUR STREAK', 'text-orange-400');
});
// Main Simulation & Render Loop
const clock = new THREE.Clock();
const camPosTarget = new THREE.Vector3();
const camLookTarget = new THREE.Vector3();
function drawSwipeRibbon() {
swipeCtx.clearRect(0, 0, swipeCanvas.width, swipeCanvas.height);
if (!swipe.active || swipe.trail.length < 2) return;
for (let i = 1; i < swipe.trail.length; i++) {
const p0 = swipe.trail[i - 1];
const p1 = swipe.trail[i];
const ratio = i / swipe.trail.length;
swipeCtx.beginPath();
swipeCtx.moveTo(p0.x, p0.y);
swipeCtx.lineTo(p1.x, p1.y);
swipeCtx.strokeStyle = rgba(255, ${Math.round(100 + ratio * 100)}, 0, ${ratio * 0.85});
swipeCtx.lineWidth = ratio * 12;
swipeCtx.lineCap = 'round';
swipeCtx.stroke();
}
}
function animate() {
requestAnimationFrame(animate);
const dt = Math.min(clock.getDelta(), 0.05);
const elapsed = clock.getElapsedTime();
drawSwipeRibbon();
// Arcade Countdown Timer
if (document.getElementById('start-overlay').style.display === 'none') {
state.timeLeft -= dt;
if (state.timeLeft <= 0) {
state.timeLeft = 90;
showBanner('TIME UP! NEW ROUND', FINAL SCORE: ${state.score}, 'text-amber-400');
state.score = 0;
state.streak = 0;
document.getElementById('home-score').textContent = '00';
document.getElementById('streak-count').textContent = '0x';
}
const mins = Math.floor(state.timeLeft / 60);
const secs = Math.floor(state.timeLeft % 60);
document.getElementById('game-clock').textContent =
${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')};
}
if (state.phase === 'ready') {
const hoverOffset = Math.sin(elapsed * 4.5) * 0.06;
basketball.position.set(
state.ballPos.x,
state.ballPos.y + hoverOffset,
state.ballPos.z
);
basketball.rotation.y += dt * 0.8;
ballRing.position.set(state.ballPos.x, 0.02, state.ballPos.z);
const pulse = 1 + Math.sin(elapsed * 5) * 0.08;
ballRing.scale.set(pulse, pulse, 1);
} else if (state.phase === 'flying') {
const prevPos = state.ballPos.clone();
const gravity = 13.8;
state.ballPos.addScaledVector(state.ballVel, dt);
state.ballVel.y -= gravity * dt;
basketball.position.copy(state.ballPos);
basketball.rotation.x += state.ballSpin.x * dt;
basketball.rotation.z += state.ballSpin.z * dt;
ballRing.position.set(state.ballPos.x, 0.02, state.ballPos.z);
// 1. Backboard Collision Check
if (
state.ballPos.z - BALL_RADIUS <= -10.07 &&
prevPos.z - BALL_RADIUS > -10.07 &&
Math.abs(state.ballPos.x) < 1.08 &&
state.ballPos.y > 2.75 &&
state.ballPos.y < 4.12
) {
state.ballPos.z = -10.07 + BALL_RADIUS;
state.ballVel.z = Math.abs(state.ballVel.z) * 0.58;
state.ballVel.x *= 0.85;
state.touchedRim = true;
arenaAudio.playRimClank();
}
// 2. Rim Torus Collision Check
const dxRim = state.ballPos.x - HOOP_POS.x;
const dzRim = state.ballPos.z - HOOP_POS.z;
const horizRimDist = Math.hypot(dxRim, dzRim);
const dyRim = state.ballPos.y - HOOP_POS.y;
if (Math.abs(dyRim) < BALL_RADIUS + 0.04 && Math.abs(horizRimDist - RIM_RADIUS) < BALL_RADIUS * 0.72) {
const radialOut = new THREE.Vector3(dxRim, dyRim, dzRim).normalize();
state.ballVel.reflect(radialOut).multiplyScalar(0.55);
state.ballPos.addScaledVector(radialOut, 0.06);
state.touchedRim = true;
arenaAudio.playRimClank();
}
// 3. Score Detection
if (prevPos.y >= HOOP_POS.y && state.ballPos.y < HOOP_POS.y && horizRimDist < RIM_RADIUS - 0.06) {
state.streak += 1;
const isSwish = !state.touchedRim;
const streakBonus = state.streak >= 3 ? 1 : 0;
const earned = state.shotPoints + streakBonus;
state.score += earned;
if (state.score > state.bestScore) {
state.bestScore = state.score;
localStorage.setItem('hoops_swipe_26_best', String(state.bestScore));
document.getElementById('best-score').textContent = String(state.bestScore).padStart(2, '0');
}
document.getElementById('home-score').textContent = String(state.score).padStart(2, '0');
document.getElementById('streak-count').textContent = ${state.streak}x;
state.netRipple = 1.0;
arenaAudio.playSwish();
showBanner(
isSwish ? PURE SWISH! +${earned} : BUCKET! +${earned},
state.streak >= 3 ? ON FIRE • ${state.streak}X STREAK : ${state.streak} IN A ROW,
isSwish ? 'text-emerald-400' : 'text-amber-400'
);
state.ballVel.x *= 0.18;
state.ballVel.z *= 0.18;
state.phase = 'resetting';
state.resetTimer = 0.85;
}
// 4. Floor Bounce Check
if (state.ballPos.y <= BALL_RADIUS) {
state.ballPos.y = BALL_RADIUS;
if (Math.abs(state.ballVel.y) > 1.2) {
state.ballVel.y = Math.abs(state.ballVel.y) * 0.55;
state.ballVel.x *= 0.75;
state.ballVel.z *= 0.75;
arenaAudio.playBounce();
}
if (state.phase === 'flying') {
if (state.streak > 0) {
showBanner('STREAK ENDED', 'SWIPE AGAIN TO RELOAD', 'text-orange-400');
}
state.streak = 0;
document.getElementById('streak-count').textContent = '0x';
state.phase = 'resetting';
state.resetTimer = 0.65;
}
}
state.resetTimer -= dt;
if (state.resetTimer <= 0) {
resetBallToSpot();
}
} else if (state.phase === 'resetting') {
state.ballPos.addScaledVector(state.ballVel, dt);
state.ballVel.y -= 13.8 * dt;
if (state.ballPos.y <= BALL_RADIUS) {
state.ballPos.y = BALL_RADIUS;
state.ballVel.y = Math.abs(state.ballVel.y) * 0.45;
}
basketball.position.copy(state.ballPos);
ballRing.position.set(state.ballPos.x, 0.02, state.ballPos.z);
state.resetTimer -= dt;
if (state.resetTimer <= 0) {
resetBallToSpot();
}
}
// Net Swish Ripple Animation
if (state.netRipple > 0 && netMesh) {
state.netRipple = Math.max(0, state.netRipple - dt * 2.4);
const flare = 1 + Math.sin(state.netRipple * Math.PI) * 0.35;
netMesh.scale.set(flare, 1 - state.netRipple * 0.16, flare);
}
// Dynamic Camera Positioned Behind Ball Looking at Hoop
const toHoopDir = new THREE.Vector3(
HOOP_POS.x - state.anchorPos.x,
0,
HOOP_POS.z - state.anchorPos.z
).normalize();
camPosTarget.set(
state.anchorPos.x - toHoopDir.x * 4.6,
2.85,
state.anchorPos.z - toHoopDir.z * 4.6
);
camLookTarget.set(
THREE.MathUtils.lerp(state.anchorPos.x, HOOP_POS.x, 0.72),
2.25,
THREE.MathUtils.lerp(state.anchorPos.z, HOOP_POS.z, 0.72)
);
camera.position.lerp(camPosTarget, 6 * dt);
camera.lookAt(camLookTarget);
renderer.render(scene, camera);
}
window.addEventListener('resize', () => {
camera.aspect = window.innerWidth / window.innerHeight;
camera.updateProjectionMatrix();
renderer.setSize(window.innerWidth, window.innerHeight);
resizeSwipeCanvas();
});
animate();
