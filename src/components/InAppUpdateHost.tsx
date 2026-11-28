import React, { useEffect, useState } from 'react';
import { ActivityIndicator, AppState, Modal, Pressable, Text, View } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useT } from '../hooks/useT';
import { checkForUpdate, updateController, UpdateUiState } from '../services/updateController';
import { inAppUpdates } from '../services/inAppUpdates';

/**
 * Mount once at the root. Checks for Play updates on launch (after `ready`) and on
 * every return to the foreground, and renders the prominent (priority 2–3) and
 * mandatory (priority 5) update UI. Renders nothing on iOS / Expo Go.
 */
export const InAppUpdateHost: React.FC<{ ready: boolean }> = ({ ready }) => {
    const { colors } = useTheme();
    const { T } = useT();
    const [ui, setUi] = useState<UpdateUiState>(updateController.getUi());

    useEffect(() => { updateController.setTranslator(T); }, [T]);
    useEffect(() => updateController.subscribe(setUi), []);

    useEffect(() => {
        if (!ready || !inAppUpdates.isSupported()) return;
        checkForUpdate('launch');
        const sub = AppState.addEventListener('change', state => {
            if (state === 'active') checkForUpdate('resume');
        });
        return () => sub.remove();
    }, [ready]);

    if (ui.kind === 'none') return null;

    const button = (label: string, onPress: () => void, primary: boolean, busy = false) => (
        <Pressable
            onPress={onPress}
            disabled={busy}
            accessibilityRole="button"
            style={{
                flex: 1, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center',
                backgroundColor: primary ? colors.primary : colors.surfaceAlt,
            }}
        >
            {busy
                ? <ActivityIndicator color={primary ? colors.onPrimary : colors.text} />
                : <Text style={{ fontSize: 16, fontWeight: '800', color: primary ? colors.onPrimary : colors.text }}>{label}</Text>}
        </Pressable>
    );

    if (ui.kind === 'prominent') {
        return (
            <Modal transparent animationType="fade" visible onRequestClose={updateController.dismissProminent} statusBarTranslucent>
                <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 24 }}>
                    <View style={{ backgroundColor: colors.surface, borderRadius: 24, padding: 24, alignItems: 'center', borderWidth: 1.5, borderColor: '#E9C46A' }}>
                        <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center', marginBottom: 14 }}>
                            <MaterialCommunityIcons name="rocket-launch-outline" size={36} color={colors.primary} />
                        </View>
                        <Text style={{ fontSize: 21, fontWeight: '900', color: colors.text, textAlign: 'center' }}>{T('update_prominent_title')}</Text>
                        <Text style={{ fontSize: 15, lineHeight: 22, color: colors.textMuted, textAlign: 'center', marginTop: 8 }}>{T('update_prominent_message')}</Text>
                        <View style={{ flexDirection: 'row', gap: 10, marginTop: 22, alignSelf: 'stretch' }}>
                            {button(T('update_later'), updateController.dismissProminent, false)}
                            {button(T('update_now'), updateController.acceptProminent, true)}
                        </View>
                    </View>
                </View>
            </Modal>
        );
    }

    // mandatory: full-screen, cannot be dismissed
    return (
        <Modal animationType="fade" visible onRequestClose={() => { }} statusBarTranslucent>
            <View style={{ flex: 1, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center', padding: 32 }}>
                <View style={{ width: 96, height: 96, borderRadius: 48, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center', marginBottom: 20 }}>
                    <Ionicons name="shield-checkmark-outline" size={48} color={colors.primary} />
                </View>
                <Text style={{ fontSize: 24, fontWeight: '900', color: colors.text, textAlign: 'center' }}>{T('update_required_title')}</Text>
                <Text style={{ fontSize: 15, lineHeight: 22, color: colors.textMuted, textAlign: 'center', marginTop: 10 }}>{T('update_required_message')}</Text>
                {ui.error && (
                    <Text style={{ fontSize: 14, color: colors.danger ?? '#C62828', textAlign: 'center', marginTop: 14 }}>{T('update_offline')}</Text>
                )}
                <View style={{ flexDirection: 'row', marginTop: 28, alignSelf: 'stretch' }}>
                    {button(ui.error ? T('update_retry') : T('update_now'), updateController.retryMandatory, true, ui.busy)}
                </View>
            </View>
        </Modal>
    );
};
