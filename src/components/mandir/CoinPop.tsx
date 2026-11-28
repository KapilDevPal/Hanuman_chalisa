import React, { useEffect, useState } from 'react';
import { Animated, Easing, Text } from 'react-native';

export type Pop = { id: number; x: number; y: number; n: number };

/** "+N 🪙" bubble that flies from the tap point to the coin counter. */
export const CoinPop: React.FC<{ pop: Pop; target: { x: number; y: number }; label: string; onDone: (id: number) => void }> = ({ pop, target, label, onDone }) => {
    const v = useState(() => new Animated.Value(0))[0];

    useEffect(() => {
        const anim = Animated.timing(v, { toValue: 1, duration: 900, easing: Easing.inOut(Easing.cubic), useNativeDriver: true });
        anim.start(() => onDone(pop.id));
        return () => anim.stop();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const dx = target.x - pop.x;
    const dy = target.y - pop.y;

    return (
        <Animated.View
            pointerEvents="none"
            style={{
                position: 'absolute', left: pop.x - 30, top: pop.y - 16,
                backgroundColor: 'rgba(43,18,6,0.85)', borderRadius: 14, paddingHorizontal: 10, paddingVertical: 4,
                borderWidth: 1, borderColor: '#F5B53D',
                opacity: v.interpolate({ inputRange: [0, 0.1, 0.85, 1], outputRange: [0, 1, 1, 0] }),
                transform: [
                    // rise a little first, then arc to the counter
                    { translateX: v.interpolate({ inputRange: [0, 0.25, 1], outputRange: [0, 0, dx] }) },
                    { translateY: v.interpolate({ inputRange: [0, 0.25, 1], outputRange: [0, -36, dy] }) },
                    { scale: v.interpolate({ inputRange: [0, 0.15, 0.25, 1], outputRange: [0.6, 1.15, 1, 0.55] }) },
                ],
            }}
        >
            <Text style={{ color: '#FFE08A', fontWeight: '800', fontSize: 15 }}>+{pop.n} {label}</Text>
        </Animated.View>
    );
};
