import React, { useCallback, useMemo, useState } from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useUser } from '../context/UserContext';
import { useTheme } from '../context/ThemeContext';
import { useT } from '../hooks/useT';
import { Screen, PageTitle, Surface, SectionLabel, IconTile, RADIUS } from '../components/ui';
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

    const PujaTile = ({ icon, value, label }: { icon: React.ReactNode; value: number; label: string }) => (
        <Surface style={{ width: '31.5%', alignItems: 'center', paddingVertical: 14, paddingHorizontal: 6 }}>
            <IconTile size={36}>{icon}</IconTile>
            <Text style={{ fontSize: 20, fontWeight: '800', color: colors.text, marginTop: 8, fontVariant: ['tabular-nums'] }}>{value}</Text>
            <Text style={{ fontSize: 12, color: colors.textMuted, marginTop: 1 }} numberOfLines={1}>{label}</Text>
        </Surface>
    );

    const StatCard = ({ icon, value, label }: { icon: React.ReactNode; value: number; label: string }) => (
        <Surface style={{ flex: 1 }}>
            <IconTile size={36}>{icon}</IconTile>
            <Text style={{ fontSize: 28, fontWeight: '800', color: colors.text, marginTop: 12, fontVariant: ['tabular-nums'] }}>{value}</Text>
            <Text style={{ fontSize: 13, color: colors.textMuted, marginTop: 2 }} numberOfLines={1}>{label}</Text>
        </Surface>
    );

    return (
        <View style={{ flex: 1, backgroundColor: colors.background }}>
        <Screen safeTop>
            <PageTitle title={T('dash_title')} subtitle={T('dash_subtitle')} />

            {/* ── Punya hero ─────────────────────────────────────────────── */}
            <TouchableOpacity onPress={() => navigation.navigate('Home', { screen: 'HomeMain' })} activeOpacity={0.9} style={{ marginBottom: 12 }}>
                <LinearGradient
                    colors={['#E2873A', '#A8174A', '#5A1A0A']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={{ borderRadius: RADIUS + 4, padding: 18, borderWidth: 1.5, borderColor: '#E9C46A' }}
                >
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <View style={{ flex: 1 }}>
                            <Text style={{ fontSize: 13, fontWeight: '700', color: 'rgba(255,240,210,0.85)' }}>{T('dash_punya_balance')}</Text>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 2 }}>
                                <MaterialCommunityIcons name="hand-coin" size={28} color="#FFD27A" />
                                <Text style={{ fontSize: 40, fontWeight: '900', color: '#FFF4D6', fontVariant: ['tabular-nums'] }}>{punya}</Text>
                            </View>
                        </View>
                        <View style={{ alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.2)', borderRadius: 16, paddingHorizontal: 14, paddingVertical: 10 }}>
                            <Ionicons name="flame" size={22} color="#FFB020" />
                            <Text style={{ fontSize: 22, fontWeight: '900', color: '#FFF4D6', fontVariant: ['tabular-nums'] }}>{mandirStreak}</Text>
                            <Text style={{ fontSize: 11, color: 'rgba(255,240,210,0.85)' }}>{T('dash_mandir_streak')}</Text>
                        </View>
                    </View>
                    <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
                        {[
                            { label: T('dash_today'), value: `+${today}` },
                            { label: T('dash_punya_total'), value: `${mstats.totalEarned}` },
                        ].map(x => (
                            <View key={x.label} style={{ flex: 1, backgroundColor: 'rgba(255,255,255,0.14)', borderRadius: 12, paddingVertical: 8, paddingHorizontal: 12 }}>
                                <Text style={{ fontSize: 12, color: 'rgba(255,240,210,0.85)' }}>{x.label}</Text>
                                <Text style={{ fontSize: 18, fontWeight: '800', color: '#FFF4D6', fontVariant: ['tabular-nums'] }}>{x.value}</Text>
                            </View>
                        ))}
                    </View>
                </LinearGradient>
            </TouchableOpacity>

            {/* ── Last 7 days ────────────────────────────────────────────── */}
            <Surface style={{ marginBottom: 12 }}>
                <Text style={{ fontSize: 15, fontWeight: '700', color: colors.text, marginBottom: 12 }}>{T('dash_week')}</Text>
                <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: 110, gap: 8 }}>
                    {week.days.map((d, i) => {
                        const isToday = i === 6;
                        return (
                            <View key={d.key} style={{ flex: 1, alignItems: 'center' }}>
                                <Text style={{ fontSize: 11, fontWeight: '700', color: d.value ? colors.text : colors.textMuted, marginBottom: 4, fontVariant: ['tabular-nums'] }}>
                                    {d.value || ''}
                                </Text>
                                <View
                                    style={{
                                        width: '100%', maxWidth: 28, height: Math.max(4, (d.value / week.max) * 72), borderRadius: 6,
                                        backgroundColor: d.value ? (isToday ? colors.primary : colors.primary + '88') : colors.surfaceAlt,
                                    }}
                                />
                                <Text style={{ fontSize: 12, marginTop: 6, fontWeight: isToday ? '800' : '500', color: isToday ? colors.primary : colors.textMuted }}>{d.label}</Text>
                            </View>
                        );
                    })}
                </View>
            </Surface>

            {/* ── My puja ────────────────────────────────────────────────── */}
            <SectionLabel>{T('dash_puja')}</SectionLabel>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10, marginBottom: 12 }}>
                <PujaTile icon={<DiyaIcon size={22} color={colors.primary} />} value={mstats.aarti} label={T('mandir_aarti')} />
                <PujaTile icon={<MaterialCommunityIcons name="flower" size={20} color={colors.primary} />} value={mstats.flowers} label={T('mandir_flowers')} />
                <PujaTile icon={<ShankhIcon size={22} color={colors.primary} />} value={mstats.shankh} label={T('mandir_shankh')} />
                <PujaTile icon={<MaterialCommunityIcons name="bell-ring-outline" size={20} color={colors.primary} />} value={mstats.bells} label={T('dash_bells')} />
                <PujaTile icon={<MaterialCommunityIcons name="hand-pointing-up" size={20} color={colors.primary} />} value={mstats.sindoor} label={T('mandir_sindoor')} />
                <PujaTile icon={<MaterialCommunityIcons name="hand-heart-outline" size={20} color={colors.primary} />} value={mstats.offerings} label={T('dash_offerings')} />
            </View>

            {/* ── Next unlock ────────────────────────────────────────────── */}
            <TouchableOpacity onPress={() => navigation.navigate('Home', { screen: 'HomeMain' })} activeOpacity={0.8} style={{ marginBottom: 28 }}>
                <Surface>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <IconTile size={36}><Ionicons name={next ? 'lock-closed-outline' : 'lock-open-outline'} size={18} color={colors.primary} /></IconTile>
                        <View style={{ flex: 1, marginLeft: 12 }}>
                            <Text style={{ fontSize: 16, fontWeight: '700', color: colors.text }}>
                                {next ? `${T('dash_next_unlock')}: ${pick(next.label, language)}` : T('dash_all_unlocked')}
                            </Text>
                            <Text style={{ fontSize: 13, color: colors.textMuted }}>
                                {T('dash_unlocked_count', { n: totalLockable - locked.length, t: totalLockable })}
                            </Text>
                        </View>
                        {next && (
                            <Text style={{ fontSize: 15, fontWeight: '800', color: colors.primary, fontVariant: ['tabular-nums'] }}>
                                {Math.min(punya, next.price)}/{next.price}
                            </Text>
                        )}
                    </View>
                    {next && (
                        <View style={{ height: 6, backgroundColor: colors.surfaceAlt, borderRadius: 3, overflow: 'hidden', marginTop: 14 }}>
                            <View style={{ height: 6, width: `${Math.min(100, (punya / next.price) * 100)}%`, backgroundColor: colors.primary, borderRadius: 3 }} />
                        </View>
                    )}
                </Surface>
            </TouchableOpacity>

            {/* ── Jaap & Sankalp ─────────────────────────────────────────── */}
            <SectionLabel>{T('dash_jaap_section')}</SectionLabel>
            <View style={{ flexDirection: 'row', gap: 12, marginBottom: 12 }}>
                <StatCard icon={<Ionicons name="flame-outline" size={18} color={colors.primary} />} value={jaap.streak} label={T('dash_streak')} />
                <StatCard icon={<MaterialCommunityIcons name="meditation" size={20} color={colors.primary} />} value={jaap.totalJaapMonth} label={T('dash_total_jaap')} />
            </View>

            <TouchableOpacity onPress={() => navigation.navigate('Home', { screen: 'Sankalp' })} activeOpacity={0.8} style={{ marginBottom: 28 }}>
                <Surface>
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 14 }}>
                        <IconTile size={36}><Ionicons name="flag-outline" size={18} color={colors.primary} /></IconTile>
                        <View style={{ flex: 1, marginLeft: 12 }}>
                            <Text style={{ fontSize: 16, fontWeight: '700', color: colors.text }}>{T('dash_sankalp')}</Text>
                            <Text style={{ fontSize: 13, color: colors.textMuted }}>
                                {sankalp.active ? `${sankalp.daysCompleted} / ${sankalp.duration} ${T('dash_days')}` : T('dash_no_sankalp')}
                            </Text>
                        </View>
                        {sankalp.active
                            ? <Text style={{ fontSize: 16, fontWeight: '800', color: colors.primary }}>{Math.round(sankalpPercent)}%</Text>
                            : <Ionicons name="add-circle-outline" size={24} color={colors.primary} />}
                    </View>
                    <View style={{ height: 6, backgroundColor: colors.surfaceAlt, borderRadius: 3, overflow: 'hidden' }}>
                        <View style={{ height: 6, width: `${sankalpPercent}%`, backgroundColor: colors.primary, borderRadius: 3 }} />
                    </View>
                </Surface>
            </TouchableOpacity>

            {/* ── Recent jaap ────────────────────────────────────────────── */}
            <SectionLabel>{T('dash_journey')}</SectionLabel>
            <Surface padded={false}>
                {history.length > 0 ? (
                    history.slice(-7).reverse().map((entry, index, arr) => (
                        <View
                            key={entry.date}
                            style={{
                                flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14,
                                borderBottomWidth: index !== arr.length - 1 ? 1 : 0, borderBottomColor: colors.border,
                            }}
                        >
                            <View style={{ flex: 1 }}>
                                <Text style={{ fontSize: 15, fontWeight: '600', color: colors.text }}>
                                    {fromLocalDateKey(entry.date).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })}
                                </Text>
                                <Text style={{ fontSize: 13, color: colors.textMuted, marginTop: 1 }}>{T('dash_session')}</Text>
                            </View>
                            <Text style={{ fontSize: 15, fontWeight: '700', color: colors.success, fontVariant: ['tabular-nums'] }}>+{entry.count}</Text>
                        </View>
                    ))
                ) : (
                    <View style={{ padding: 32, alignItems: 'center' }}>
                        <Ionicons name="calendar-outline" size={28} color={colors.textMuted} />
                        <Text style={{ color: colors.textMuted, marginTop: 8, fontSize: 14 }}>{T('dash_empty')}</Text>
                    </View>
                )}
            </Surface>
        </Screen>
        <BannerAdBar compact />
        </View>
    );
};
