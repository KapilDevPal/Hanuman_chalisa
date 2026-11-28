import React, { useEffect, useState } from 'react';
import { Animated, Easing, View } from 'react-native';
import { FlowerKind, flowerDef } from '../../data/pujaItems';
import { FlowerHead, Petal } from './FlowerArt';

const COUNT = 24;

type Piece = { x: number; size: number; whole: boolean; color: number; fall: number; delay: number; spin: number; drift: number; v: Animated.Value };

const Burst: React.FC<{ kind: FlowerKind; width: number; height: number; onEnd: () => void }> = ({ kind, width, height, onEnd }) => {
    const def = flowerDef(kind);
    const pieces = useState<Piece[]>(() =>
        Array.from({ length: COUNT }, (_, i) => ({
            x: width * 0.12 + Math.random() * width * 0.76,
            size: 14 + Math.random() * 10,
            whole: i % 4 === 0,
            color: i,
            fall: 2200 + Math.random() * 900,
            delay: i * 65,
            spin: (Math.random() > 0.5 ? 1 : -1) * (180 + Math.random() * 360),
            drift: (Math.random() - 0.5) * 70,
            v: new Animated.Value(0),
        })),
    )[0];

    useEffect(() => {
        const anim = Animated.parallel(
            pieces.map(p =>
                Animated.timing(p.v, { toValue: 1, duration: p.fall, delay: p.delay, easing: Easing.in(Easing.quad), useNativeDriver: true }),
            ),
        );
        anim.start(() => onEnd());
        return () => anim.stop();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
        <>
            {pieces.map((p, i) => (
                <Animated.View
                    key={i}
                    style={{
                        position: 'absolute', left: p.x, top: -40,
                        opacity: p.v.interpolate({ inputRange: [0, 0.05, 0.85, 1], outputRange: [0, 1, 1, 0] }),
                        transform: [
                            { translateY: p.v.interpolate({ inputRange: [0, 1], outputRange: [0, height * 0.75] }) },
                            { translateX: p.v.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, p.drift, p.drift * 0.4] }) },
                            { rotate: p.v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${p.spin}deg`] }) },
                        ],
                    }}
                >
                    {p.whole ? <FlowerHead def={def} size={p.size + 10} /> : <Petal def={def} size={p.size} colorIndex={p.color} />}
                </Animated.View>
            ))}
        </>
    );
};

/** Flowers falling over the murti. Each new `trigger` value starts a shower of `kind`. */
export const FlowerRain: React.FC<{ trigger: number; kind: FlowerKind; width: number; height: number }> = ({ trigger, kind, width, height }) => {
    const [bursts, setBursts] = useState<{ id: number; kind: FlowerKind }[]>([]);

    useEffect(() => {
        if (trigger > 0) setBursts(b => [...b, { id: trigger, kind }]);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [trigger]);

    return (
        <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width, height, overflow: 'hidden' }}>
            {bursts.map(b => (
                <Burst key={b.id} kind={b.kind} width={width} height={height} onEnd={() => setBursts(x => x.filter(y => y.id !== b.id))} />
            ))}
        </View>
    );
};
