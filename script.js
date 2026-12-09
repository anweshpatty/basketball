/**
 * HOOPS SWIPE 26 - SOLO HOOP & FLICK PHYSICS ENGINE
 * - Pure hoop-and-ball experience (no player avatars)
 * - Responsive touch & mouse swipe-to-shoot trajectory calculator
 * - Real-time glowing aim arc & 2D swipe ribbon feedback
 * - Tone.js motivational stadium synth groove + net swish & rim clank foley
 */

// ==========================================
// 1. PROCEDURAL AUDIO ENGINE (Tone.js)
// ==========================================
class ArenaAudioEngine {
    constructor() {
        this.isPlaying = false;
        this.initialized = false;
    }

    async init() {
        if (this.initialized) return;
        await Tone.start();

        const reverb = new Tone.Reverb({ decay: 2.2, wet: 0.25 }).toDestination();

        this.kick = new Tone.MembraneSynth({
            pitchDecay: 0.04,
            octaves: 5,
            oscillator: { type: 'sine' },
            envelope: { attack: 0.001, decay: 0.25, sustain: 0.01, release: 0.2 }
        }).toDestination();
        this.kick.volume.value = -6;

        this.snare = new Tone.NoiseSynth({
            noise: { type: 'white' },
            envelope: { attack: 0.002, decay: 0.14, sustain: 0 }
        }).connect(reverb);
        this.snare.volume.value = -12;

        this.lead = new Tone.PolySynth(Tone.Synth, {
            oscillator: { type: 'sawtooth' },
            envelope: { attack: 0.02, decay: 0.2, sustain: 0.3, release: 0.4 }
        }).connect(reverb);
        this.lead.volume.value = -15;

        this.bass = new Tone.MonoSynth({
            oscillator: { type: 'triangle' },
            envelope: { attack: 0.01, decay: 0.3, sustain: 0.4, release: 0.2 }
        }).toDestination();
        this.bass.volume.value = -10;

        this.bounceSynth = new Tone.MembraneSynth({
            pitchDecay: 0.03,
            octaves: 3,
            envelope: { attack: 0.001, decay: 0.11, sustain: 0, release: 0.05 }
        }).toDestination();
        this.bounceSynth.volume.value = -9;

        this.swishSynth = new Tone.NoiseSynth({
            noise: { type: 'pink' },
            envelope: { attack: 0.02, decay: 0.32, sustain: 0 }
        }).connect(reverb);
        this.swishSynth.volume.value = -6;

        Tone.Transport.bpm.value = 122;

        let step = 0;
        const chordProgression = [
            ['D4', 'F4', 'A4'],
            ['Bb3', 'D4', 'F4'],
            ['F4', 'A4', 'C5'],
            ['C4', 'E4', 'G4']
        ];
        const bassNotes = ['D2', 'Bb1', 'F2', 'C2'];

        this.loop = new Tone.Loop((time) => {
            const bar = Math.floor(step / 8) % 4;
            const beatInBar = step % 8;

            if (beatInBar % 2 === 0) {
                this.kick.triggerAttackRelease('C1', '8n', time);
            }
            if (beatInBar === 2 || beatInBar === 6) {
                this.snare.triggerAttackRelease('16n', time);
            }
            if (beatInBar === 0 || beatInBar === 3 || beatInBar === 6) {
                this.lead.triggerAttackRelease(chordProgression[bar], '16n', time);
            }
            if (beatInBar % 2 === 0) {
                this.bass.triggerAttackRelease(bassNotes[bar], '8n', time);
            }
            step++;
        }, '8n');

        this.initialized = true;
    }

    async toggle() {
        if (!this.initialized) await this.init();
        if (this.isPlaying) {
            Tone.Transport.pause();
            this.isPlaying = false;
        } else {
            Tone.Transport.start();
            this.loop.start(0);
            this.isPlaying = true;
        }
        this.updateUI();
    }

    async start() {
        if (!this.initialized) await this.init();
        if (!this.isPlaying) {
            Tone.Transport.start();
            this.loop.start(0);
            this.isPlaying = true;
        }
        this.updateUI();
    }

    playWhoosh() {
        if (this.initialized && this.isPlaying) {
            this.snare.triggerAttackRelease('32n');
        }
    }

    playBounce() {
        if (this.initialized && this.isPlaying) {
            this.bounceSynth.triggerAttackRelease('G2', '32n');
        }
    }

    playSwish() {
        if (this.initialized && this.isPlaying) {
            this.swishSynth.triggerAttackRelease('8n');
            this.lead.triggerAttackRelease(['D5', 'F#5', 'A5'], '8n');
        }
    }

    playRimClank() {
        if (this.initialized && this.isPlaying) {
            this.kick.triggerAttackRelease('A2', '16n');
        }
    }

    updateUI() {
        const iconOn = document.getElementById('icon-sound-on');
        const iconOff = document.getElementById('icon-sound-off');
        const label = document.getElementById('audio-label');
        if (this.isPlaying) {
            iconOn.classList.remove('hidden');
            iconOff.classList.add('hidden');
            label.textContent = 'ARENA BEATS ON';
            label.classList.add('text-orange-400');
        } else {
            iconOn.classList.add('hidden');
            iconOff.classList.remove('hidden');
            label.textContent = 'SOUND OFF';
            label.classList.remove('text-orange-400');
        }
    }
}

const arenaAudio = new ArenaAudioEngine();

// ==========================================
// 2. THREE.JS ARENA & HOOP ENVIRONMENT
// ==========================================
const container = document.getElementById('canvas-container');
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

// Warm Orange & Broadcast Arena Lighting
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

// Procedural Hardwood Floor Texture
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
        ctx.fillStyle = `rgb(${202 + shade}, ${130 + shade * 0.7}, ${66 + shade * 0.4})`;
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

// Half-Court Orientation: Hoop at North (z = -9.5), Shooter facing -Z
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

// Court Lines & Painted Orange Key
function buildCourtLines() {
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
buildCourtLines();

// ==========================================
// 3. DETAILED BASKETBALL HOOP & RIM
// ==========================================
const HOOP_POS = new THREE.Vector3(0, 3.05, -9.5);
const RIM_RADIUS = 0.48;
let netMesh;
let rimGroup;

function createBasketballHoop() {
    rimGroup = new THREE.Group();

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
    netMesh = new THREE.Mesh(netGeo, netMat);
    netMesh.position.set(HOOP_POS.x, HOOP_POS.y - 0.31, HOOP_POS.z);
    rimGroup.add(netMesh);

    scene.add(rimGroup);
}
createBasketballHoop();
