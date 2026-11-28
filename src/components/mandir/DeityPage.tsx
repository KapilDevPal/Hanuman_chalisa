import React, { useEffect, useMemo, useState } from 'react';
import { Animated, Easing, Image, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Deity } from '../../data/deities';
import { SindoorStrokes, Stroke, toPath } from './SindoorStrokes';
import { murtiRect, Rect } from './templeLayout';
import { FlowerKind, flowerDef } from '../../data/pujaItems';
import { FlowerHead } from './FlowerArt';

export const MAX_FLOWERS = 12;

/** Pile arrangement (row by row, bottom up) for up to MAX_FLOWERS flowers. */
const PILE = [
    [-60, 0], [-36, 0], [36, 0], [60, 0], [-84, 0], [84, 0],
    [-48, -12], [48, -12], [-72, -12], [72, -12],
    [-60, -24], [60, -24],
];

/**
 * One swipe page: breathing halo and the murti standing on the garbhagriha
 * platform (the temple artwork is drawn behind the list), with parallax,
 * the devotee's sindoor and the flower pile at its feet.
 */
export const DeityPage: React.FC<{
    deity: Deity;
    index: number;
    width: number;
    height: number;
    box: Rect;
    scrollX: Animated.Value;
    aartiOn: boolean;
    flowers: FlowerKind[];
    strokes?: Stroke[];
}> = ({ deity, index, width, height, box, scrollX, aartiOn, flowers, strokes }) => {
    const breathe = useState(() => new Animated.Value(0))[0];
    const boost = useState(() => new Animated.Value(0))[0];
    const m = murtiRect(box, deity.image);
    const cx = box.x + m.x + m.w / 2;
    const cy = box.y + m.y + m.h * 0.45;

    useEffect(() => {
        const loop = Animated.loop(
            Animated.sequence([
                Animated.timing(breathe, { toValue: 1, duration: 2600, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
                Animated.timing(breathe, { toValue: 0, duration: 2600, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
            ]),
        );
        loop.start();
        return () => loop.stop();
    }, [breathe]);

    useEffect(() => {
        Animated.timing(boost, { toValue: aartiOn ? 1 : 0, duration: 600, useNativeDriver: true }).start();
    }, [aartiOn, boost]);

    const paths = useMemo(() => (strokes ?? []).map(toPath), [strokes]);

    const range = [(index - 1) * width, index * width, (index + 1) * width];
    const idolX = scrollX.interpolate({ inputRange: range, outputRange: [-width * 0.35, 0, width * 0.35], extrapolate: 'clamp' });
    const idolScale = scrollX.interpolate({ inputRange: range, outputRange: [0.8, 1, 0.8], extrapolate: 'clamp' });
    const idolOpacity = scrollX.interpolate({ inputRange: range, outputRange: [0, 1, 0], extrapolate: 'clamp' });

    const halo = Math.max(m.w, m.h) * 1.05;
    const haloOpacity = Animated.add(
        breathe.interpolate({ inputRange: [0, 1], outputRange: [0.12, 0.26] }),
        boost.interpolate({ inputRange: [0, 1], outputRange: [0, 0.35] }),
    );

    return (
        <View style={{ width, height }}>
            <Animated.View style={{ position: 'absolute', left: 0, top: 0, width, height, opacity: idolOpacity, transform: [{ translateX: idolX }, { scale: idolScale }] }}>
                {/* halo */}
                <Animated.View
                    style={{
                        position: 'absolute', left: cx - halo / 2, top: cy - halo / 2, width: halo, height: halo, borderRadius: halo / 2,
                        backgroundColor: deity.glow, opacity: haloOpacity,
                        transform: [{ scale: breathe.interpolate({ inputRange: [0, 1], outputRange: [0.95, 1.05] }) }],
                    }}
                />

                {/* murti */}
                <View style={{ position: 'absolute', left: box.x, top: box.y, width: box.w, height: box.h }}>
                    {deity.image ? (
                        <Image source={deity.image} style={{ position: 'absolute', left: m.x, top: m.y, width: m.w, height: m.h }} resizeMode="contain" />
                    ) : (
                        // Framed placeholder until a murti PNG is added for this form.
                        <View style={{ position: 'absolute', left: m.x, top: m.y, width: m.w, height: m.h, borderTopLeftRadius: m.w / 2, borderTopRightRadius: m.w / 2, borderRadius: 12, overflow: 'hidden', borderWidth: 4, borderColor: '#E9C46A' }}>
                            <LinearGradient colors={[deity.glow, deity.bg[0], deity.bg[1]]} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
                                <Text style={{ fontSize: Math.min(m.w, m.h) * 0.32, fontWeight: '900', color: '#FFF1C2', textShadowColor: 'rgba(122,31,43,0.8)', textShadowRadius: 8 }}>
                                    {deity.glyph}
                                </Text>
                                <Text style={{ marginTop: 8, fontSize: 22 }}>🚩</Text>
                            </LinearGradient>
                        </View>
                    )}

                    {/* sindoor applied by the devotee */}
                    {paths.length > 0 && (
                        <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0 }}>
                            <SindoorStrokes id={deity.id} paths={paths} width={box.w} height={box.h} area={m} mask={deity.mask} />
                        </View>
                    )}
                </View>

                {/* flower pile at the murti's feet */}
                {flowers.slice(-MAX_FLOWERS).map((kind, i) => (
                    <View key={i} style={{ position: 'absolute', left: width / 2 + PILE[i][0] - 12, top: box.y + box.h - 24 + PILE[i][1] }}>
                        <FlowerHead def={flowerDef(kind)} size={24} />
                    </View>
                ))}
            </Animated.View>
        </View>
    );
};
