import React, { useCallback, useMemo, useState } from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useUser } from '../context/UserContext';
import { useTheme } from '../context/ThemeContext';
import { useT } from '../hooks/useT';
import { Screen, PageTitle, SectionLabel, RADIUS } from '../components/ui';
import { BannerAdBar } from '../components/BannerAdBar';
import { DiyaIcon, ShankhIcon } from '../components/icons';
import { toLocalDateKey, fromLocalDateKey } from '../utils/date';
import { EMPTY_STATS, MandirStats, loadMandir } from '../data/mandirStore';
import { FLOWERS, THALIS, unlockKey } from '../data/pujaItems';
import { pick } from '../data/deities';

/** Consecutive days (ending today or yesterday) that appear in `days`. */
const streakOf = (days: Set<string>) => {
    const today = toLocalDateKey();
    const yesterday = toLocalDateKey(new Date(Date.now() - 86400000));
    const start = days.has(today) ? today : days.has(yesterday) ? yesterday : null;
    if (!start) return 0;
    let n = 0;
    const d = fromLocalDateKey(start);
    while (days.has(toLocalDateKey(d))) {
        n++;
        d.setDate(d.getDate() - 1);
    }
    return n;
};

export const DashboardScreen = () => {
    const navigation = useNavigation<any>();
    const { history, sankalp } = useUser();
    const { colors } = useTheme();
    const { T, language } = useT();

    // Mandir data lives in the Mandir screen's storage; re-read whenever this tab is shown.
    const [punya, setPunya] = useState(0);
    const [mstats, setMstats] = useState<MandirStats>(EMPTY_STATS);
    const [unlocked, setUnlocked] = useState<string[]>([]);
    useFocusEffect(useCallback(() => {
        loadMandir().then(s => {
            setPunya(s?.coins ?? 0);
            setMstats({ ...EMPTY_STATS, ...(s?.stats ?? {}) });
            setUnlocked(s?.unlocked ?? []);
        });
    }, []));

    const jaap = useMemo(() => {
        const now = new Date();
        const totalJaapMonth = history
            .filter(h => {
                const d = fromLocalDateKey(h.date);
                return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
            })
            .reduce((acc, cur) => acc + cur.count, 0);
        return { totalJaapMonth, streak: streakOf(new Set(history.map(h => h.date))) };
    }, [history]);

    const week = useMemo(() => {
        const days = Array.from({ length: 7 }, (_, i) => {
            const d = new Date();
            d.setDate(d.getDate() - (6 - i));
            const key = toLocalDateKey(d);
            return { key, label: d.toLocaleDateString(undefined, { weekday: 'narrow' }), value: mstats.earnedByDay[key] ?? 0 };
        });
        return { days, max: Math.max(1, ...days.map(d => d.value)) };
    }, [mstats]);

    const mandirStreak = useMemo(
        () => streakOf(new Set(Object.entries(mstats.earnedByDay).filter(([, v]) => v > 0).map(([k]) => k))),
        [mstats],
    );
    const today = mstats.earnedByDay[toLocalDateKey()] ?? 0;

    // Locked items, cheapest first: the next one is the goal shown on the card.
    const locked = useMemo(() => [
        ...FLOWERS.filter(f => f.price > 0 && !unlocked.includes(unlockKey('flower', f.id))),
        ...THALIS.filter(t => t.price > 0 && !unlocked.includes(unlockKey('thali', t.id))),
    ].sort((a, b) => a.price - b.price), [unlocked]);
    const totalLockable = [...FLOWERS, ...THALIS].filter(i => i.price > 0).length;
    const next = locked[0];

    const sankalpPercent = sankalp.active && sankalp.duration > 0 ? (sankalp.daysCompleted / sankalp.duration) * 100 : 0;

    const card = { backgroundColor: colors.surface, borderRadius: 14, borderWidth: 1, borderColor: colors.border } as const;
    const goMandir = () => navigation.navigate('Home', { screen: 'HomeMain' });

    /** Small stat used in the punya strip */
    const HeroStat = ({ value, label }: { value: string | number; label: string }) => (
        <View style={{ alignItems: 'center', flex: 1 }}>
            <Text style={{ fontSize: 17, fontWeight: '900', color: '#FFF4D6', fontVariant: ['tabular-nums'] }}>{value}</Text>
            <Text style={{ fontSize: 10.5, color: 'rgba(255,240,210,0.85)' }} numberOfLines={1}>{label}</Text>
        </View>
    );

    /** One compact puja count: icon · number · label */
    const Puja = ({ icon, value, label }: { icon: React.ReactNode; value: number; label: string }) => (
        <View style={{ width: '33.33%', flexDirection: 'row', alignItems: 'center', paddingVertical: 8, paddingHorizontal: 8, gap: 6 }}>
            {icon}
            <View style={{ flexShrink: 1 }}>
                <Text style={{ fontSize: 15, fontWeight: '800', color: colors.text, fontVariant: ['tabular-nums'] }}>{value}</Text>
                <Text style={{ fontSize: 11, color: colors.textMuted }} numberOfLines={1}>{label}</Text>
            </View>
        </View>
    );

    const ic = colors.primary;

    return (
        <View style={{ flex: 1, backgroundColor: colors.background }}>
            <Screen safeTop contentContainerStyle={{ paddingBottom: 20 }}>
                <PageTitle title={T('dash_title')} style={{ marginBottom: 12 }} />

                {/* ── Punya strip ─────────────────────────────────────────── */}
                <TouchableOpacity onPress={goMandir} activeOpacity={0.9} style={{ marginBottom: 10 }}>
                    <LinearGradient
                        colors={['#E2873A', '#A8174A', '#5A1A0A']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={{ borderRadius: RADIUS, paddingVertical: 12, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#E9C46A' }}
                    >
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingRight: 12, marginRight: 4, borderRightWidth: 1, borderRightColor: 'rgba(255,240,210,0.3)' }}>
                            <MaterialCommunityIcons name="hand-coin" size={22} color="#FFD27A" />
                            <View>
                                <Text style={{ fontSize: 24, fontWeight: '900', color: '#FFF4D6', fontVariant: ['tabular-nums'] }}>{punya}</Text>
                                <Text style={{ fontSize: 10.5, color: 'rgba(255,240,210,0.85)' }}>{T('mandir_punya')}</Text>
                            </View>
                        </View>
                        <HeroStat value={`+${today}`} label={T('dash_today')} />
                        <HeroStat value={mstats.totalEarned} label={T('dash_punya_total')} />
                        <HeroStat value={`🔥${mandirStreak}`} label={T('dash_mandir_streak')} />
                    </LinearGradient>
                </TouchableOpacity>

                {/* ── Last 7 days ─────────────────────────────────────────── */}
                <View style={{ ...card, padding: 12, marginBottom: 10 }}>
                    <Text style={{ fontSize: 13, fontWeight: '700', color: colors.textMuted, marginBottom: 8 }}>{T('dash_week')}</Text>
                    <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: 64, gap: 6 }}>
                        {week.days.map((d, i) => {
                            const isToday = i === 6;
                            return (
                                <View key={d.key} style={{ flex: 1, alignItems: 'center' }}>
                                    {!!d.value && (
                                        <Text style={{ fontSize: 10, fontWeight: '700', color: colors.textMuted, fontVariant: ['tabular-nums'] }}>{d.value}</Text>
                                    )}
                                    <View
                                        style={{
                                            width: '100%', maxWidth: 22, marginTop: 2, height: Math.max(3, (d.value / week.max) * 40), borderRadius: 4,
                                            backgroundColor: d.value ? (isToday ? colors.primary : colors.primary + '88') : colors.surfaceAlt,
                                        }}
                                    />
                                    <Text style={{ fontSize: 11, marginTop: 4, fontWeight: isToday ? '800' : '500', color: isToday ? colors.primary : colors.textMuted }}>{d.label}</Text>
                                </View>
                            );
                        })}
                    </View>
                </View>

                {/* ── My puja: 3 × 2 compact grid in one card ─────────────── */}
                <View style={{ ...card, flexDirection: 'row', flexWrap: 'wrap', paddingVertical: 4, marginBottom: 10 }}>
                    <Puja icon={<DiyaIcon size={20} color={ic} />} value={mstats.aarti} label={T('mandir_aarti')} />
                    <Puja icon={<MaterialCommunityIcons name="flower" size={18} color={ic} />} value={mstats.flowers} label={T('mandir_flowers')} />
                    <Puja icon={<ShankhIcon size={20} color={ic} />} value={mstats.shankh} label={T('mandir_shankh')} />
                    <Puja icon={<MaterialCommunityIcons name="bell-ring-outline" size={18} color={ic} />} value={mstats.bells} label={T('dash_bells')} />
                    <Puja icon={<MaterialCommunityIcons name="hand-pointing-up" size={18} color={ic} />} value={mstats.sindoor} label={T('mandir_sindoor')} />
                    <Puja icon={<MaterialCommunityIcons name="hand-heart-outline" size={18} color={ic} />} value={mstats.offerings} label={T('dash_offerings')} />
                </View>

                {/* ── Next unlock (one line + thin progress) ──────────────── */}
                <TouchableOpacity onPress={goMandir} activeOpacity={0.8} style={{ ...card, paddingHorizontal: 12, paddingVertical: 10, marginBottom: 10 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                        <Ionicons name={next ? 'lock-closed-outline' : 'lock-open-outline'} size={16} color={ic} />
                        <Text style={{ flex: 1, fontSize: 13, fontWeight: '700', color: colors.text }} numberOfLines={1}>
                            {next ? `${T('dash_next_unlock')}: ${pick(next.label, language)}` : T('dash_all_unlocked')}
                        </Text>
                        <Text style={{ fontSize: 12, fontWeight: '700', color: colors.textMuted, fontVariant: ['tabular-nums'] }}>
                            {next ? `${Math.min(punya, next.price)}/${next.price}` : T('dash_unlocked_count', { n: totalLockable - locked.length, t: totalLockable })}
                        </Text>
                    </View>
                    {next && (
                        <View style={{ height: 4, backgroundColor: colors.surfaceAlt, borderRadius: 2, overflow: 'hidden', marginTop: 8 }}>
                            <View style={{ height: 4, width: `${Math.min(100, (punya / next.price) * 100)}%`, backgroundColor: ic }} />
                        </View>
                    )}
                </TouchableOpacity>

                {/* ── Jaap & Sankalp: one card ────────────────────────────── */}
                <SectionLabel style={{ marginTop: 6 }}>{T('dash_jaap_section')}</SectionLabel>
                <View style={{ ...card, marginBottom: 10 }}>
                    <View style={{ flexDirection: 'row' }}>
                        {[
                            { icon: <Ionicons name="flame-outline" size={18} color={ic} />, value: jaap.streak, label: T('dash_streak') },
                            { icon: <MaterialCommunityIcons name="meditation" size={18} color={ic} />, value: jaap.totalJaapMonth, label: T('dash_total_jaap') },
                        ].map((x, i) => (
                            <View key={x.label} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, borderLeftWidth: i ? 1 : 0, borderLeftColor: colors.border }}>
                                {x.icon}
                                <View>
                                    <Text style={{ fontSize: 18, fontWeight: '800', color: colors.text, fontVariant: ['tabular-nums'] }}>{x.value}</Text>
                                    <Text style={{ fontSize: 11, color: colors.textMuted }} numberOfLines={1}>{x.label}</Text>
                                </View>
                            </View>
                        ))}
                    </View>
                    <TouchableOpacity
                        onPress={() => navigation.navigate('Home', { screen: 'Sankalp' })}
                        activeOpacity={0.8}
                        style={{ borderTopWidth: 1, borderTopColor: colors.border, paddingHorizontal: 12, paddingVertical: 10 }}
                    >
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                            <Ionicons name="flag-outline" size={16} color={ic} />
                            <Text style={{ flex: 1, fontSize: 13, fontWeight: '700', color: colors.text }} numberOfLines={1}>
                                {T('dash_sankalp')}
                                <Text style={{ fontWeight: '500', color: colors.textMuted }}>
                                    {'  '}{sankalp.active ? `${sankalp.daysCompleted}/${sankalp.duration} ${T('dash_days')}` : T('dash_no_sankalp')}
                                </Text>
                            </Text>
                            {sankalp.active
                                ? <Text style={{ fontSize: 13, fontWeight: '800', color: ic }}>{Math.round(sankalpPercent)}%</Text>
                                : <Ionicons name="add-circle-outline" size={20} color={ic} />}
                        </View>
                        {sankalp.active && (
                            <View style={{ height: 4, backgroundColor: colors.surfaceAlt, borderRadius: 2, overflow: 'hidden', marginTop: 8 }}>
                                <View style={{ height: 4, width: `${sankalpPercent}%`, backgroundColor: ic }} />
                            </View>
                        )}
                    </TouchableOpacity>
                </View>

                {/* ── Recent jaap: compact rows ───────────────────────────── */}
                <SectionLabel style={{ marginTop: 6 }}>{T('dash_journey')}</SectionLabel>
                <View style={card}>
                    {history.length > 0 ? (
                        history.slice(-5).reverse().map((entry, index, arr) => (
                            <View
                                key={entry.date}
                                style={{
                                    flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 9,
                                    borderBottomWidth: index !== arr.length - 1 ? 1 : 0, borderBottomColor: colors.border,
                                }}
                            >
                                <Text style={{ flex: 1, fontSize: 13, fontWeight: '600', color: colors.text }}>
                                    {fromLocalDateKey(entry.date).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })}
                                </Text>
                                <Text style={{ fontSize: 13, fontWeight: '700', color: colors.success, fontVariant: ['tabular-nums'] }}>+{entry.count}</Text>
                            </View>
                        ))
                    ) : (
                        <Text style={{ color: colors.textMuted, fontSize: 13, textAlign: 'center', padding: 16 }}>{T('dash_empty')}</Text>
                    )}
                </View>
            </Screen>
            <BannerAdBar compact />
        </View>
    );
};
