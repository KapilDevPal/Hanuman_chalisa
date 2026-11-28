import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Image, Platform, Pressable, ScrollView, Share as RNShare, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { useRoute } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import ViewShot from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';
import type ShareType from 'react-native-share';
import { useTheme } from '../context/ThemeContext';
import { useT } from '../hooks/useT';
import { GUTTER } from '../components/ui';
import { TEMPLE_BG } from '../components/mandir/templeLayout';
import { deities, pick } from '../data/deities';
import { getChalisaLanguage } from '../data/chalisaLanguages';
import { APP_LINK } from '../utils/share';
import { tapHaptic } from '../components/mandir/haptic';
import hiWisdom from '../../assets/data/hi/wisdom.json';
import enWisdom from '../../assets/data/en/wisdom.json';
import paWisdom from '../../assets/data/pa/wisdom.json';

const NAME_KEY = 'status_maker_name';
const MAX_TEXT = 160;

type Bg =
    | { id: string; kind: 'murti'; deity: string }
    | { id: string; kind: 'temple' }
    | { id: string; kind: 'gradient'; colors: [string, string, string] };

const BACKGROUNDS: Bg[] = [
    { id: 'salasar', kind: 'murti', deity: 'salasar' },
    { id: 'hanuman', kind: 'murti', deity: 'hanuman' },
    { id: 'panchmukhi', kind: 'murti', deity: 'panchmukhi' },
    { id: 'bal', kind: 'murti', deity: 'bal' },
    { id: 'temple', kind: 'temple' },
    { id: 'saffron', kind: 'gradient', colors: ['#FFB347', '#E8710A', '#8E2A0B'] },
    { id: 'maroon', kind: 'gradient', colors: ['#B3123E', '#6B0F2A', '#2B0711'] },
    { id: 'gold', kind: 'gradient', colors: ['#FFE7A3', '#E0A93B', '#7A4E0F'] },
];

/**
 * react-native-share is loaded only when sharing (never at app start), so a build that lacks
 * its native module can't crash on launch. Returns null if the native module is missing.
 */
const loadShare = (): typeof ShareType | null => {
    try {
        return require('react-native-share').default as typeof ShareType;
    } catch (error) {
        console.warn('[StatusMaker] react-native-share unavailable', error);
        return null;
    }
};

const deityById = (id: string) => deities.find(d => d.id === id) ?? null;

const dayOfYear = () => Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 0).getTime()) / 86400000);

/**
 * Make a 9:16 devotional status image (background + message + "from {name}") and share it,
 * together with the app's store link, to WhatsApp Status / Instagram / anywhere.
 */
export const StatusMakerScreen = () => {
    const route = useRoute<any>();
    const { colors } = useTheme();
    const { T, language } = useT();
    const { width } = useWindowDimensions();
    const shot = useRef<any>(null); // ViewShot instance (v6 typings expose only the component value)

    const presets = useMemo(() => {
        const chaupai = getChalisaLanguage(language === 'pa' ? 'pa' : language === 'en' ? 'en' : 'hi').data.chaupai;
        const quotes: any[] = language === 'hi' ? hiWisdom : language === 'pa' ? paWisdom : enWisdom;
        return [
            { id: 'jsr', label: T('status_p_jsr_label'), text: T('status_p_jsr') },
            { id: 'tue', label: T('status_p_tue_label'), text: T('status_p_tue') },
            { id: 'sat', label: T('status_p_sat_label'), text: T('status_p_sat') },
            { id: 'jayanti', label: T('status_p_jayanti_label'), text: T('status_p_jayanti') },
            { id: 'chaupai', label: T('status_p_chaupai_label'), text: chaupai[dayOfYear() % chaupai.length] },
            { id: 'wisdom', label: T('status_p_wisdom_label'), text: quotes[dayOfYear() % quotes.length]?.text ?? '' },
        ];
    }, [language, T]);

    const initialText: string | undefined = route.params?.text;
    const [bg, setBg] = useState<Bg>(BACKGROUNDS[0]);
    const [text, setText] = useState(initialText ?? '');
    const [presetId, setPresetId] = useState<string | null>(initialText ? null : 'jsr');
    const [name, setName] = useState('');
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        if (!initialText) setText(presets[0].text);
        AsyncStorage.getItem(NAME_KEY).then(n => { if (n) setName(n); }).catch(() => { });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const saveName = (n: string) => {
        setName(n);
        AsyncStorage.setItem(NAME_KEY, n).catch(() => { });
    };

    // Preview at screen size; captured at 1080 × 1920.
    const previewW = Math.min(width - GUTTER * 2, 340);
    const previewH = (previewW * 16) / 9;
    const s = previewW / 360; // scale for text/layout inside the card

    const share = async () => {
        if (!shot.current?.capture) return;
        tapHaptic(true);
        setBusy(true);
        try {
            const uri: string = await shot.current.capture();
            const fileUri = Platform.OS === 'android' && !uri.startsWith('file://') ? `file://${uri}` : uri;
            const message = `${text}\n\n${T('status_share_message')} ${APP_LINK}`;
            const Share = loadShare();
            if (Share) {
                // image + message + store link in one share
                await Share.open({ url: fileUri, type: 'image/jpeg', message, failOnCancel: false });
            } else if (await Sharing.isAvailableAsync()) {
                // fallback: image only
                await Sharing.shareAsync(fileUri, { mimeType: 'image/jpeg' });
            }
        } catch (error) {
            console.warn('[StatusMaker] share failed', error);
        } finally {
            setBusy(false);
        }
    };

    const shareLinkOnly = () => {
        tapHaptic();
        RNShare.share({ message: `${T('status_share_message')} ${APP_LINK}` }).catch(() => { });
    };

    const murti = bg.kind === 'murti' ? deityById(bg.deity) : null;

    return (
        <ScrollView style={{ flex: 1, backgroundColor: colors.background }} contentContainerStyle={{ padding: GUTTER, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
            {/* ── Preview (this exact view becomes the image) ───────────── */}
            <View style={{ alignItems: 'center', marginBottom: 16 }}>
                <ViewShot ref={shot} options={{ format: 'jpg', quality: 0.92, width: 1080, height: 1920, result: 'tmpfile' }}>
                    <View style={{ width: previewW, height: previewH, borderRadius: 16 * s, overflow: 'hidden', backgroundColor: '#2B1206' }}>
                        {bg.kind === 'gradient' ? (
                            <LinearGradient colors={bg.colors} style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
                        ) : (
                            <Image source={TEMPLE_BG} style={{ position: 'absolute', width: '100%', height: '100%' }} resizeMode="cover" />
                        )}
                        {murti?.image && (
                            <Image
                                source={murti.image}
                                style={{ position: 'absolute', left: previewW * 0.12, right: previewW * 0.12, top: previewH * 0.3, height: previewH * 0.5 }}
                                resizeMode="contain"
                            />
                        )}
                        {/* soft shade behind the message for legibility */}
                        <LinearGradient
                            colors={['rgba(20,6,2,0.72)', 'rgba(20,6,2,0.35)', 'transparent']}
                            style={{ position: 'absolute', left: 0, right: 0, top: 0, height: previewH * 0.42 }}
                        />
                        <LinearGradient
                            colors={['transparent', 'rgba(20,6,2,0.8)']}
                            style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: previewH * 0.22 }}
                        />

                        {/* message */}
                        <View style={{ position: 'absolute', left: 18 * s, right: 18 * s, top: 34 * s, alignItems: 'center' }}>
                            <Text style={{ fontSize: 13 * s, color: '#F3D27A', fontWeight: '800', letterSpacing: 2 * s }}>🚩 ॐ 🚩</Text>
                            <Text
                                style={{
                                    marginTop: 10 * s, fontSize: (text.length > 90 ? 19 : 24) * s, lineHeight: (text.length > 90 ? 28 : 34) * s,
                                    fontWeight: '900', color: '#FFF4D6', textAlign: 'center',
                                    textShadowColor: 'rgba(0,0,0,0.7)', textShadowRadius: 6 * s, textShadowOffset: { width: 0, height: 1 },
                                }}
                            >
                                {text || ' '}
                            </Text>
                        </View>

                        {/* from {name} + app mark */}
                        <View style={{ position: 'absolute', left: 16 * s, right: 16 * s, bottom: 16 * s, alignItems: 'center' }}>
                            {!!name.trim() && (
                                <Text style={{ fontSize: 16 * s, fontWeight: '800', color: '#FFE08A', textAlign: 'center', marginBottom: 10 * s }}>
                                    {T('status_from', { name: name.trim() })}
                                </Text>
                            )}
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 * s, backgroundColor: 'rgba(255,255,255,0.14)', borderRadius: 20 * s, paddingHorizontal: 12 * s, paddingVertical: 5 * s }}>
                                <Image source={require('../../assets/icon.png')} style={{ width: 18 * s, height: 18 * s, borderRadius: 4 * s }} />
                                <Text style={{ fontSize: 11 * s, fontWeight: '700', color: '#FFF4D6' }}>{T('status_app_mark')}</Text>
                            </View>
                        </View>
                    </View>
                </ViewShot>
            </View>

            {/* ── Share ─────────────────────────────────────────────────── */}
            <Pressable
                onPress={share}
                disabled={busy}
                accessibilityRole="button"
                style={({ pressed }) => ({
                    height: 52, borderRadius: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
                    backgroundColor: '#25A244', opacity: pressed || busy ? 0.8 : 1, marginBottom: 8,
                })}
            >
                {busy ? <ActivityIndicator color="#FFF" /> : <MaterialCommunityIcons name="whatsapp" size={22} color="#FFF" />}
                <Text style={{ fontSize: 16, fontWeight: '800', color: '#FFF' }}>{T('status_share')}</Text>
            </Pressable>
            <Pressable onPress={shareLinkOnly} hitSlop={8} style={{ alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 8, marginBottom: 18 }}>
                <Ionicons name="link" size={16} color={colors.primary} />
                <Text style={{ fontSize: 14, fontWeight: '700', color: colors.primary }}>{T('status_share_link')}</Text>
            </Pressable>

            {/* ── Background ────────────────────────────────────────────── */}
            <Text style={{ fontSize: 14, fontWeight: '800', color: colors.text, marginBottom: 8 }}>{T('status_background')}</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -GUTTER, marginBottom: 18 }} contentContainerStyle={{ paddingHorizontal: GUTTER, gap: 8 }}>
                {BACKGROUNDS.map(b => {
                    const active = b.id === bg.id;
                    const d = b.kind === 'murti' ? deityById(b.deity) : null;
                    return (
                        <Pressable
                            key={b.id}
                            onPress={() => { tapHaptic(); setBg(b); }}
                            accessibilityRole="button"
                            accessibilityLabel={d ? pick(d.short, language) : b.id}
                            style={{ width: 54, height: 96, borderRadius: 10, overflow: 'hidden', borderWidth: 2.5, borderColor: active ? colors.primary : 'transparent' }}
                        >
                            {b.kind === 'gradient'
                                ? <LinearGradient colors={b.colors} style={{ flex: 1 }} />
                                : <Image source={TEMPLE_BG} style={{ width: '100%', height: '100%' }} resizeMode="cover" />}
                            {d?.image && <Image source={d.image} style={{ position: 'absolute', left: 4, right: 4, top: 30, height: 50 }} resizeMode="contain" />}
                        </Pressable>
                    );
                })}
            </ScrollView>

            {/* ── Message ───────────────────────────────────────────────── */}
            <Text style={{ fontSize: 14, fontWeight: '800', color: colors.text, marginBottom: 8 }}>{T('status_message')}</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
                {presets.map(p => {
                    const active = p.id === presetId;
                    return (
                        <Pressable
                            key={p.id}
                            onPress={() => { tapHaptic(); setPresetId(p.id); setText(p.text); }}
                            style={{
                                paddingHorizontal: 12, paddingVertical: 7, borderRadius: 16, borderWidth: 1,
                                backgroundColor: active ? colors.primary : colors.surface, borderColor: active ? colors.primary : colors.border,
                            }}
                        >
                            <Text style={{ fontSize: 13, fontWeight: '700', color: active ? colors.onPrimary : colors.text }}>{p.label}</Text>
                        </Pressable>
                    );
                })}
            </View>
            <TextInput
                value={text}
                onChangeText={t => { setText(t.slice(0, MAX_TEXT)); setPresetId(null); }}
                placeholder={T('status_message_placeholder')}
                placeholderTextColor={colors.textMuted}
                multiline
                style={{
                    minHeight: 80, borderRadius: 14, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface,
                    color: colors.text, fontSize: 16, padding: 12, textAlignVertical: 'top', marginBottom: 4,
                }}
            />
            <Text style={{ alignSelf: 'flex-end', fontSize: 11, color: colors.textMuted, marginBottom: 14 }}>{text.length}/{MAX_TEXT}</Text>

            {/* ── Name ──────────────────────────────────────────────────── */}
            <Text style={{ fontSize: 14, fontWeight: '800', color: colors.text, marginBottom: 8 }}>{T('status_name')}</Text>
            <TextInput
                value={name}
                onChangeText={t => saveName(t.slice(0, 30))}
                placeholder={T('status_name_placeholder')}
                placeholderTextColor={colors.textMuted}
                style={{ height: 48, borderRadius: 14, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, color: colors.text, fontSize: 16, paddingHorizontal: 12 }}
            />
        </ScrollView>
    );
};
