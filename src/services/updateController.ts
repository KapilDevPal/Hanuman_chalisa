/**
 * Priority-based Google Play in-app update flow (Android).
 *
 *   priority 0–1  flexible      → "Update / Later" dialog, background download
 *   priority 2–3  prominent     → full-width in-app card, background download
 *   priority 4    immediate     → Play's full-screen update (user may cancel)
 *   priority 5    mandatory     → Play's full-screen update; app blocked until updated
 *
 * Checks run on launch and when the app returns to the foreground. A finished flexible
 * download is offered for install (also after a resume), an interrupted immediate update
 * is resumed, "Later" is remembered per version (UPDATE_POLICY.remindAfterHours), and any
 * Play/network error is treated as "no update" except for mandatory updates, which show a
 * retry button. Thresholds live in ./updatePolicy.ts.
 *
 * UI that needs React (the prominent card and the mandatory blocker) is rendered by
 * <InAppUpdateHost/>, which subscribes to this store.
 */
import { Alert, AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { inAppUpdates, UpdateInfo } from './inAppUpdates';
import { UPDATE_POLICY, UpdateMode, modeForPriority } from './updatePolicy';
import type { TranslationKey } from '../constants/i18n';

type Translate = (key: TranslationKey) => string;

export type UpdateUiState =
    | { kind: 'none' }
    | { kind: 'prominent'; versionCode: number }
    | { kind: 'mandatory'; versionCode: number; error: boolean; busy: boolean };

const SNOOZE_KEY = 'inapp_update_snooze_v2';
type Snooze = { versionCode: number; until: number };

let ui: UpdateUiState = { kind: 'none' };
const listeners = new Set<(s: UpdateUiState) => void>();
const setUi = (next: UpdateUiState) => {
    ui = next;
    listeners.forEach(l => l(ui));
};

let translate: Translate = k => k;
let checking = false;
let lastCheckAt = 0;
let activeFlow: UpdateMode | null = null;
let downloadUnsub: (() => void) | null = null;
let resultUnsub: (() => void) | null = null;
let installPromptOpen = false;
let installSnoozedUntil = 0;
const immediateAskedThisSession = new Set<number>();

// ── snooze ("Later") per version ────────────────────────────────────────────
async function isSnoozed(versionCode: number): Promise<boolean> {
    try {
        const raw = await AsyncStorage.getItem(SNOOZE_KEY);
        if (!raw) return false;
        const s: Snooze = JSON.parse(raw);
        return s.versionCode === versionCode && Date.now() < s.until;
    } catch {
        return false;
    }
}
function snooze(versionCode: number, mode: UpdateMode) {
    const hours = mode === 'mandatory' ? 0 : UPDATE_POLICY.remindAfterHours[mode];
    const s: Snooze = { versionCode, until: Date.now() + hours * 3600 * 1000 };
    AsyncStorage.setItem(SNOOZE_KEY, JSON.stringify(s)).catch(() => { });
}

// ── listeners on Play's events ──────────────────────────────────────────────
function ensureListeners() {
    if (!downloadUnsub) {
        downloadUnsub = inAppUpdates.onProgress(({ status }) => {
            if (status === 'downloaded') promptInstall();
            else if (status === 'failed' && activeFlow !== 'mandatory') {
                activeFlow = null;
                Alert.alert(translate('update_title'), translate('update_failed'));
            }
        });
    }
    if (!resultUnsub) {
        resultUnsub = inAppUpdates.onDialogResult(result => {
            if (result !== 'canceled') return;
            if (activeFlow === 'mandatory' && ui.kind === 'mandatory') {
                // Backed out of a mandatory update: keep the app blocked.
                setUi({ ...ui, busy: false, error: false });
            }
            activeFlow = null;
        });
    }
}

// ── prompts ─────────────────────────────────────────────────────────────────
function promptInstall() {
    if (installPromptOpen || Date.now() < installSnoozedUntil) return;
    if (AppState.currentState !== 'active') return; // shown on the next resume check instead
    installPromptOpen = true;
    Alert.alert(translate('update_ready_title'), translate('update_ready_message'), [
        {
            text: translate('update_later'),
            style: 'cancel',
            // Play installs it on its own when the app is next closed; don't nag for a while.
            onPress: () => { installPromptOpen = false; installSnoozedUntil = Date.now() + 6 * 3600 * 1000; },
        },
        { text: translate('update_restart'), onPress: () => { installPromptOpen = false; inAppUpdates.completeUpdate(); } },
    ], { cancelable: false });
}

async function startFlexible(mode: 'flexible' | 'prominent') {
    ensureListeners();
    activeFlow = mode;
    try {
        await inAppUpdates.startFlexibleUpdate();
    } catch (error) {
        console.warn('[InAppUpdates] Could not start flexible update', error);
        activeFlow = null;
        Alert.alert(translate('update_title'), translate('update_failed'));
    }
}

async function startImmediate(info: UpdateInfo, mode: 'immediate' | 'mandatory') {
    ensureListeners();
    activeFlow = mode;
    if (mode === 'mandatory') setUi({ kind: 'mandatory', versionCode: info.versionCode, error: false, busy: true });
    try {
        await inAppUpdates.startImmediateUpdate();
        if (mode === 'mandatory') setUi({ kind: 'mandatory', versionCode: info.versionCode, error: false, busy: false });
    } catch (error) {
        console.warn('[InAppUpdates] Could not start immediate update', error);
        activeFlow = null;
        if (mode === 'mandatory') setUi({ kind: 'mandatory', versionCode: info.versionCode, error: true, busy: false });
    }
}

// ── main check ──────────────────────────────────────────────────────────────
export type CheckReason = 'launch' | 'resume' | 'manual' | 'retry';

export async function checkForUpdate(reason: CheckReason): Promise<void> {
    const manual = reason === 'manual';
    if (!inAppUpdates.isSupported()) return;
    if (checking) return;
    if (reason === 'resume' && ui.kind !== 'mandatory' && Date.now() - lastCheckAt < UPDATE_POLICY.resumeCheckIntervalMs) return;
    checking = true;
    lastCheckAt = Date.now();
    try {
        const info = await inAppUpdates.getUpdateInfo();
        if (!info) {
            // Offline or Play unavailable: silent, except where the user is waiting on us.
            if (manual) Alert.alert(translate('update_check'), translate('update_offline'));
            if (ui.kind === 'mandatory') setUi({ ...ui, error: true, busy: false });
            return;
        }

        // 1. A flexible update already finished downloading → offer the install.
        if (info.downloaded) {
            if (manual) installSnoozedUntil = 0;
            promptInstall();
            return;
        }

        let mode = modeForPriority(info.priority);

        // 2. An update this app started is still running (e.g. immediate flow interrupted).
        if (info.inProgress) {
            if (mode === 'immediate' || mode === 'mandatory') await startImmediate(info, mode);
            else ensureListeners(); // flexible download still running: just listen for completion
            return;
        }

        if (!info.available) {
            if (ui.kind !== 'none') setUi({ kind: 'none' });
            if (manual) Alert.alert(translate('update_check'), translate('update_none'));
            return;
        }

        // 3. Fall back when Play doesn't allow the preferred type for this update.
        if ((mode === 'immediate' || mode === 'mandatory') && !info.immediateAllowed && info.flexibleAllowed) mode = 'prominent';
        if ((mode === 'flexible' || mode === 'prominent') && !info.flexibleAllowed && info.immediateAllowed) mode = 'immediate';

        switch (mode) {
            case 'mandatory':
                await startImmediate(info, 'mandatory');
                return;
            case 'immediate':
                // Once per app session (a launch), so resuming doesn't re-open Play's screen.
                if (!manual && immediateAskedThisSession.has(info.versionCode)) return;
                immediateAskedThisSession.add(info.versionCode);
                await startImmediate(info, 'immediate');
                return;
            case 'prominent':
                if (!manual && (await isSnoozed(info.versionCode))) return;
                setUi({ kind: 'prominent', versionCode: info.versionCode });
                return;
            case 'flexible':
                if (!manual && (await isSnoozed(info.versionCode))) return;
                Alert.alert(translate('update_title'), translate('update_message'), [
                    { text: translate('update_later'), style: 'cancel', onPress: () => snooze(info.versionCode, 'flexible') },
                    { text: translate('update_now'), onPress: () => startFlexible('flexible') },
                ], { cancelable: false });
                return;
        }
    } finally {
        checking = false;
    }
}

// ── API for the UI ──────────────────────────────────────────────────────────
export const updateController = {
    setTranslator(t: Translate) { translate = t; },
    getUi: () => ui,
    subscribe(l: (s: UpdateUiState) => void) {
        listeners.add(l);
        return () => { listeners.delete(l); };
    },
    acceptProminent() {
        if (ui.kind !== 'prominent') return;
        setUi({ kind: 'none' });
        startFlexible('prominent');
    },
    dismissProminent() {
        if (ui.kind !== 'prominent') return;
        snooze(ui.versionCode, 'prominent');
        setUi({ kind: 'none' });
    },
    retryMandatory() {
        if (ui.kind !== 'mandatory') return;
        setUi({ ...ui, busy: true, error: false });
        checkForUpdate('retry');
    },
};
