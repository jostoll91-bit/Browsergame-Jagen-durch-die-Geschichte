// Spieldaten aus den JSON-Dateien, typisiert. Balancing passiert in src/data/*.json.
import tiere from '../data/tiere.json';
import waren from '../data/waren.json';
import epochen from '../data/epochen.json';
import technologien from '../data/technologien.json';
import meilensteine from '../data/meilensteine.json';
import type { Epoch, Good, GoodId, Milestone, Species, SpeciesId, Tech } from './types';

export const SP = tiere as unknown as Record<SpeciesId, Species>;
export const GOODS = waren as unknown as Record<GoodId, Good>;
export const EP = epochen as unknown as Record<number, Epoch>;
export const TECH = technologien as unknown as Record<number, Tech[]>;
export const MS = meilensteine as Milestone[];
export const GOOD_IDS = Object.keys(GOODS) as GoodId[];

export const SEASONS = ['Frühling', 'Sommer', 'Herbst', 'Winter'];
export const SEASON_LEN = 7;          // Spieltage pro Jahreszeit
export const MINUTES_PER_SEC = 5;     // Spielminuten pro Echtzeit-Sekunde bei Tempo 1
export const SAVE_V = 3;              // Version des Spielstands
