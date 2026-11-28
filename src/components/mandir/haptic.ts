import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';

/** Light tap haptic (strong for offerings). No-op on web. */
export const tapHaptic = (strong = false) => {
    if (Platform.OS === 'web') return;
    Haptics.impactAsync(strong ? Haptics.ImpactFeedbackStyle.Heavy : Haptics.ImpactFeedbackStyle.Light).catch(() => {});
};
