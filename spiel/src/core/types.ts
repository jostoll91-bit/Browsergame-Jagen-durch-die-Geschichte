// Gemeinsame Typen für Spiellogik, Darstellung und Oberfläche.

export type SpeciesId =
  | 'hirsch' | 'dam' | 'reh' | 'mufflon' | 'schwein' | 'biber' | 'fuchs' | 'marder' | 'waschbaer' | 'marderhund'
  | 'hase' | 'gans' | 'nilgans' | 'taube' | 'fasan' | 'wolf' | 'baer';
export type ModusId = 'kurz' | 'lang';
export interface Modus { n: string; faktor: number; jahreszeit: number; d: string }
export type GoodId = 'fleisch' | 'rauch' | 'fell' | 'leder' | 'pelz' | 'edel' | 'balg' | 'wolfsfell' | 'baerfell' | 'geweih' | 'federn';
export type Habitat = 'land' | 'biber' | 'ufer' | 'gans' | 'feld' | 'wald' | 'wolf' | 'baer';
export type TransportId = 'tragen' | 'schlitten' | 'karren' | 'pferd' | 'pferdekarren' | 'pferdewagen' | 'quad' | 'gelaende';
export type StandKind = 'leiter' | 'hochsitz';

export interface Species {
  n: string; w: number; walk: number; flee: number; scent: number; sight: number;
  herd: [number, number]; col: string; hab: Habitat;
  small?: boolean; box?: boolean; bird?: boolean; pred?: boolean; hp?: number; trophy?: string;
  ertrag: Partial<Record<GoodId, number>>;
}
export interface Good { n: string; p: number[]; ep?: number }
export interface Transport {
  n: string; cap: number; weg: number; wald: number; sonst: number; laerm: number; futter: number;
  nurBeladen?: boolean; lastBremst?: boolean; winter?: number;
}
export interface Call { id: string; n: string; d: string; sp: SpeciesId[]; seasons: number[]; ep: number }
export interface Epoch {
  testStart?: [number, number]; // Startkapital und Wissen im Testmodus
  meister?: { plan: { n: string; sp: SpeciesId[]; anzahl: number }[]; pacht: number }; // Ziel der letzten Epoche
  n: string; cur: string; weapon: string; range: number; reload: number; hit: number; kill: number; loud: number;
  traps: number; trapN: string; tr: TransportId; smoke: number; smokeH: number; tanH: number; cut: number; spoil: number;
  ammo: { n: string; start: number; pack: number; cost: number; craft?: boolean; recover?: boolean } | null;
  stand: StandKind | null; stands: number; contracts: number; giver: string;
  base: string[]; protected: SpeciesId[]; wolvesBold: boolean | 'winter'; heiler: string;
  fauna: Partial<Record<SpeciesId, number>>;
  next: { n: string; cost: number; ms: string } | null;
  intro?: { title: string; text: string; items: string[] };
}
export interface Tech {
  id: string; n: string; d: string; m: number; w: number; key?: boolean; req?: string;
  range?: number; hit?: number; kill?: number; traps?: number; cut?: number; smoke?: number; smokeMul?: number;
  scent?: number; blood?: number; bleed?: number; reloadMul?: number; spoilMul?: number; loudMul?: number;
  contractMul?: number; priceMul?: number; contracts?: number; stands?: number; night?: number;
  tr?: TransportId; stand?: StandKind; calls?: boolean; kirrung?: boolean; birdShot?: boolean;
}
export interface Milestone { id: string; n: string; ep: number }

export type AnimalState = 'graze' | 'alert' | 'flee' | 'bayed' | 'roam' | 'stalk' | 'charge' | 'threat';
export interface Animal {
  id: number; sp: SpeciesId; x: number; y: number; herd: number; st: AnimalState;
  tx: number; ty: number; wait: number; fx: number; t: number; dt: number; m: number; hp: number;
  vx?: number; vy?: number; fly?: number; wound?: number; dieAt?: number; bd?: number; arrow?: number;
  warned?: number; food?: number; eat?: number;
  lure?: { x: number; y: number; until: number };
  lured?: number;
  tut?: number; // Übungswild des geführten ersten Tages
}
export interface Carried { sp: SpeciesId; age: number; m: number; arrow?: number; trail?: number }
export interface Carcass extends Carried { id: number; x: number; y: number; trail: number }
export interface Trap { x: number; y: number; c: Carried | null }
export interface Spot { x: number; y: number }
export interface QueueItem extends Carried { p: number }
export interface Batch { n: number; p: number }
export interface Contract { id: number; giver: string; why: string; k: GoodId; n: number; due: number }
export type Goal = { t: 'carc'; id: number } | { t: 'trap'; i: number } | { t: 'stand'; i: number };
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
  arrows: number; dog: Dog | null; h: Hunter; pirsch: number; tr: TransportId | '';
  carry: Carried[]; an: Animal[]; carc: Carcass[]; blood: { x: number; y: number; age: number }[];
  traps: Trap[]; stands: Spot[]; kirrungen: Spot[]; queue: QueueItem[]; smoke: Batch[]; tan: Batch[]; craft: Batch[];
  contracts: Contract[]; contractsDone: number; callUntil: number; trophies: Record<string, number>;
  inv: Inventory; tech: Record<string, number>; ms: Record<string, number>; killed: Record<string, number>;
  herds: Record<number, { x: number; y: number }>; wind: { a: number; s: number };
  trapClock: number; earned: number; today: { k: number; s: number; v: number };
  help: number; done: number; warn: number; test: number;
  tut: number; // Schritt des geführten ersten Tages, -1 = fertig oder übersprungen
  runId: string; name: string; // Durchlauf für die Bestenliste
  plan: number[]; pacht: number; // Meisterjäger: Abschussplan (Zähler je Posten) und Revierpacht
  modus: ModusId; // Spielart: schnelles oder langes Spiel
  ratWeg: Record<string, number>; // weggelegte Ratschläge: Kennung → bis (abs. Spielminute)
  zielWeg: string; zielEp: number; // Zielkarte: zuletzt weggelegter Schritt, Epoche der Einführungskarte
  gesehen: Record<string, number>; // schon erklärte Knöpfe (hund, ansitz, locken)
  warnW?: number; dusk?: number; injury?: string;
}

export interface Shot {
  x0: number; y0: number; x1: number; y1: number; t: number; id: number;
  hit: boolean; kill: boolean; arrow: boolean; gun: boolean;
}

// Ereignisse, die die Spiellogik an die Oberfläche meldet
export type GameEvent =
  | { type: 'log'; text: string; kind?: '' | 'w' | 'g' }
  | { type: 'dayEnd'; day: number; next: number; k: number; s: number; v: number; injury: string; upkeep: number; note: string; newContract: string; fertig: string[]; ziel: string }
  | { type: 'epochStart'; ep: number }
  | { type: 'master'; day: number }
  | { type: 'center' }
  | { type: 'sfx'; id: string; sp?: SpeciesId; x?: number; y?: number };
