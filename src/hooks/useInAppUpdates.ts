import { useCallback, useEffect } from 'react';
import { inAppUpdates } from '../services/inAppUpdates';
import { checkForUpdate, updateController } from '../services/updateController';
import { useT } from './useT';

/**
 * Manual "Check for updates" (Settings). Launch/resume checks and the update UI live in
 * <InAppUpdateHost/> at the root; see src/services/updateController.ts for the flow.
 */
export function useInAppUpdates() {
    const { T } = useT();
    useEffect(() => { updateController.setTranslator(T); }, [T]);

    const checkForUpdates = useCallback(() => checkForUpdate('manual'), []);

    return {
        isSupported: inAppUpdates.isSupported(),
        checkForUpdates,
    };
}
