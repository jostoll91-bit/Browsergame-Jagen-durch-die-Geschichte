// Gemeinsame Typen für Spiellogik, Darstellung und Oberfläche.

export type SpeciesId = 'hirsch' | 'reh' | 'schwein' | 'biber' | 'fuchs' | 'marder' | 'gans' | 'taube' | 'wolf' | 'baer';
export type GoodId = 'fleisch' | 'rauch' | 'fell' | 'leder' | 'pelz' | 'edel' | 'wolfsfell' | 'baerfell' | 'geweih' | 'federn';
export type Habitat = 'land' | 'biber' | 'gans' | 'feld' | 'wald' | 'wolf' | 'baer';

export interface Species {
  n: string; w: number; walk: number; flee: number; scent: number; sight: number;
  herd: [number, number]; col: string; hab: Habitat;
  small?: boolean; box?: boolean; bird?: boolean; pred?: boolean; hp?: number;
  ertrag: Partial<Record<GoodId, number>>;
}
export interface Good { n: string; p: number[]; ep?: number }
export interface Epoch {
  n: string; cur: string; weapon: string; range: number; reload: number; hit: number; kill: number;
  traps: number; trapN: string; cap: number; smoke: number; smokeH: number; cut: number; arrows: boolean;
  fauna: Partial<Record<SpeciesId, number>>;
  next: { n: string; cost: number; ms: string };
}
export interface Tech {
  id: string; n: string; d: string; m: number; w: number; key?: boolean; req?: string;
  range?: number; hit?: number; kill?: number; cap?: number; traps?: number; cut?: number;
  smoke?: number; smokeMul?: number; scent?: number; blood?: number; bleed?: number; reload?: number;
}
export interface Milestone { id: string; n: string; ep: number }

export type AnimalState = 'graze' | 'alert' | 'flee' | 'bayed' | 'roam' | 'stalk' | 'charge' | 'threat';
export interface Animal {
  id: number; sp: SpeciesId; x: number; y: number; herd: number; st: AnimalState;
  tx: number; ty: number; wait: number; fx: number; t: number; dt: number; m: number; hp: number;
  vx?: number; vy?: number; fly?: number; wound?: number; dieAt?: number; bd?: number; arrow?: number;
  warned?: number; food?: number; eat?: number;
}
export interface Carried { sp: SpeciesId; age: number; m: number; arrow?: number; trail?: number }
export interface Carcass extends Carried { id: number; x: number; y: number; trail: number }
export interface Trap { x: number; y: number; c: Carried | null }
export interface QueueItem extends Carried { p: number }
export interface Batch { n: number; p: number }
export type Goal = { t: 'carc'; id: number } | { t: 'trap'; i: number };
export interface Hunter {
  x: number; y: number; path: [number, number][]; fx: number; cd: number; hunt: number;
  goal: Goal | null; moving: number; rep?: number;
}
export interface Dog {
  x: number; y: number; st: 'follow' | 'search'; fx: number; hurt: number;
  tid?: number; cid?: number; bark?: number; moving?: number; wt?: number;
}
export type Inventory = { fleisch: number[] } & Record<Exclude<GoodId, 'fleisch'>, number>;

export interface GameState {
  v: number; ep: number; day: number; tm: number; speed: number; mu: number; wi: number; nid: number;
  arrows: number; dog: Dog | null; h: Hunter; pirsch: number;
  carry: Carried[]; an: Animal[]; carc: Carcass[]; blood: { x: number; y: number; age: number }[];
  traps: Trap[]; queue: QueueItem[]; smoke: Batch[]; tan: Batch[]; craft: Batch[];
  inv: Inventory; tech: Record<string, number>; ms: Record<string, number>; killed: Record<string, number>;
  herds: Record<number, { x: number; y: number }>; wind: { a: number; s: number };
  trapClock: number; earned: number; today: { k: number; s: number; v: number };
  help: number; done: number; warn: number; test: number;
  warnW?: number; dusk?: number; injury?: string;
}

export interface Shot { x0: number; y0: number; x1: number; y1: number; t: number; id: number; hit: boolean; kill: boolean; arrow: boolean }

// Ereignisse, die die Spiellogik an die Oberfläche meldet
export type GameEvent =
  | { type: 'log'; text: string; kind?: '' | 'w' | 'g' }
  | { type: 'dayEnd'; day: number; next: number; k: number; s: number; v: number; injury: string; upkeep: number; note: string }
  | { type: 'epochStart'; ep: number }
  | { type: 'epochEnd'; day: number; best: number }
  | { type: 'center' };
