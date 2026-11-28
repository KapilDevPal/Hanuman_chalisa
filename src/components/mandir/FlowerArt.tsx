import React from 'react';
import { View } from 'react-native';
import { FlowerDef } from '../../data/pujaItems';

/** A single drawn petal (teardrop) in the flower's colours. */
export const Petal: React.FC<{ def: FlowerDef; size?: number; colorIndex?: number }> = ({ def, size = 16, colorIndex = 0 }) => (
    <View
        style={{
            width: size * 0.7, height: size, borderTopLeftRadius: size * 0.35, borderTopRightRadius: size * 0.35,
            borderBottomLeftRadius: size * 0.5, borderBottomRightRadius: size * 0.05,
            backgroundColor: def.petals[colorIndex % def.petals.length], borderWidth: 1, borderColor: def.edge,
        }}
    />
);

/** A whole flower head: a ring of petals around a centre. */
export const FlowerHead: React.FC<{ def: FlowerDef; size?: number }> = ({ def, size = 26 }) => {
    const rings = def.id === 'gulab' ? [8, 5] : def.id === 'mogra' ? [6] : [10, 8];
    return (
        <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
            {rings.map((n, r) => {
                const radius = size * (r === 0 ? 0.3 : 0.17);
                const pw = size * (r === 0 ? 0.3 : 0.26);
                const ph = size * (r === 0 ? 0.42 : 0.3);
                return Array.from({ length: n }, (_, i) => {
                    const a = (360 / n) * i + r * 18;
                    return (
                        <View
                            key={`${r}_${i}`}
                            style={{
                                position: 'absolute', width: pw, height: ph, borderRadius: pw / 2,
                                backgroundColor: def.petals[(i + r) % def.petals.length], borderWidth: 0.75, borderColor: def.edge,
                                transform: [{ rotate: `${a}deg` }, { translateY: -radius }],
                            }}
                        />
                    );
                });
            })}
            <View style={{ width: size * 0.26, height: size * 0.26, borderRadius: size, backgroundColor: def.center }} />
        </View>
    );
};
