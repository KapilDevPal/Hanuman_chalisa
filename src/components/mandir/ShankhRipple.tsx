import React, { useEffect, useState } from 'react';
import { Animated, Easing, View } from 'react-native';

const RINGS = 3;
const SIZE = 120;

/** Sound-wave rings spreading out from the idol. Increment `trigger` to play. */
export const ShankhRipple: React.FC<{ trigger: number; cx: number; cy: number }> = ({ trigger, cx, cy }) => {
    const rings = useState(() => Array.from({ length: RINGS }, () => new Animated.Value(0)))[0];

    useEffect(() => {
        if (trigger === 0) return;
        rings.forEach(r => r.setValue(0));
        const anim = Animated.stagger(
            380,
            rings.map(r => Animated.timing(r, { toValue: 1, duration: 1600, easing: Easing.out(Easing.quad), useNativeDriver: true })),
        );
        anim.start();
        return () => anim.stop();
    }, [trigger, rings]);

    return (
        <View pointerEvents="none" style={{ position: 'absolute', left: cx - SIZE / 2, top: cy - SIZE / 2, width: SIZE, height: SIZE }}>
            {rings.map((r, i) => (
                <Animated.View
                    key={i}
                    style={{
                        position: 'absolute', width: SIZE, height: SIZE, borderRadius: SIZE / 2,
                        borderWidth: 3, borderColor: '#FFE7B0',
                        opacity: r.interpolate({ inputRange: [0, 0.1, 1], outputRange: [0, 0.75, 0] }),
                        transform: [{ scale: r.interpolate({ inputRange: [0, 1], outputRange: [0.4, 2.6] }) }],
                    }}
                />
            ))}
        </View>
    );
};
