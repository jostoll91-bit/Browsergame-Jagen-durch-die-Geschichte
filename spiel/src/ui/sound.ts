// Ton: alle Geräusche werden im Browser mit der Web-Audio-Schnittstelle erzeugt.
// Keine Audiodateien, keine fremden Quellen – damit gibt es auch keine Lizenzfragen.
// Die Spiellogik meldet Geräusche nur über das Ereignis { type: 'sfx' }; hier wird daraus Klang.
import { G, season, sunset, dayStart } from '../core/game';
import type { SpeciesId } from '../core/types';

const KEY = 'jagen_ton';
export const sound = { on: true, vol: 0.7, wind: true };
try { const v = JSON.parse(localStorage.getItem(KEY) || 'null'); if (v) { sound.on = !!v.on; sound.vol = +v.vol || 0.7; sound.wind = v.wind !== false; } } catch { /* egal */ }
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(sound)); } catch { /* egal */ } };

let ac: AudioContext | null = null, master: GainNode, fx: GainNode, amb: GainNode, noiseBuf: AudioBuffer;
let windGain: GainNode, windFilter: BiquadFilterNode, humGain: GainNode;

/** Browser erlauben Ton erst nach einer Eingabe – beim ersten Tippen/Klicken einschalten. */
export function unlockAudio() {
  if (ac) { if (ac.state === 'suspended') ac.resume().catch(() => {}); return; }
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return;
  try { ac = new Ctx(); } catch { return; }
  master = ac.createGain(); master.connect(ac.destination);
  fx = ac.createGain(); fx.connect(master);
  amb = ac.createGain(); amb.gain.value = 0.55; amb.connect(master);
  applyVolume();
  noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  // Dauerhafter Wind: tief gefiltertes Rauschen (dumpfes Säuseln statt hellem „Fernsehrauschen“, Issue #2),
  // Stärke folgt dem Spielwind, langsame Böen
  const wn = ac.createBufferSource(); wn.buffer = noiseBuf; wn.loop = true;
  windFilter = ac.createBiquadFilter(); windFilter.type = 'lowpass'; windFilter.frequency.value = 220; windFilter.Q.value = 0.3;
  windGain = ac.createGain(); windGain.gain.value = 0;
  wn.connect(windFilter).connect(windGain).connect(amb); wn.start();
  // Ferner Verkehr in der Gegenwart: tiefes Brummen
  const hn = ac.createBufferSource(); hn.buffer = noiseBuf; hn.loop = true;
  const hf = ac.createBiquadFilter(); hf.type = 'lowpass'; hf.frequency.value = 160;
  humGain = ac.createGain(); humGain.gain.value = 0;
  hn.connect(hf).connect(humGain).connect(amb); hn.start();
}

function applyVolume() { if (ac) master.gain.setTargetAtTime(sound.on ? sound.vol : 0, ac.currentTime, 0.05); }
export function setWind(on: boolean) { sound.wind = on; persist(); }
export function setSound(on: boolean, vol = sound.vol) { sound.on = on; sound.vol = Math.max(0, Math.min(1, vol)); persist(); applyVolume(); }

// ---- Bausteine ----
type Out = AudioNode;
function out(x?: number, y?: number): Out | null {
  if (!ac || !sound.on) return null;
  if (x === undefined || y === undefined) return fx;
  const h = G.s.h, dx = x - h.x, dy = y - h.y, d = Math.hypot(dx, dy);
  const g = ac.createGain(); g.gain.value = Math.max(0.08, 1 - d / 22);
  if (ac.createStereoPanner) {
    const p = ac.createStereoPanner(); p.pan.value = Math.max(-0.9, Math.min(0.9, (dx - dy) / 14));
    g.connect(p).connect(fx);
  } else g.connect(fx);
  return g;
}

function tone(o: Out, f0: number, f1: number, dur: number, vol: number, type: OscillatorType = 'sine', at = 0, attack = 0.01) {
  const t = ac!.currentTime + at, osc = ac!.createOscillator(), g = ac!.createGain();
  osc.type = type; osc.frequency.setValueAtTime(f0, t); osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(o); osc.start(t); osc.stop(t + dur + 0.05);
}

function noise(o: Out, dur: number, vol: number, f: number, q = 1, type: BiquadFilterType = 'bandpass', at = 0, attack = 0.003, f1 = f) {
  const t = ac!.currentTime + at, src = ac!.createBufferSource(), fl = ac!.createBiquadFilter(), g = ac!.createGain();
  src.buffer = noiseBuf; fl.type = type; fl.frequency.setValueAtTime(f, t); fl.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur); fl.Q.value = q;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(fl).connect(g).connect(o); src.start(t, Math.random()); src.stop(t + dur + 0.05);
}

// ---- Geräusche ----
function shot(o: Out) {
  switch (G.s.ep) {
    case 1: noise(o, 0.35, 0.5, 900, 0.8, 'bandpass', 0, 0.08, 300); break;                // Speer: Wusch
    case 2: tone(o, 190, 120, 0.25, 0.35, 'triangle'); noise(o, 0.2, 0.25, 2500, 1, 'bandpass', 0.02, 0.05, 900); break; // Bogensehne
    case 3: noise(o, 1.4, 1, 900, 0.5, 'lowpass', 0, 0.002, 120); tone(o, 90, 40, 0.6, 0.6, 'sine'); break; // Vorderlader: dumpfer Knall
    case 4: noise(o, 0.9, 1, 3000, 0.5, 'lowpass', 0, 0.001, 200); tone(o, 120, 45, 0.3, 0.5); break;      // Büchse
    default: noise(o, 0.5, 0.7, 2500, 0.6, 'lowpass', 0, 0.001, 300); tone(o, 100, 50, 0.2, 0.3);           // mit Schalldämpfer
  }
}

const GROUP: Partial<Record<SpeciesId, string>> = {
  hirsch: 'hirsch', dam: 'reh', reh: 'reh', mufflon: 'reh', schwein: 'schwein', gans: 'gans', nilgans: 'gans',
  taube: 'flug', fasan: 'flug', fuchs: 'fuchs', wolf: 'fuchs',
};
function alarm(o: Out, sp?: SpeciesId) {
  switch (sp ? GROUP[sp] : '') {
    case 'reh': tone(o, 700, 380, 0.22, 0.25, 'sawtooth'); tone(o, 700, 380, 0.22, 0.2, 'sawtooth', 0.45); break; // Schrecken
    case 'hirsch': tone(o, 420, 220, 0.3, 0.3, 'sawtooth'); break;
    case 'schwein': for (let i = 0; i < 3; i++) { tone(o, 140, 90, 0.12, 0.3, 'sawtooth', i * 0.16); noise(o, 0.12, 0.15, 400, 2, 'bandpass', i * 0.16); } break;
    case 'gans': for (let i = 0; i < 3; i++) tone(o, 520, 430, 0.14, 0.22, 'square', i * 0.22); noise(o, 0.8, 0.2, 700, 0.8, 'bandpass', 0.1); break;
    case 'flug': noise(o, 0.6, 0.35, 1200, 0.7, 'bandpass', 0, 0.02, 600); break; // Flügelschlag
    case 'fuchs': tone(o, 900, 600, 0.15, 0.2, 'sawtooth'); break;
    default: noise(o, 0.35, 0.2, 2000, 1, 'bandpass', 0, 0.02, 800); // Rascheln
  }
}

const calls: Record<string, (o: Out) => void> = {
  fiepen: o => { for (let i = 0; i < 3; i++) tone(o, 1500, 1200, 0.18, 0.15, 'sine', i * 0.35); },
  roehren: o => { tone(o, 160, 95, 1.6, 0.35, 'sawtooth', 0, 0.3); noise(o, 1.6, 0.12, 300, 1, 'bandpass', 0, 0.3); },
  mauspfeife: o => { for (let i = 0; i < 4; i++) tone(o, 3800, 3300, 0.06, 0.12, 'sine', i * 0.12); },
  gaense: o => { for (let i = 0; i < 4; i++) tone(o, 560, 440, 0.13, 0.2, 'square', i * 0.2); },
};

/** Ereignis aus der Spiellogik abspielen. */
export function playSfx(id: string, sp?: SpeciesId, x?: number, y?: number) {
  const o = out(x, y);
  if (!o) return;
  if (id.startsWith('call:')) { (calls[id.slice(5)] || calls.fiepen)(o); return; }
  switch (id) {
    case 'shot': shot(o); break;
    case 'hit': noise(o, 0.12, 0.35, 300, 1.5, 'lowpass', 0.08); break;
    case 'alarm': alarm(o, sp); break;
    case 'pickup': noise(o, 0.3, 0.2, 500, 1, 'lowpass', 0, 0.05); break;
    case 'coin': tone(o, 1320, 1320, 0.15, 0.15, 'triangle'); tone(o, 1760, 1760, 0.3, 0.15, 'triangle', 0.08); break;
    case 'success': [523, 659, 784, 1047].forEach((f, i) => tone(o, f, f, 0.35, 0.14, 'triangle', i * 0.11)); break;
    case 'bark': for (let i = 0; i < 2; i++) { tone(o, 520, 260, 0.12, 0.35, 'sawtooth', i * 0.2); noise(o, 0.1, 0.15, 900, 2, 'bandpass', i * 0.2); } break;
    case 'howl': tone(o, 380, 520, 0.8, 0.22, 'sine', 0, 0.3); tone(o, 520, 340, 1.2, 0.22, 'sine', 0.8); break;
    case 'growl': tone(o, 85, 70, 0.9, 0.4, 'sawtooth', 0, 0.1); noise(o, 0.9, 0.25, 180, 3, 'bandpass', 0, 0.1); break;
    case 'snap': tone(o, 200, 60, 0.08, 0.4, 'square'); noise(o, 0.1, 0.3, 2500, 1); break;
    case 'click': tone(o, 900, 700, 0.04, 0.06, 'triangle'); break;
  }
}

// ---- Umgebung: Wind, Vögel tagsüber, Grillen und Eulen nachts, ferner Verkehr in der Gegenwart ----
let nextBird = 0, nextNight = 0, lastBell = -1, nextTrain = 0;
function bell(at: number) { [1, 2.76, 5.4].forEach((m, i) => tone(amb, 330 * m, 330 * m, 2.5 - i * 0.6, 0.05 / (i + 1), 'sine', at, 0.005)); }
export function ambience(now: number) {
  if (!ac || !sound.on || ac.state !== 'running') return;
  const s = G.s, t = ac.currentTime, sea = season();
  const night = s.tm < dayStart() || s.tm > sunset();
  const boe = 0.7 + 0.3 * Math.sin(now / 3700) * Math.sin(now / 1900); // Böen
  windGain.gain.setTargetAtTime((0.006 + s.wind.s * 0.03) * boe * (sound.wind ? 1 : 0), t, 1.5);
  windFilter.frequency.setTargetAtTime(160 + s.wind.s * 220 * boe, t, 1.5);
  humGain.gain.setTargetAtTime(s.ep >= 5 ? 0.05 : s.ep === 4 ? 0.015 : 0, t, 2);
  if (now > nextBird && !night) {
    nextBird = now + (sea === 3 ? 9000 : 2500) + Math.random() * 5000;
    const f = 2500 + Math.random() * 2000, n = 2 + Math.floor(Math.random() * 4);
    for (let i = 0; i < n; i++) tone(amb, f * (1 + (Math.random() - 0.5) * 0.2), f * 0.85, 0.09, 0.03, 'sine', i * 0.13);
  }
  // Kirchenglocke des Dorfes zu Mittag (ab Mittelalter), ferner Zug ab dem 19. Jahrhundert
  if (s.ep >= 2 && s.tm >= 720 && s.tm < 760 && lastBell !== s.day) { lastBell = s.day; for (let i = 0; i < 3; i++) bell(i * 1.4); }
  if (s.ep >= 4 && !night) {
    if (!nextTrain) nextTrain = now + 60000 + Math.random() * 90000;
    else if (now > nextTrain) { nextTrain = 0; tone(amb, s.ep === 4 ? 620 : 520, s.ep === 4 ? 600 : 500, 1.4, 0.03, 'triangle', 0, 0.2); noise(amb, 6, 0.04, 200, 0.7, 'lowpass', 0.3, 2); }
  }
  if (now > nextNight && night) {
    nextNight = now + 4000 + Math.random() * 6000;
    if (sea === 1 || sea === 0) for (let i = 0; i < 6; i++) tone(amb, 4200, 4100, 0.04, 0.02, 'square', i * 0.07); // Grillen
    else { tone(amb, 420, 380, 0.35, 0.05, 'sine'); tone(amb, 400, 360, 0.6, 0.05, 'sine', 0.6); }           // Waldkauz
  }
}
