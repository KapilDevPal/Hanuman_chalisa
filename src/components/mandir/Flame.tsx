import React, { useEffect, useState } from 'react';
import { Animated, Easing, View } from 'react-native';

/** Small diya with a flickering flame. */
export const Flame: React.FC<{ size?: number }> = ({ size = 1 }) => {
    const v = useState(() => new Animated.Value(0))[0];

    useEffect(() => {
        const loop = Animated.loop(
            Animated.sequence([
                Animated.timing(v, { toValue: 1, duration: 260, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
                Animated.timing(v, { toValue: 0.35, duration: 180, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
                Animated.timing(v, { toValue: 0, duration: 130, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
            ]),
        );
        loop.start();
        return () => loop.stop();
    }, [v]);

    const scaleY = v.interpolate({ inputRange: [0, 1], outputRange: [1, 1.08] });
    const opacity = v.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1] });

    return (
        <View style={{ alignItems: 'center', transform: [{ scale: size }] }}>
            <Animated.View
                style={{
                    width: 12, height: 20, borderRadius: 6, borderTopLeftRadius: 1,
                    backgroundColor: '#FFB020', transform: [{ rotate: '45deg' }, { scaleY }], opacity,
                    marginBottom: -4, shadowColor: '#FFA000', shadowOpacity: 0.9, shadowRadius: 8,
                    alignItems: 'center', justifyContent: 'center',
                }}
            >
                <View style={{ width: 5, height: 9, borderRadius: 3, backgroundColor: '#FFF3B0' }} />
            </Animated.View>
            <View style={{ width: 26, height: 10, borderBottomLeftRadius: 13, borderBottomRightRadius: 13, backgroundColor: '#B5651D' }} />
        </View>
    );
};
