import React, { useEffect, useState } from 'react';
import { Animated, Easing } from 'react-native';
import { ThaliKind } from '../../data/pujaItems';
import { THALI_SIZE, ThaliArt } from './ThaliArt';

export const AARTI_DURATION = 7500; // keep equal to assets/sounds/aarti.wav length
const TURNS = 3;
const SQUASH = 0.62; // ellipse: vertical radius = radius * SQUASH

/** The chosen aarti plate circling the murti (centre cx, cy) 3 times. */
export const AartiThali: React.FC<{
    running: boolean;
    kind: ThaliKind;
    cx: number;
    cy: number;
    radius: number;
    onDone: () => void;
}> = ({ running, kind, cx, cy, radius, onDone }) => {
    const p = useState(() => new Animated.Value(0))[0];

    useEffect(() => {
        if (!running) {
            p.stopAnimation();
            p.setValue(0);
            return;
        }
        p.setValue(0);
        const anim = Animated.timing(p, { toValue: 1, duration: AARTI_DURATION, easing: Easing.linear, useNativeDriver: true });
        anim.start(({ finished }) => { if (finished) onDone(); });
        return () => anim.stop();
        // onDone is intentionally excluded: restarting the orbit on every parent render would be wrong
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [running, p]);

    if (!running) return null;

    const { w, h } = THALI_SIZE[kind];
    const spin = p.interpolate({ inputRange: [0, 1], outputRange: ['90deg', `${90 + 360 * TURNS}deg`] });
    const counter = p.interpolate({ inputRange: [0, 1], outputRange: ['-90deg', `${-90 - 360 * TURNS}deg`] });
    const fade = p.interpolate({ inputRange: [0, 0.04, 0.96, 1], outputRange: [0, 1, 1, 0] });

    return (
        <Animated.View
            pointerEvents="none"
            style={{
                position: 'absolute', left: cx - w / 2, top: cy - h / 2, width: w, height: h, opacity: fade,
                // net effect: pure translation along an ellipse, plate stays upright & unsquashed
                transform: [{ scaleY: SQUASH }, { rotate: spin }, { translateX: radius }, { rotate: counter }, { scaleY: 1 / SQUASH }],
            }}
        >
            <ThaliArt kind={kind} />
        </Animated.View>
    );
};
