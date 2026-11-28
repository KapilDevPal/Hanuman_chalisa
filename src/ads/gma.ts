import { isRunningInExpoGo } from 'expo';
import type * as GMA from 'react-native-google-mobile-ads';

/**
 * react-native-google-mobile-ads has no native module inside Expo Go, and it
 * throws as a module-level side effect when imported there ("RNGoogleMobileAdsModule
 * could not be found"), crashing the whole bundle. Same pattern as
 * utils/notificationsCompat.ts: only `require` it outside Expo Go, and treat
 * `null` as "ads unavailable". Release and development builds are unaffected.
 */
export const gma: typeof GMA | null = isRunningInExpoGo()
    ? null
    : (require('react-native-google-mobile-ads') as typeof GMA);
