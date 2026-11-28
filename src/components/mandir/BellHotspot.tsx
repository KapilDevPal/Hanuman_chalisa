import React, { forwardRef, useCallback, useImperativeHandle, useState } from 'react';
import { Animated, Easing, GestureResponderEvent, Pressable, View } from 'react-native';
import { Rect } from './templeLayout';

export type BellHandle = { ring: () => void };

/**
 * Tap area over a bell painted in the temple artwork. Ringing shows a golden
 * glow and sound-wave arcs coming off the bell.
 */
export const BellHotspot = forwardRef<BellHandle, { rect: Rect; onPress: (e: GestureResponderEvent) => void }>(
    ({ rect, onPress }, ref) => {
        const glow = useState(() => new Animated.Value(0))[0];
        const waves = useState(() => [new Animated.Value(0), new Animated.Value(0)])[0];

        const ring = useCallback(() => {
            glow.stopAnimation();
            glow.setValue(0);
            Animated.sequence([
                Animated.timing(glow, { toValue: 1, duration: 120, useNativeDriver: true }),
                Animated.timing(glow, { toValue: 0, duration: 1400, easing: Easing.out(Easing.quad), useNativeDriver: true }),
            ]).start();
            waves.forEach(w => w.setValue(0));
            Animated.stagger(
                260,
                waves.map(w => Animated.timing(w, { toValue: 1, duration: 1100, easing: Easing.out(Easing.quad), useNativeDriver: true })),
            ).start();
        }, [glow, waves]);

        useImperativeHandle(ref, () => ({ ring }), [ring]);

        const size = Math.max(rect.w, rect.h);
        const cx = rect.w / 2;
        const cy = rect.h * 0.62; // bell body, below the chain

        return (
            <Pressable
                onPress={onPress}
                hitSlop={14}
                accessibilityRole="button"
                accessibilityLabel="Bell"
                style={{ position: 'absolute', left: rect.x, top: rect.y, width: rect.w, height: rect.h }}
            >
                <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: rect.w, height: rect.h }}>
                    <Animated.View
                        style={{
                            position: 'absolute', left: cx - size * 0.6, top: cy - size * 0.6, width: size * 1.2, height: size * 1.2,
                            borderRadius: size, backgroundColor: '#FFF1B8',
                            opacity: glow.interpolate({ inputRange: [0, 1], outputRange: [0, 0.55] }),
                            transform: [{ scale: glow.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1.1] }) }],
                        }}
                    />
                    {waves.map((w, i) => (
                        <Animated.View
                            key={i}
                            style={{
                                position: 'absolute', left: cx - size / 2, top: cy - size / 2, width: size, height: size,
                                borderRadius: size / 2, borderWidth: 2.5, borderColor: '#FFE7A3',
                                opacity: w.interpolate({ inputRange: [0, 0.1, 1], outputRange: [0, 0.9, 0] }),
                                transform: [{ scale: w.interpolate({ inputRange: [0, 1], outputRange: [0.6, 2.1] }) }],
                            }}
                        />
                    ))}
                </View>
            </Pressable>
        );
    },
);
