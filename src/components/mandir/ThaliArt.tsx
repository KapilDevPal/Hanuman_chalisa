import React from 'react';
import { Image, View } from 'react-native';
import { THALIS, ThaliKind } from '../../data/pujaItems';
import { Flame } from './Flame';

/** Footprint of each plate at scale 1 (width × height). */
export const THALI_SIZE: Record<ThaliKind, { w: number; h: number }> = {
    pooja: { w: 128, h: 64 },
    brass: { w: 84, h: 77 },
    silver: { w: 150, h: 54 }, // five-diya plate: 33 px of room above the art for the flames
};

/** Wick positions on assets/mandir/thali_five_diya.png, as fractions of its width / height. */
const FIVE_WICKS = [0.157, 0.311, 0.496, 0.679, 0.833];
const FIVE_ART_H = 150 * (160 / 720); // art height when 150 wide

/** The three aarti plates, drawn from the bundled artwork. */
export const ThaliArt: React.FC<{ kind: ThaliKind; scale?: number }> = ({ kind, scale = 1 }) => {
    const { w, h } = THALI_SIZE[kind];
    const img = THALIS.find(t => t.id === kind)!.image;

    if (kind === 'silver') {
        const top = (h - FIVE_ART_H) * scale;
        return (
            <View style={{ width: w * scale, height: h * scale }}>
                <Image source={img} style={{ position: 'absolute', left: 0, top, width: w * scale, height: FIVE_ART_H * scale }} resizeMode="contain" />
                {FIVE_WICKS.map((fx, i) => (
                    // flickering flame on each wick (the artwork's own flames were cut with its background)
                    <View key={i} style={{ position: 'absolute', left: fx * w * scale - 13, top: top - 22 * scale, transform: [{ scale: 0.62 * scale }] }}>
                        <Flame />
                    </View>
                ))}
            </View>
        );
    }

    if (kind === 'pooja') {
        return (
            <View style={{ width: w * scale, height: h * scale }}>
                <Image source={img} style={{ width: w * scale, height: h * scale }} resizeMode="contain" />
                {/* flame on the little diya bowl in the artwork */}
                <View style={{ position: 'absolute', left: w * scale * 0.66, top: h * scale * 0.42, transform: [{ scale: 0.7 * scale }] }}>
                    <Flame />
                </View>
            </View>
        );
    }

    // brass diya: the artwork has its own flame and glow
    return <Image source={img} style={{ width: w * scale, height: h * scale }} resizeMode="contain" />;
};
