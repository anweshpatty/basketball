/
Procedural Arena Audio Engine powered by Tone.js
Generates a 122 BPM upbeat stadium groove + court bounce, swish & rim foley.
*/
export class ArenaAudioEngine {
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
