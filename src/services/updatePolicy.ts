/**
 * How the app reacts to a Google Play release's `inAppUpdatePriority` (0–5).
 *
 * Priority is NOT assigned automatically: it is set per release through the Play
 * Developer API when the release is created (see scripts/play-release.mjs and
 * docs/IN_APP_UPDATES.md). Releases uploaded by hand in Play Console get priority 0.
 * Edit the values here to change behaviour; no native rebuild is needed.
 */
export type UpdateMode = 'flexible' | 'prominent' | 'immediate' | 'mandatory';

export const UPDATE_POLICY = {
    /** priority → mode thresholds */
    prominentFrom: 2, // 2–3: flexible + prominent in-app notice
    immediateFrom: 4, // 4: immediate (user may cancel)
    mandatoryFrom: 5, // 5: immediate, app blocked until updated
    /** don't ask again for the same version within this many hours after "Later" */
    remindAfterHours: {
        flexible: 72,
        prominent: 24,
        immediate: 0, // asked again on the next app launch (not on every resume)
    },
    /** minimum gap between automatic checks when the app returns to the foreground */
    resumeCheckIntervalMs: 60 * 1000,
} as const;

export const modeForPriority = (priority: number): UpdateMode => {
    if (priority >= UPDATE_POLICY.mandatoryFrom) return 'mandatory';
    if (priority >= UPDATE_POLICY.immediateFrom) return 'immediate';
    if (priority >= UPDATE_POLICY.prominentFrom) return 'prominent';
    return 'flexible';
};
