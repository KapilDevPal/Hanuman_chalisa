/**
 * Google Play In-App Updates (Android): thin wrapper over `sp-react-native-in-app-updates`,
 * which uses Google's official Play Core app-update library
 * (com.google.android.play:app-update).
 *
 * The library is patched (patches/sp-react-native-in-app-updates+2.0.0.patch) to
 *  - report `installStatus`, so a flexible download that finished while the app was
 *    closed or backgrounded can be detected on resume, and
 *  - resume an interrupted IMMEDIATE update (DEVELOPER_TRIGGERED_UPDATE_IN_PROGRESS).
 *
 * The native module is loaded lazily so the app keeps working where it doesn't exist:
 * iOS, web and Expo Go. There every call is a no-op.
 *
 * Play only reports updates for builds installed from Google Play (including the
 * internal testing track / internal app sharing). Sideloaded or dev builds get an
 * error from Play, which `getUpdateInfo` turns into "no update".
 */
import { Platform } from 'react-native';
import { isRunningInExpoGo } from 'expo';
import type SpInAppUpdates from 'sp-react-native-in-app-updates';
import type { AndroidNeedsUpdateResponse, StatusUpdateEvent } from 'sp-react-native-in-app-updates';

// Play Core constants (stable public values). Declared here so the module itself
// isn't imported eagerly, which would throw where the native side is missing.
const UPDATE_TYPE_FLEXIBLE = 0;
const UPDATE_TYPE_IMMEDIATE = 1;
const AVAILABILITY = { UNKNOWN: 0, UNAVAILABLE: 1, AVAILABLE: 2, IN_PROGRESS: 3 } as const;
const INSTALL_STATUS = {
    PENDING: 1,
    DOWNLOADING: 2,
    INSTALLING: 3,
    INSTALLED: 4,
    FAILED: 5,
    CANCELED: 6,
    DOWNLOADED: 11,
} as const;

export type UpdateDownloadStatus = 'pending' | 'downloading' | 'downloaded' | 'installing' | 'installed' | 'failed' | 'canceled';

export interface UpdateProgress {
    status: UpdateDownloadStatus;
    bytesDownloaded: number;
    totalBytes: number;
}

export interface UpdateInfo {
    /** a newer version can be started now */
    available: boolean;
    /** an update this app already started is in progress (e.g. an interrupted immediate update) */
    inProgress: boolean;
    /** a flexible update finished downloading and only needs to be installed */
    downloaded: boolean;
    versionCode: number;
    /** inAppUpdatePriority of the newest release (0–5) */
    priority: number;
    flexibleAllowed: boolean;
    immediateAllowed: boolean;
    stalenessDays: number | null;
}

const toStatus = (code: number): UpdateDownloadStatus | null => {
    switch (code) {
        case INSTALL_STATUS.PENDING: return 'pending';
        case INSTALL_STATUS.DOWNLOADING: return 'downloading';
        case INSTALL_STATUS.DOWNLOADED: return 'downloaded';
        case INSTALL_STATUS.INSTALLING: return 'installing';
        case INSTALL_STATUS.INSTALLED: return 'installed';
        case INSTALL_STATUS.FAILED: return 'failed';
        case INSTALL_STATUS.CANCELED: return 'canceled';
        default: return null;
    }
};

let client: SpInAppUpdates | null | undefined;

function getClient(): SpInAppUpdates | null {
    if (client !== undefined) return client;
    client = null;
    if (Platform.OS !== 'android' || isRunningInExpoGo()) {
        return client;
    }
    try {
        const { default: InAppUpdates } = require('sp-react-native-in-app-updates');
        client = new InAppUpdates(false) as SpInAppUpdates;
    } catch (error) {
        console.warn('[InAppUpdates] Native module unavailable; updates disabled.', error);
    }
    return client;
}

/** The installed build's versionCode. Read natively because EAS manages it remotely (app.json is stale). */
function getInstalledVersionCode(): string {
    const { getBuildNumber } = require('react-native-device-info');
    return getBuildNumber();
}

export const inAppUpdates = {
    isSupported(): boolean {
        return getClient() !== null;
    },

    /** Reads availability, priority and install state from Play. Resolves null on any error (offline, not from Play, …). */
    async getUpdateInfo(): Promise<UpdateInfo | null> {
        const c = getClient();
        if (!c) return null;
        try {
            const result = (await c.checkNeedsUpdate({ curVersion: getInstalledVersionCode() })) as AndroidNeedsUpdateResponse;
            const o = (result.other ?? {}) as AndroidNeedsUpdateResponse['other'] & { installStatus?: number; dayStaleness?: number };
            return {
                available: result.shouldUpdate === true && o.updateAvailability === AVAILABILITY.AVAILABLE,
                inProgress: o.updateAvailability === AVAILABILITY.IN_PROGRESS,
                downloaded: o.installStatus === INSTALL_STATUS.DOWNLOADED,
                versionCode: o.versionCode ?? 0,
                priority: Math.max(0, Math.min(5, o.updatePriority ?? 0)),
                flexibleAllowed: o.isFlexibleUpdateAllowed === true,
                immediateAllowed: o.isImmediateUpdateAllowed === true,
                stalenessDays: typeof o.dayStaleness === 'number' ? o.dayStaleness : null,
            };
        } catch (error) {
            console.warn('[InAppUpdates] Update check failed', error);
            return null;
        }
    },

    /** Opens Play's flexible-update consent sheet; the download then continues in the background. */
    async startFlexibleUpdate(): Promise<void> {
        const c = getClient();
        if (!c) return;
        await c.startUpdate({ updateType: UPDATE_TYPE_FLEXIBLE });
    },

    /** Starts (or resumes) Play's full-screen immediate update. */
    async startImmediateUpdate(): Promise<void> {
        const c = getClient();
        if (!c) return;
        await c.startUpdate({ updateType: UPDATE_TYPE_IMMEDIATE });
    },

    /** Subscribes to download/install progress. Returns an unsubscribe function. */
    onProgress(listener: (progress: UpdateProgress) => void): () => void {
        const c = getClient();
        if (!c) return () => { };
        const handler = (event: StatusUpdateEvent) => {
            const status = toStatus(event.status);
            if (status) {
                listener({ status, bytesDownloaded: Number(event.bytesDownloaded) || 0, totalBytes: Number(event.totalBytesToDownload) || 0 });
            }
        };
        c.addStatusUpdateListener(handler);
        return () => c.removeStatusUpdateListener(handler);
    },

    /** Result of Play's update dialog: 'accepted' or 'canceled' (user backed out). Returns an unsubscribe function. */
    onDialogResult(listener: (result: 'accepted' | 'canceled') => void): () => void {
        const c = getClient();
        if (!c) return () => { };
        const handler = (result: number | string) => {
            listener(Number(result) === INSTALL_STATUS.INSTALLED ? 'accepted' : 'canceled');
        };
        c.addIntentSelectionListener(handler as any);
        return () => c.removeIntentSelectionListener(handler as any);
    },

    /** Installs a downloaded flexible update. Play restarts the app. */
    completeUpdate(): void {
        try {
            getClient()?.installUpdate();
        } catch (error) {
            console.warn('[InAppUpdates] Failed to install update', error);
        }
    },
};
