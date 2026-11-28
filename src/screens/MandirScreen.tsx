import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
    Alert, Animated, GestureResponderEvent, LayoutChangeEvent, NativeScrollEvent, NativeSyntheticEvent,
    Image, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions,
} from 'react-native';
import type { HostInstance, ScrollViewInstance } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { setStatusBarStyle } from 'expo-status-bar';
import { useTheme } from '../context/ThemeContext';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { deities, pick, todayInfo } from '../data/deities';
import { useMandirSounds } from '../hooks/useMandirSounds';
import { useT } from '../hooks/useT';
import { toLocalDateKey } from '../utils/date';
import { DeityPage, MAX_FLOWERS } from '../components/mandir/DeityPage';
import { PujaPicker } from '../components/mandir/PujaPicker';
import { FLOWERS, THALIS, priceOf, unlockKey } from '../data/pujaItems';
import type { FlowerKind, ThaliKind } from '../data/pujaItems';
import { EMPTY_STATS, MANDIR_STORAGE_KEY, MandirSaved, MandirStats, trimDays } from '../data/mandirStore';
import { TEMPLE_BG, murtiRect, templeLayout } from '../components/mandir/templeLayout';
import { SindoorCanvas } from '../components/mandir/SindoorCanvas';
import type { Stroke } from '../components/mandir/SindoorStrokes';
import { BellHotspot, BellHandle } from '../components/mandir/BellHotspot';
import { RoundAction } from '../components/mandir/RoundAction';
import { AartiThali } from '../components/mandir/AartiThali';
import { FlowerRain } from '../components/mandir/FlowerRain';
import { ShankhRipple } from '../components/mandir/ShankhRipple';
import { CoinPop, Pop } from '../components/mandir/CoinPop';
import { tapHaptic } from '../components/mandir/haptic';
import { BannerAdBar } from '../components/BannerAdBar';
import { DiyaIcon, ShankhIcon } from '../components/icons';
import { formatTime, useChalisaAudio } from '../context/ChalisaAudioContext';

const STORAGE_KEY = MANDIR_STORAGE_KEY;
const MAX_STROKES = 60; // per form, per day
type Saved = MandirSaved;
type Counter = 'aarti' | 'flowers' | 'shankh' | 'bells' | 'offerings' | 'sindoor';

export const MandirScreen = () => {
    const navigation = useNavigation<any>();
    const insets = useSafeAreaInsets();
    const { width } = useWindowDimensions();
    const { T, language } = useT();

    // ── persisted state ─────────────────────────────────────────────────────
    const [coins, setCoins] = useState(0);
    const [muted, setMuted] = useState(false);
    const [flowers, setFlowers] = useState<Record<string, FlowerKind[]>>({});
    const [flowerKind, setFlowerKind] = useState<FlowerKind>('genda');
    const [thaliKind, setThaliKind] = useState<ThaliKind>('pooja');
    const [picker, setPicker] = useState<null | 'flower' | 'thali'>(null);
    const [unlocked, setUnlocked] = useState<string[]>([]);
    const [stats, setStats] = useState<MandirStats>(EMPTY_STATS);
    const [sindoor, setSindoor] = useState<Record<string, Stroke[]>>({});
    const loaded = useRef(false);

    useEffect(() => {
        AsyncStorage.getItem(STORAGE_KEY).then(raw => {
            if (raw) {
                try {
                    const s: Saved = JSON.parse(raw);
                    setCoins(s.coins ?? 0);
                    setMuted(!!s.muted);
                    if (s.stats) setStats({ ...EMPTY_STATS, ...s.stats });
                    const owned = s.unlocked ?? [];
                    setUnlocked(owned);
                    const has = (mode: 'flower' | 'thali', id?: string) =>
                        !!id && (priceOf(mode, id) === 0 || owned.includes(unlockKey(mode, id)));
                    // a saved choice is only kept if it is free or was unlocked
                    if (has('flower', s.flowerKind)) setFlowerKind(s.flowerKind!);
                    if (has('thali', s.thaliKind)) setThaliKind(s.thaliKind!);
                    // the flower pile is fresh every day
                    // flowers and sindoor are fresh every day
                    if (s.flowersDate === toLocalDateKey()) {
                        // older versions stored a plain count per form
                        const f: Record<string, FlowerKind[]> = {};
                        Object.entries(s.flowers ?? {}).forEach(([k, v]) => {
                            f[k] = Array.isArray(v) ? v : Array.from({ length: v }, () => 'genda' as FlowerKind);
                        });
                        setFlowers(f);
                        setSindoor(s.sindoor ?? {});
                    }
                } catch {}
            }
            loaded.current = true;
        }).catch(() => { loaded.current = true; });
    }, []);

    useEffect(() => {
        if (!loaded.current) return;
        const s: Saved = { coins, muted, flowersDate: toLocalDateKey(), flowers, sindoor, flowerKind, thaliKind, unlocked, stats };
        AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(s)).catch(() => {});
    }, [coins, muted, flowers, sindoor, flowerKind, thaliKind, unlocked, stats]);

    // ── temple state ────────────────────────────────────────────────────────
    const [index, setIndex] = useState(0);
    const [aarti, setAarti] = useState(false);
    const [flowerTrigger, setFlowerTrigger] = useState(0);
    const [shankhTrigger, setShankhTrigger] = useState(0);
    const [stage, setStage] = useState({ w: width, h: 0 });
    const [pops, setPops] = useState<Pop[]>([]);
    const [toast, setToast] = useState('');
    const [lep, setLep] = useState(false);
    const lepStrokes = useRef(0);

    const sound = useMandirSounds(muted);
    const chalisa = useChalisaAudio();
    const deity = deities[index];

    const scrollX = useState(() => new Animated.Value(0))[0];
    const pillAnim = useState(() => new Animated.Value(1))[0];
    const coinBump = useState(() => new Animated.Value(1))[0];
    const wash = useState(() => new Animated.Value(0))[0];
    const toastAnim = useState(() => new Animated.Value(0))[0];

    const listRef = useRef<any>(null);
    const chipsRef = useRef<ScrollViewInstance>(null);
    const chipX = useRef<Record<number, number>>({});
    const leftBell = useRef<BellHandle>(null);
    const rightBell = useRef<BellHandle>(null);
    const rootRef = useRef<HostInstance>(null);
    const coinRef = useRef<HostInstance>(null);
    const rootOffset = useRef({ x: 0, y: 0 });
    const [coinTarget, setCoinTarget] = useState({ x: width - 56, y: insets.top + 24 });
    const popId = useRef(0);

    // Temple artwork fitted to the stage; the murti stands on its platform.
    const layout = templeLayout(stage.w, stage.h || 1);
    const box = layout.box;
    const murti = murtiRect(box, deity.image);
    const idolCx = box.x + murti.x + murti.w / 2;
    const idolCy = box.y + murti.y + murti.h * 0.45;
    const orbit = Math.min(150, width * 0.36, Math.max(murti.w * 0.62, 90));

    // Gold header needs dark status-bar icons, but only while this screen is focused
    // (tabs keep it mounted). Stop aarti when leaving the screen.
    const { colors } = useTheme();
    useFocusEffect(useCallback(() => {
        setStatusBarStyle('dark');
        return () => {
            setStatusBarStyle(colors.statusBar);
            setAarti(false);
            setLep(false);
            sound.stopAarti();
        };
    }, [sound, colors.statusBar]));

    useEffect(() => {
        Animated.timing(wash, { toValue: aarti ? 1 : 0, duration: 700, useNativeDriver: true }).start();
    }, [aarti, wash]);

    // ── helpers ─────────────────────────────────────────────────────────────
    const measureTargets = () => {
        rootRef.current?.measureInWindow((rx, ry) => {
            rootOffset.current = { x: rx, y: ry };
            coinRef.current?.measureInWindow((x, y, w, h) => {
                if (w) setCoinTarget({ x: x - rx + w / 2 - 30, y: y - ry + h / 2 - 16 });
            });
        });
    };

    /** Award punya for an action and count it for the Stats tab. */
    const earn = (n: number, what: Counter, e?: GestureResponderEvent) => {
        const x = e ? e.nativeEvent.pageX - rootOffset.current.x : width / 2;
        const y = e ? e.nativeEvent.pageY - rootOffset.current.y : insets.top + 100 + idolCy;
        setPops(p => [...p, { id: ++popId.current, x, y, n }]);
        setCoins(c => c + n);
        const today = toLocalDateKey();
        setStats(st => ({
            ...st,
            [what]: st[what] + 1,
            totalEarned: st.totalEarned + n,
            earnedByDay: trimDays({ ...st.earnedByDay, [today]: (st.earnedByDay[today] ?? 0) + n }),
        }));
    };

    const onPopDone = (id: number) => {
        setPops(p => p.filter(x => x.id !== id));
        coinBump.setValue(1.35);
        Animated.spring(coinBump, { toValue: 1, friction: 3, useNativeDriver: true }).start();
    };

    const showToast = (msg: string) => {
        setToast(msg);
        toastAnim.stopAnimation();
        toastAnim.setValue(0);
        Animated.sequence([
            Animated.timing(toastAnim, { toValue: 1, duration: 220, useNativeDriver: true }),
            Animated.delay(2200),
            Animated.timing(toastAnim, { toValue: 0, duration: 300, useNativeDriver: true }),
        ]).start();
    };

    const stopAarti = () => {
        setAarti(false);
        sound.stopAarti();
    };

    const goTo = (i: number) => {
        listRef.current?.scrollToOffset({ offset: i * stage.w, animated: true });
        onIndex(i);
    };

    const onIndex = (i: number) => {
        if (i === index) return;
        if (aarti) stopAarti();
        if (lep) finishLep();
        setIndex(i);
        pillAnim.setValue(0);
        Animated.spring(pillAnim, { toValue: 1, friction: 6, useNativeDriver: true }).start();
        const cx = chipX.current[i];
        if (cx !== undefined) chipsRef.current?.scrollTo({ x: Math.max(0, cx - 40), animated: true });
    };

    const onMomentumEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
        const i = Math.round(e.nativeEvent.contentOffset.x / stage.w);
        onIndex(Math.max(0, Math.min(deities.length - 1, i)));
    };

    // ── actions ─────────────────────────────────────────────────────────────
    const ringBell = (side: 'l' | 'r', e: GestureResponderEvent) => {
        tapHaptic();
        (side === 'l' ? leftBell : rightBell).current?.ring();
        sound.bell();
        earn(1, 'bells', e);
    };

    const toggleAarti = () => {
        if (aarti) return stopAarti();
        setAarti(true);
        sound.aarti();
        leftBell.current?.ring();
        setTimeout(() => rightBell.current?.ring(), 180);
    };

    const onAartiDone = () => {
        setAarti(false);
        earn(5, 'aarti');
    };

    const offerFlowers = (e: GestureResponderEvent) => {
        setFlowerTrigger(t => t + 1);
        setTimeout(() => {
            setFlowers(f => ({ ...f, [deity.id]: [...(f[deity.id] ?? []), flowerKind].slice(-MAX_FLOWERS) }));
        }, 1800);
        earn(1, 'flowers', e);
    };

    const blowShankh = (e: GestureResponderEvent) => {
        setShankhTrigger(t => t + 1);
        sound.shankh();
        earn(2, 'shankh', e);
    };

    const startLep = () => {
        lepStrokes.current = 0;
        setLep(true);
    };

    const addStroke = (st: Stroke) => {
        lepStrokes.current += 1;
        setSindoor(prev => {
            const list = [...(prev[deity.id] ?? []), st];
            return { ...prev, [deity.id]: list.slice(-MAX_STROKES) };
        });
    };

    const finishLep = () => {
        setLep(false);
        if (lepStrokes.current > 0) {
            tapHaptic(true);
            sound.bell();
            leftBell.current?.ring();
            earn(3, 'sindoor');
            showToast(T('mandir_sindoor_done'));
        }
        lepStrokes.current = 0;
    };

    const clearSindoor = () => {
        tapHaptic();
        setSindoor(prev => ({ ...prev, [deity.id]: [] }));
    };

    /** Choose a flower / plate; locked ones are bought with punya. Returns true to close the sheet. */
    const selectItem = (mode: 'flower' | 'thali', id: string): boolean => {
        const key = unlockKey(mode, id);
        const price = priceOf(mode, id);
        const item = (mode === 'flower' ? FLOWERS : THALIS).find(i => i.id === id)!;
        const name = pick(item.label, language);
        const apply = () => {
            if (mode === 'flower') setFlowerKind(id as FlowerKind);
            else {
                if (aarti) stopAarti();
                setThaliKind(id as ThaliKind);
            }
        };
        if (price === 0 || unlocked.includes(key)) {
            apply();
            return true;
        }
        if (coins < price) {
            Alert.alert(T('mandir_need_title'), T('mandir_need_msg', { name, n: price - coins }));
            return false;
        }
        Alert.alert(T('mandir_unlock_title'), T('mandir_unlock_msg', { name, n: price }), [
            { text: T('mandir_cancel'), style: 'cancel' },
            {
                text: T('mandir_unlock_btn'),
                onPress: () => {
                    setCoins(c => c - price);
                    setUnlocked(u => (u.includes(key) ? u : [...u, key]));
                    apply();
                    setPicker(null);
                    tapHaptic(true);
                    sound.bell();
                    showToast(T('mandir_unlocked', { name }));
                },
            },
        ]);
        return false;
    };

    const showPanchang = () => {
        const { weekday, isHanumanDay } = todayInfo(language);
        showToast(`॥ ${weekday} ॥${isHanumanDay ? `\n${T('mandir_special_day')}` : ''}`);
    };

    return (
        <View ref={rootRef} style={s.root} onLayout={measureTargets}>

            {/* ── Top bar ───────────────────────────────────────────────── */}
            <LinearGradient colors={['#FBE1A0', '#E9BE5E', '#D8A94A']} style={[s.topBar, { paddingTop: insets.top + 6 }]}>
                <Pressable onPress={() => navigation.navigate('HomeOverview')} hitSlop={10} style={s.sadhanaBtn} accessibilityLabel={T('home_overview')}>
                    <MaterialCommunityIcons name="view-grid-outline" size={18} color="#5A2A08" />
                    <Text style={s.sadhanaText}>{T('mandir_sadhana')}</Text>
                </Pressable>
                <View style={{ flex: 1, alignItems: 'center' }}>
                    <Animated.View
                        style={[s.namePill, {
                            opacity: pillAnim,
                            transform: [{ translateY: pillAnim.interpolate({ inputRange: [0, 1], outputRange: [-8, 0] }) }],
                        }]}
                    >
                        <Text style={s.nameText} numberOfLines={1}>{pick(deity.name, language)}</Text>
                    </Animated.View>
                </View>
                <Pressable onPress={() => navigation.navigate('StatusMaker')} hitSlop={10} style={s.circleBtn} accessibilityLabel={T('status_title')}>
                    <MaterialCommunityIcons name="share-variant" size={19} color="#5A2A08" />
                </Pressable>
                <Pressable onPress={() => setMuted(m => !m)} hitSlop={10} style={s.circleBtn} accessibilityLabel={muted ? 'Unmute' : 'Mute'}>
                    <Ionicons name={muted ? 'volume-mute' : 'volume-high'} size={20} color="#5A2A08" />
                </Pressable>
                <Animated.View ref={coinRef} style={[s.coinPill, { transform: [{ scale: coinBump }] }]} onLayout={measureTargets}>
                    <MaterialCommunityIcons name="hand-coin" size={15} color="#FFD27A" />
                    <Text style={s.coinText}>{coins}</Text>
                    <Text style={s.coinLabel}>{T('mandir_punya')}</Text>
                </Animated.View>
            </LinearGradient>

            {/* ── Chips ─────────────────────────────────────────────────── */}
            <View style={s.chipsBar}>
                <ScrollView ref={chipsRef} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 10, gap: 8 }}>
                    {deities.map((d, i) => (
                        <Pressable
                            key={d.id}
                            onLayout={e => { chipX.current[i] = e.nativeEvent.layout.x; }}
                            onPress={() => { tapHaptic(); goTo(i); }}
                            style={[s.chip, i === index && s.chipActive]}
                        >
                            <Text style={[s.chipText, i === index && { color: '#FFF' }]}>{pick(d.short, language)}</Text>
                        </Pressable>
                    ))}
                </ScrollView>
            </View>

            {/* ── Stage ─────────────────────────────────────────────────── */}
            <View style={{ flex: 1, overflow: 'hidden' }} onLayout={(e: LayoutChangeEvent) => setStage({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
                {stage.h > 0 && (
                    <>
                        {/* garbhagriha artwork */}
                        <Image source={TEMPLE_BG} style={{ position: 'absolute', ...layout.bg }} resizeMode="stretch" />
                        <Animated.FlatList
                            ref={listRef}
                            data={deities}
                            keyExtractor={d => d.id}
                            horizontal
                            pagingEnabled
                            scrollEnabled={!lep}
                            extraData={sindoor}
                            bounces={false}
                            showsHorizontalScrollIndicator={false}
                            getItemLayout={(_, i) => ({ length: stage.w, offset: stage.w * i, index: i })}
                            onScroll={Animated.event([{ nativeEvent: { contentOffset: { x: scrollX } } }], { useNativeDriver: true })}
                            scrollEventThrottle={16}
                            onMomentumScrollEnd={onMomentumEnd}
                            renderItem={({ item, index: i }) => (
                                <DeityPage
                                    deity={item}
                                    index={i}
                                    width={stage.w}
                                    height={stage.h}
                                    box={box}
                                    scrollX={scrollX}
                                    aartiOn={aarti && i === index}
                                    flowers={flowers[item.id] ?? []}
                                    strokes={sindoor[item.id]}
                                />
                            )}
                        />

                        {/* warm aarti wash */}
                        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: '#FF9A2E', opacity: wash.interpolate({ inputRange: [0, 1], outputRange: [0, 0.16] }) }]} />

                        <FlowerRain trigger={flowerTrigger} kind={flowerKind} width={stage.w} height={stage.h} />
                        <ShankhRipple trigger={shankhTrigger} cx={idolCx} cy={idolCy} />
                        <AartiThali running={aarti} kind={thaliKind} cx={idolCx} cy={idolCy} radius={orbit} onDone={onAartiDone} />

                        {/* bells */}
                        <BellHotspot ref={leftBell} rect={layout.bells[0]} onPress={e => ringBell('l', e)} />
                        <BellHotspot ref={rightBell} rect={layout.bells[1]} onPress={e => ringBell('r', e)} />

                        {/* left actions */}
                        <View style={[s.column, { left: 0, top: stage.h * 0.2 }]} pointerEvents="box-none">
                            <RoundAction icon={<DiyaIcon size={30} color="#FFFFFF" flameColor="#FFE08A" />} label={T('mandir_aarti')} active={aarti} onPress={toggleAarti} onChoose={() => setPicker('thali')} />
                            <RoundAction icon={<MaterialCommunityIcons name="flower" size={26} color="#FFFFFF" />} label={T('mandir_flowers')} onPress={offerFlowers} onChoose={() => setPicker('flower')} />
                            <RoundAction icon={<ShankhIcon size={28} />} label={T('mandir_shankh')} onPress={blowShankh} />
                            <RoundAction icon={<MaterialCommunityIcons name="calendar-month" size={24} color="#FFFFFF" />} label={T('mandir_panchang')} onPress={showPanchang} />
                        </View>

                        {/* right actions */}
                        <View style={[s.column, { right: 0, top: stage.h * 0.2 }]} pointerEvents="box-none">
                            <RoundAction icon={<MaterialCommunityIcons name="hand-pointing-up" size={26} color="#FFFFFF" />} label={T('mandir_sindoor')} active={lep} onPress={() => (lep ? finishLep() : startLep())} />
                            <RoundAction icon={<MaterialCommunityIcons name={deity.offering.icon} size={26} color="#FFFFFF" />} label={pick(deity.offering.label, language)} strongHaptic onPress={e => earn(3, 'offerings', e)} />
                            <RoundAction icon={<MaterialCommunityIcons name="music-note" size={26} color="#FFFFFF" />} label={T('mandir_bhajan')} onPress={() => navigation.navigate('Library')} />
                        </View>

                        {/* sindoor mode: touch layer over the idol + hint bar */}
                        {lep && (
                            <>
                                <SindoorCanvas key={deity.id} x={box.x} y={box.y} w={box.w} h={box.h} area={murti} mask={deity.mask} onStroke={addStroke} />
                                <View style={s.lepBar}>
                                    <Text style={s.lepText} numberOfLines={2}>{T('mandir_sindoor_hint')}</Text>
                                    <Pressable onPress={clearSindoor} hitSlop={8} style={s.lepIconBtn} accessibilityLabel={T('mandir_sindoor_clear')}>
                                        <MaterialCommunityIcons name="eraser" size={18} color="#5A2A08" />
                                    </Pressable>
                                    <Pressable onPress={finishLep} hitSlop={8} style={s.lepDone} accessibilityRole="button">
                                        <MaterialCommunityIcons name="check-bold" size={16} color="#FFF" />
                                        <Text style={s.lepDoneText}>{T('mandir_sindoor_finish')}</Text>
                                    </Pressable>
                                </View>
                            </>
                        )}

                        {/* compact chalisa player between two diyas */}
                        <View style={s.bottom} pointerEvents="box-none">
                            <View style={s.player}>
                                <Pressable
                                    onPress={() => { tapHaptic(); chalisa.toggle(); }}
                                    style={s.playBtn}
                                    hitSlop={6}
                                    accessibilityRole="button"
                                    accessibilityLabel={chalisa.playing ? T('chalisa_audio_pause') : T('chalisa_audio_listen')}
                                >
                                    <Ionicons name={chalisa.playing ? 'pause' : 'play'} size={16} color="#FFF" style={{ marginLeft: chalisa.playing ? 0 : 2 }} />
                                </Pressable>
                                <Pressable style={{ flex: 1 }} onPress={() => { tapHaptic(); chalisa.toggle(); }}>
                                    <Text style={s.playerText} numberOfLines={1}>
                                        {pick(deity.chalisa, language)}
                                        {(chalisa.playing || chalisa.position > 0) && (
                                            <Text style={s.playerTime}>{'  '}{formatTime(chalisa.position)}</Text>
                                        )}
                                    </Text>
                                    <View style={s.playerTrack}>
                                        <View style={[s.playerFill, { width: `${chalisa.duration ? (chalisa.position / chalisa.duration) * 100 : 0}%` }]} />
                                    </View>
                                </Pressable>
                                <Pressable
                                    onPress={() => navigation.navigate('Chalisa')}
                                    style={s.readBtn}
                                    hitSlop={6}
                                    accessibilityRole="button"
                                    accessibilityLabel={T('home_read_chalisa')}
                                >
                                    <MaterialCommunityIcons name="book-open-variant" size={16} color="#A8174A" />
                                </Pressable>
                            </View>
                        </View>
                    </>
                )}
            </View>

            {/* Banner sits below the temple, away from the puja buttons (avoids accidental taps) */}
            <BannerAdBar compact />

            {/* ── flower / thali choosers ───────────────────────────────── */}
            <PujaPicker
                visible={picker !== null}
                mode={picker ?? 'flower'}
                value={picker === 'thali' ? thaliKind : flowerKind}
                unlocked={unlocked}
                balance={coins}
                title={picker === 'thali' ? T('mandir_pick_thali') : T('mandir_pick_flower')}
                balanceLabel={T('mandir_punya')}
                language={language}
                onSelect={id => selectItem(picker ?? 'flower', id)}
                onClose={() => setPicker(null)}
            />

            {/* ── coin pops + toast ─────────────────────────────────────── */}
            <View pointerEvents="none" style={StyleSheet.absoluteFill}>
                {pops.map(p => <CoinPop key={p.id} pop={p} target={coinTarget} label={T('mandir_punya')} onDone={onPopDone} />)}
            </View>
            {!!toast && (
                <Animated.View
                    pointerEvents="none"
                    style={[s.toast, { top: insets.top + 110, opacity: toastAnim, transform: [{ translateY: toastAnim.interpolate({ inputRange: [0, 1], outputRange: [-10, 0] }) }] }]}
                >
                    <Text style={s.toastText}>{toast}</Text>
                </Animated.View>
            )}
        </View>
    );
};

const s = StyleSheet.create({
    root: { flex: 1, backgroundColor: '#2B1206' },
    topBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingBottom: 10, gap: 8 },
    circleBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.45)', alignItems: 'center', justifyContent: 'center' },
    namePill: { backgroundColor: '#7A1F2B', paddingHorizontal: 16, paddingVertical: 7, borderRadius: 20, borderWidth: 2, borderColor: '#F3D27A', maxWidth: '100%', shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 4, elevation: 3 },
    nameText: { color: '#FFF4D6', fontWeight: '800', fontSize: 16 },
    coinPill: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#5A2A08', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 16, borderWidth: 1, borderColor: '#F5B53D' },
    coinText: { color: '#FFE08A', fontWeight: '800', fontSize: 14, fontVariant: ['tabular-nums'] },
    coinLabel: { color: '#FFE08A', fontWeight: '700', fontSize: 11, opacity: 0.85 },
    chipsBar: { backgroundColor: '#FFF4DC', paddingVertical: 8, borderBottomWidth: 2, borderBottomColor: '#C99331' },
    chip: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 16, borderWidth: 1, borderColor: '#E3C08A', backgroundColor: '#FFFFFF' },
    chipActive: { backgroundColor: '#A8174A', borderColor: '#A8174A' },
    chipText: { color: '#7A1F2B', fontWeight: '700', fontSize: 13 },
    column: { position: 'absolute', gap: 10 },
    bottom: { position: 'absolute', left: 0, right: 0, bottom: 10, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: 8 },
    lepBar: { position: 'absolute', left: 12, right: 12, top: 48, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: 'rgba(255,246,228,0.96)', borderRadius: 16, paddingVertical: 8, paddingLeft: 14, paddingRight: 8, borderWidth: 1.5, borderColor: '#E9C46A', elevation: 6, shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 6 },
    lepText: { flex: 1, color: '#5A1A0A', fontWeight: '800', fontSize: 13 },
    lepIconBtn: { width: 34, height: 34, borderRadius: 17, backgroundColor: '#F6E3BD', alignItems: 'center', justifyContent: 'center' },
    lepDone: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#C8261A', borderRadius: 17, height: 34, paddingHorizontal: 12 },
    lepDoneText: { color: '#FFF', fontWeight: '800', fontSize: 13 },
    player: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: 'rgba(255,248,236,0.96)', borderWidth: 1.5, borderColor: '#E9C46A', borderRadius: 24, paddingHorizontal: 4, paddingVertical: 4, width: '64%', maxWidth: 300, shadowColor: '#000', shadowOpacity: 0.35, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 6 },
    playerText: { color: '#5A1A0A', fontWeight: '800', fontSize: 13 },
    playerTrack: { height: 3, borderRadius: 2, backgroundColor: '#F1DFC0', marginTop: 4, overflow: 'hidden' },
    playerFill: { height: 3, backgroundColor: '#F0532A' },
    playerTime: { color: '#8A5A3A', fontSize: 11, fontWeight: '600', fontVariant: ['tabular-nums'] },
    playBtn: { width: 34, height: 34, borderRadius: 17, backgroundColor: '#F0532A', alignItems: 'center', justifyContent: 'center' },
    readBtn: { width: 30, height: 30, borderRadius: 15, backgroundColor: '#FCE4EC', alignItems: 'center', justifyContent: 'center' },
    sadhanaBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 34, paddingHorizontal: 10, borderRadius: 17, backgroundColor: 'rgba(255,255,255,0.5)' },
    sadhanaText: { color: '#5A2A08', fontWeight: '800', fontSize: 12 },
    toast: { position: 'absolute', alignSelf: 'center', backgroundColor: 'rgba(43,18,6,0.92)', borderRadius: 14, paddingHorizontal: 18, paddingVertical: 10, borderWidth: 1, borderColor: '#F5B53D' },
    toastText: { color: '#FFE7B0', fontWeight: '700', fontSize: 15, textAlign: 'center' },
});
