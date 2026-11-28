import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useT } from '../hooks/useT';
import { MAX_FONT, MIN_FONT } from '../utils/reading';
import { LangBadge } from './ui';
import { tapHaptic } from './mandir/haptic';

/**
 * Replaces the tab bar while reading: back (optional), reading language (optional),
 * text size, light/dark and auto-scroll play/pause.
 */
export const ReadingBar: React.FC<{
    fontSize: number;
    onFontChange: (next: number) => void;
    autoScrolling: boolean;
    onToggleAutoScroll: () => void;
    onBack?: () => void;
    language?: { code: string; onPress: () => void; disabled?: boolean };
}> = ({ fontSize, onFontChange, autoScrolling, onToggleAutoScroll, onBack, language }) => {
    const { colors, isDark, toggleMode } = useTheme();
    const { T } = useT();
    const insets = useSafeAreaInsets();

    const icon = (
        name: React.ComponentProps<typeof Ionicons>['name'],
        onPress: () => void,
        label: string,
        disabled = false,
    ) => (
        <Pressable
            onPress={() => { tapHaptic(); onPress(); }}
            disabled={disabled}
            hitSlop={4}
            accessibilityRole="button"
            accessibilityLabel={label}
            style={({ pressed }) => ({ width: 38, height: 44, alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.35 : pressed ? 0.6 : 1 })}
        >
            <Ionicons name={name} size={24} color={colors.text} />
        </Pressable>
    );

    return (
        <View style={{ backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.border, paddingBottom: insets.bottom }}>
            <View style={{ height: 58, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 6 }}>
                {onBack && icon('chevron-back', onBack, T('reader_back'))}

                {language && (
                    <Pressable
                        onPress={() => { tapHaptic(); language.onPress(); }}
                        disabled={language.disabled}
                        accessibilityRole="button"
                        accessibilityLabel={T('chalisa_language')}
                        style={({ pressed }) => ({ height: 44, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 2, opacity: pressed ? 0.6 : 1 })}
                    >
                        <LangBadge code={language.code} active size={30} />
                        {!language.disabled && <Ionicons name="chevron-up" size={14} color={colors.textMuted} style={{ marginLeft: 2 }} />}
                    </Pressable>
                )}

                {icon('remove-circle-outline', () => onFontChange(Math.max(MIN_FONT, fontSize - 2)), T('reader_font_smaller'), fontSize <= MIN_FONT)}
                <Text style={{ fontSize: 13, fontWeight: '700', color: colors.textMuted, minWidth: 20, textAlign: 'center', fontVariant: ['tabular-nums'] }}>{fontSize}</Text>
                {icon('add-circle-outline', () => onFontChange(Math.min(MAX_FONT, fontSize + 2)), T('reader_font_larger'), fontSize >= MAX_FONT)}
                {icon(isDark ? 'moon-outline' : 'sunny-outline', toggleMode, T('reader_theme'))}

                <Pressable
                    onPress={() => { tapHaptic(); onToggleAutoScroll(); }}
                    accessibilityRole="button"
                    accessibilityLabel={autoScrolling ? T('reader_autoscroll_stop') : T('reader_autoscroll')}
                    style={({ pressed }) => ({ width: 42, height: 44, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}
                >
                    <MaterialCommunityIcons
                        name={autoScrolling ? 'pause-circle' : 'arrow-down-circle-outline'}
                        size={30}
                        color={autoScrolling ? colors.primary : colors.text}
                    />
                </Pressable>
            </View>
        </View>
    );
};
