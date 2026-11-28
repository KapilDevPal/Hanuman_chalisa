import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Stroke } from '../components/mandir/SindoorStrokes';
import type { FlowerKind, ThaliKind } from './pujaItems';

export const MANDIR_STORAGE_KEY = 'mandir_state_v1';

/** Lifetime puja counts shown on the Stats tab. */
export type MandirStats = {
    aarti: number;
    flowers: number;
    shankh: number;
    bells: number;
    offerings: number;
    sindoor: number;
    /** all punya ever earned (spending does not lower it) */
    totalEarned: number;
    /** punya earned per local day, YYYY-MM-DD → n (last 60 days kept) */
    earnedByDay: Record<string, number>;
};

export const EMPTY_STATS: MandirStats = {
    aarti: 0, flowers: 0, shankh: 0, bells: 0, offerings: 0, sindoor: 0, totalEarned: 0, earnedByDay: {},
};

export type MandirSaved = {
    coins: number;
    muted: boolean;
    flowersDate: string;
    flowers: Record<string, FlowerKind[] | number>;
    sindoor?: Record<string, Stroke[]>;
    flowerKind?: FlowerKind;
    thaliKind?: ThaliKind;
    /** bought with punya, e.g. 'flower:gulab' */
    unlocked?: string[];
    stats?: MandirStats;
};

export const loadMandir = async (): Promise<MandirSaved | null> => {
    try {
        const raw = await AsyncStorage.getItem(MANDIR_STORAGE_KEY);
        return raw ? (JSON.parse(raw) as MandirSaved) : null;
    } catch {
        return null;
    }
};

/** Keep only the most recent `days` entries of a date-keyed map. */
export const trimDays = (m: Record<string, number>, days = 60) =>
    Object.fromEntries(Object.entries(m).sort(([a], [b]) => b.localeCompare(a)).slice(0, days));
