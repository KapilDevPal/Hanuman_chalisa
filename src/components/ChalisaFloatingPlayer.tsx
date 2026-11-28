import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, PanResponder, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { formatTime, useChalisaAudio } from '../context/ChalisaAudioContext';
import { useT } from '../hooks/useT';
import { tapHaptic } from './mandir/haptic';

const SIZE = 60;
const STROKE = 4;
const R = (SIZE - STROKE) / 2;
const CIRC = 2 * Math.PI * R;
const MARGIN = 14;

/**
 * Floating play/pause bubble for reading along. Tap to play/pause; drag it out of
 * the way and it snaps to the nearest side. A ring shows progress.
 * Place inside a container that ends above the banner ad.
 */
export const ChalisaFloatingPlayer: React.FC<{ width: number; height: number }> = ({ width, height }) => {
    const { colors } = useTheme();
    const { T } = useT();
    const { playing, position, duration, toggle } = useChalisaAudio();
    const pos = useState(() => new Animated.ValueXY({ x: 0, y: 0 }))[0];
    const pulse = useState(() => new Animated.Value(0))[0];
    const start = useRef({ x: 0, y: 0 });
    const placed = useRef(false);
    const toggleRef = useRef(toggle);
    toggleRef.current = toggle;
    const bounds = useRef({ width, height });
    bounds.current = { width, height };

    // Initial spot: bottom-right.
    useEffect(() => {
        if (!width || !height || placed.current) return;
        placed.current = true;
        pos.setValue({ x: width - SIZE - MARGIN, y: height - SIZE - MARGIN - 16 });
    }, [width, height, pos]);

    useEffect(() => {
        if (!playing) {
            pulse.stopAnimation();
            pulse.setValue(0);
            return;
        }
        const loop = Animated.loop(Animated.timing(pulse, { toValue: 1, duration: 1600, easing: Easing.out(Easing.quad), useNativeDriver: false }));
        loop.start();
        return () => loop.stop();
    }, [playing, pulse]);

    const responder = useState(() =>
        PanResponder.create({
            onStartShouldSetPanResponder: () => true,
            onPanResponderGrant: () => {
                start.current = { x: (pos.x as any)._value, y: (pos.y as any)._value };
            },
            onPanResponderMove: (_, g) => {
                pos.setValue({ x: start.current.x + g.dx, y: start.current.y + g.dy });
            },
            onPanResponderRelease: (_, g) => {
                const { width: w, height: h } = bounds.current;
                if (Math.abs(g.dx) < 6 && Math.abs(g.dy) < 6) {
                    pos.setValue(start.current);
                    tapHaptic();
                    toggleRef.current();
                    return;
                }
                const x = start.current.x + g.dx;
                const y = start.current.y + g.dy;
                const snapX = x + SIZE / 2 < w / 2 ? MARGIN : w - SIZE - MARGIN;
                const snapY = Math.max(MARGIN, Math.min(h - SIZE - MARGIN - 16, y));
                Animated.spring(pos, { toValue: { x: snapX, y: snapY }, friction: 7, useNativeDriver: false }).start();
            },
        }),
    )[0];

    if (!width || !height) return null;
    const pct = duration ? Math.min(1, position / duration) : 0;
    const started = playing || position > 0;

    return (
        <Animated.View
            {...responder.panHandlers}
            accessible
            accessibilityRole="button"
            accessibilityLabel={playing ? T('chalisa_audio_pause') : T('chalisa_audio_listen')}
            onAccessibilityTap={toggle}
            style={{ position: 'absolute', left: 0, top: 0, alignItems: 'center', transform: pos.getTranslateTransform() }}
        >
            <View style={{ width: SIZE, height: SIZE, alignItems: 'center', justifyContent: 'center' }}>
                {playing && (
                    <Animated.View
                        pointerEvents="none"
                        style={{
                            position: 'absolute', width: SIZE, height: SIZE, borderRadius: SIZE / 2, backgroundColor: colors.primary,
                            opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.35, 0] }),
                            transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.6] }) }],
                        }}
                    />
                )}
                <View
                    style={{
                        width: SIZE, height: SIZE, borderRadius: SIZE / 2, backgroundColor: colors.primary,
                        alignItems: 'center', justifyContent: 'center',
                        shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 8, shadowOffset: { width: 0, height: 4 }, elevation: 8,
                    }}
                >
                    <Svg width={SIZE} height={SIZE} style={{ position: 'absolute' }}>
                        <Circle cx={SIZE / 2} cy={SIZE / 2} r={R} stroke="rgba(255,255,255,0.3)" strokeWidth={STROKE} fill="none" />
                        <Circle
                            cx={SIZE / 2} cy={SIZE / 2} r={R} stroke="#FFFFFF" strokeWidth={STROKE} fill="none"
                            strokeDasharray={`${CIRC} ${CIRC}`} strokeDashoffset={CIRC * (1 - pct)} strokeLinecap="round"
                            transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
                        />
                    </Svg>
                    <Ionicons name={playing ? 'pause' : 'play'} size={24} color={colors.onPrimary} style={{ marginLeft: playing ? 0 : 3 }} />
                </View>
            </View>
            <View style={{ marginTop: 4, backgroundColor: colors.surface, borderRadius: 8, paddingHorizontal: 6, paddingVertical: 1, borderWidth: 1, borderColor: colors.border }}>
                <Text style={{ fontSize: 10.5, fontWeight: '800', color: colors.text, fontVariant: ['tabular-nums'] }}>
                    {started ? formatTime(position) : T('chalisa_audio_listen')}
                </Text>
            </View>
        </Animated.View>
    );
};
