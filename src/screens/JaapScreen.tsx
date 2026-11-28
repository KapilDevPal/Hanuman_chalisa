import React, { useState } from 'react';
import { View, Text, ScrollView, Vibration, Alert, Pressable } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle } from 'react-native-svg';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useUser } from '../context/UserContext';
import { useTheme } from '../context/ThemeContext';
import { SonarButton } from '../components/SonarButton';
import { Screen, PageTitle, SectionLabel, IconButton, GUTTER, RADIUS } from '../components/ui';
import { BannerAdBar } from '../components/BannerAdBar';
import { useT } from '../hooks/useT';
import { useInAppReview } from '../hooks/useInAppReview';

const JAAP_NAMES = [
    { name: 'RAM', label: 'राम' },
    { name: 'OM', label: 'ॐ' },
    { name: 'HANUMAN', label: 'हनुमान' },
    { name: 'JAI SHRI RAM', label: 'जय श्री राम' },
    { name: 'SITA RAM', label: 'सीताराम' },
    { name: 'OM NAMAH SHIVAYA', label: 'ॐ नमः शिवाय' },
];

const GOALS = [11, 21, 51, 108, 1008];

const RING = 268;
const STROKE = 10;
const R = (RING - STROKE) / 2;
const CIRC = 2 * Math.PI * R;

export const JaapScreen = () => {
    const { jaapCount, incrementJaap, resetDailyJaap, jaapName, setJaapName } = useUser();
    const { colors } = useTheme();
    const { T } = useT();
    const { requestReviewAfterSuccess } = useInAppReview();
    const [target, setTarget] = useState(108);

    const malas = target > 0 ? Math.floor(jaapCount / target) : 0;
    const inRound = target > 0 ? jaapCount % target : 0;
    const pct = target > 0 ? inRound / target : 0;

    const handleTap = () => {
        incrementJaap(1);
        Vibration.vibrate(40);
        if ((jaapCount + 1) % target === 0) {
            Vibration.vibrate([0, 400, 150, 400]);
            // Positive moment: a full round is done
            requestReviewAfterSuccess();
        }
    };

    const confirmReset = () => {
        Alert.alert(T('jaap_reset'), T('jaap_reset_q'), [
            { text: T('sankalp_cancel'), style: 'cancel' },
            { text: T('sankalp_reset_btn'), style: 'destructive', onPress: resetDailyJaap },
        ]);
    };

    const activeMantra = JAAP_NAMES.find(n => n.name === jaapName);

    return (
        <View style={{ flex: 1, backgroundColor: colors.background }}>
            <Screen safeTop>
                <PageTitle
                    title={T('jaap_title')}
                    subtitle={T('jaap_subtitle')}
                    right={<IconButton icon="refresh" onPress={confirmReset} accessibilityLabel={T('jaap_reset')} />}
                    style={{ marginBottom: 16 }}
                />

                {/* Today */}
                <LinearGradient
                    colors={['#E2873A', '#A8174A', '#5A1A0A']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={{ borderRadius: RADIUS + 4, padding: 16, flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderColor: '#E9C46A' }}
                >
                    <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 13, fontWeight: '700', color: 'rgba(255,240,210,0.85)' }}>{T('home_jaap_today')}</Text>
                        <Text style={{ fontSize: 40, fontWeight: '900', color: '#FFF4D6', fontVariant: ['tabular-nums'], letterSpacing: -1 }}>{jaapCount}</Text>
                    </View>
                    <View style={{ alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.2)', borderRadius: 16, paddingHorizontal: 16, paddingVertical: 10 }}>
                        <Text style={{ fontSize: 22 }}>📿</Text>
                        <Text style={{ fontSize: 22, fontWeight: '900', color: '#FFF4D6', fontVariant: ['tabular-nums'] }}>{malas}</Text>
                        <Text style={{ fontSize: 11, color: 'rgba(255,240,210,0.85)' }}>{T('jaap_malas')}</Text>
                    </View>
                </LinearGradient>

                {/* Round progress ring around the chant button */}
                <View style={{ alignItems: 'center', justifyContent: 'center', height: RING + 40 }}>
                    <Svg width={RING} height={RING} style={{ position: 'absolute' }}>
                        <Circle cx={RING / 2} cy={RING / 2} r={R} stroke={colors.surfaceAlt} strokeWidth={STROKE} fill="none" />
                        <Circle
                            cx={RING / 2} cy={RING / 2} r={R} stroke={colors.primary} strokeWidth={STROKE} fill="none"
                            strokeDasharray={`${CIRC} ${CIRC}`} strokeDashoffset={CIRC * (1 - pct)} strokeLinecap="round"
                            transform={`rotate(-90 ${RING / 2} ${RING / 2})`}
                        />
                    </Svg>
                    <View style={{ marginVertical: -48 }}>
                        <SonarButton onPress={handleTap} label={activeMantra?.label ?? jaapName ?? 'राम'} sublabel={T('jaap_tap')} size={212} />
                    </View>
                </View>
                <Text style={{ textAlign: 'center', fontSize: 14, fontWeight: '700', color: colors.textMuted, marginBottom: 22, fontVariant: ['tabular-nums'] }}>
                    {inRound} / {target} {T('jaap_this_round')}
                </Text>

                {/* Mantra */}
                <SectionLabel>{T('jaap_select_mantra')}</SectionLabel>
                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    style={{ marginHorizontal: -GUTTER, marginBottom: 22 }}
                    contentContainerStyle={{ paddingHorizontal: GUTTER, gap: 10 }}
                >
                    {JAAP_NAMES.map(item => {
                        const active = jaapName === item.name;
                        return (
                            <Pressable
                                key={item.name}
                                onPress={() => setJaapName(item.name)}
                                accessibilityRole="button"
                                accessibilityState={{ selected: active }}
                                style={{
                                    minWidth: 92, height: 72, borderRadius: 16, paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center',
                                    backgroundColor: active ? colors.primary : colors.surface, borderWidth: 1.5, borderColor: active ? colors.primary : colors.border,
                                }}
                            >
                                <Text style={{ fontSize: 20, fontWeight: '800', color: active ? colors.onPrimary : colors.text }} numberOfLines={1}>{item.label}</Text>
                                {active && <MaterialCommunityIcons name="check-circle" size={14} color={colors.onPrimary} style={{ marginTop: 4 }} />}
                            </Pressable>
                        );
                    })}
                </ScrollView>

                {/* Goal: segmented control */}
                <SectionLabel>{T('jaap_goal')}</SectionLabel>
                <View style={{ flexDirection: 'row', backgroundColor: colors.surfaceAlt, borderRadius: 14, padding: 4 }}>
                    {GOALS.map(val => {
                        const active = target === val;
                        return (
                            <Pressable
                                key={val}
                                onPress={() => setTarget(val)}
                                accessibilityRole="button"
                                accessibilityState={{ selected: active }}
                                style={{
                                    flex: 1, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center',
                                    backgroundColor: active ? colors.surface : 'transparent',
                                    ...(active ? { shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 4, shadowOffset: { width: 0, height: 1 }, elevation: 2 } : {}),
                                }}
                            >
                                <Text style={{ fontSize: 15, fontWeight: '800', color: active ? colors.primary : colors.textMuted, fontVariant: ['tabular-nums'] }}>{val}</Text>
                            </Pressable>
                        );
                    })}
                </View>
            </Screen>
            <BannerAdBar compact />
        </View>
    );
};
