import React, { useEffect, useState } from 'react';
import { Animated, GestureResponderEvent, Pressable, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { tapHaptic } from './haptic';

/** Saffron round temple button: gold rim, gradient face, label chip, press spring and active pulse. */
export const RoundAction: React.FC<{
    icon: React.ReactNode;
    label: string;
    onPress: (e: GestureResponderEvent) => void;
    active?: boolean;
    strongHaptic?: boolean;
    size?: number;
    /** Shows a small swap badge; tapping it (or long-pressing the button) opens a chooser. */
    onChoose?: () => void;
}> = ({ icon, label, onPress, active, strongHaptic, size = 54, onChoose }) => {
    const press = useState(() => new Animated.Value(1))[0];
    const pulse = useState(() => new Animated.Value(0))[0];

    useEffect(() => {
        if (!active) {
            pulse.stopAnimation();
            pulse.setValue(0);
            return;
        }
        const loop = Animated.loop(Animated.timing(pulse, { toValue: 1, duration: 1100, useNativeDriver: true }));
        loop.start();
        return () => loop.stop();
    }, [active, pulse]);

    const handlePress = (e: GestureResponderEvent) => {
        tapHaptic(strongHaptic);
        press.setValue(0.86);
        Animated.spring(press, { toValue: 1, friction: 3, useNativeDriver: true }).start();
        onPress(e);
    };

    return (
        <Pressable
            onPress={handlePress}
            onLongPress={onChoose ? () => { tapHaptic(); onChoose(); } : undefined}
            style={{ alignItems: 'center', width: size + 30 }}
            accessibilityRole="button"
            accessibilityLabel={label}
        >
            <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
                {active && (
                    <Animated.View
                        style={{
                            position: 'absolute', width: size, height: size, borderRadius: size / 2,
                            borderWidth: 2.5, borderColor: '#FFD27A',
                            opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.95, 0] }),
                            transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.55] }) }],
                        }}
                    />
                )}
                <Animated.View
                    style={{
                        width: size, height: size, borderRadius: size / 2, transform: [{ scale: press }],
                        shadowColor: '#000', shadowOpacity: 0.4, shadowRadius: 6, shadowOffset: { width: 0, height: 3 }, elevation: 6,
                    }}
                >
                    <LinearGradient
                        colors={['#FFE7A3', '#C99331', '#8E6418']}
                        style={{ flex: 1, borderRadius: size / 2, padding: 2.5 }}
                    >
                        <LinearGradient
                            colors={active ? ['#FFC266', '#FF7A2E', '#D9461C'] : ['#FFA35C', '#F0662F', '#C8401B']}
                            start={{ x: 0.2, y: 0 }}
                            end={{ x: 0.8, y: 1 }}
                            style={{ flex: 1, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center' }}
                        >
                            {/* soft top highlight */}
                            <View style={{ position: 'absolute', top: 3, width: size * 0.55, height: size * 0.22, borderRadius: size, backgroundColor: 'rgba(255,255,255,0.22)' }} />
                            {icon}
                        </LinearGradient>
                    </LinearGradient>
                </Animated.View>
                {onChoose && (
                    <Pressable
                        onPress={() => { tapHaptic(); onChoose(); }}
                        hitSlop={8}
                        accessibilityLabel={`${label}: change`}
                        style={{
                            position: 'absolute', right: -6, top: -4, width: 22, height: 22, borderRadius: 11,
                            backgroundColor: '#FFF6E6', borderWidth: 1.5, borderColor: '#C99331', alignItems: 'center', justifyContent: 'center',
                        }}
                    >
                        <Ionicons name="swap-horizontal" size={12} color="#8E4A12" />
                    </Pressable>
                )}
            </View>
            <View style={{ marginTop: 5, backgroundColor: 'rgba(36,14,4,0.62)', borderRadius: 8, paddingHorizontal: 7, paddingVertical: 2, borderWidth: 0.5, borderColor: 'rgba(243,210,122,0.45)' }}>
                <Text numberOfLines={1} style={{ fontSize: 11.5, fontWeight: '800', color: '#FFF1D6', textAlign: 'center' }}>
                    {label}
                </Text>
            </View>
        </Pressable>
    );
};
