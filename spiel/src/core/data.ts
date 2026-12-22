// Spieldaten aus den JSON-Dateien, typisiert. Balancing passiert in src/data/*.json.
import tiere from '../data/tiere.json';
import waren from '../data/waren.json';
import epochen from '../data/epochen.json';
import technologien from '../data/technologien.json';
import meilensteine from '../data/meilensteine.json';
import transport from '../data/transport.json';
import lockrufe from '../data/lockrufe.json';
import modi from '../data/modi.json';
import type { Call, Epoch, Good, GoodId, Milestone, Modus, ModusId, Species, SpeciesId, Tech, Transport, TransportId } from './types';

const noHint = <T>(o: Record<string, unknown>) => Object.fromEntries(Object.entries(o).filter(([k]) => k !== '_hinweis')) as T;

export const SP = tiere as unknown as Record<SpeciesId, Species>;
export const GOODS = noHint<Record<GoodId, Good>>(waren);
export const EP = noHint<Record<number, Epoch>>(epochen);
export const TECH = noHint<Record<number, Tech[]>>(technologien);
export const MS = meilensteine as Milestone[];
export const TRANSPORT = noHint<Record<TransportId, Transport>>(transport);
export const CALLS = lockrufe.rufe as unknown as Call[];
/** Reichweite und Erfolgschancen der Lockrufe. */
export const LURE = { reichweite: lockrufe.reichweite, chance: lockrufe.chance, chanceAus: lockrufe.chanceAus };
export const MODI = noHint<Record<ModusId, Modus>>(modi);
export const GOOD_IDS = Object.keys(GOODS) as GoodId[];
export const LAST_EPOCH = 5;
export const TROPHIES: SpeciesId[] = ['hirsch', 'dam', 'reh', 'mufflon'];

export const SEASONS = ['Frühling', 'Sommer', 'Herbst', 'Winter'];
export const MINUTES_PER_SEC = 5;     // Spielminuten pro Echtzeit-Sekunde bei Tempo 1
export const SAVE_V = 8;              // Version des Spielstands
