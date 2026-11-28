import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, ImageSourcePropType, PanResponder, Text, View } from 'react-native';
import type { HostInstance } from 'react-native';
import { SindoorStrokes, Stroke, toPath } from './SindoorStrokes';
import type { Rect } from './templeLayout';
import { tapHaptic } from './haptic';

const MAX_POINTS = 400; // per stroke

/**
 * Touch layer over the idol: drag a finger to apply sindoor. A hand follows the
 * finger. Finished strokes are handed to `onStroke` and drawn by DeityPage.
 */
export const SindoorCanvas: React.FC<{
    x: number;
    y: number;
    w: number;
    h: number;
    /** murti rect inside the box; the hand hint and frame follow it */
    area: Rect;
    mask?: ImageSourcePropType;
    onStroke: (s: Stroke) => void;
}> = ({ x, y, w, h, area, mask, onStroke }) => {
    const ref = useRef<HostInstance>(null);
    const origin = useRef({ x: 0, y: 0 });
    const current = useRef<Stroke>([]);
    const [live, setLive] = useState('');
    const [touched, setTouched] = useState(false);
    const hand = useState(() => new Animated.ValueXY({ x: area.x + area.w / 2, y: area.y + area.h * 0.4 }))[0];
    const bob = useState(() => new Animated.Value(0))[0];
    const onStrokeRef = useRef(onStroke);
    onStrokeRef.current = onStroke;

    // Idle hint: the hand gently strokes up and down until the first touch.
    useEffect(() => {
        if (touched) return;
        const loop = Animated.loop(
            Animated.sequence([
                Animated.timing(bob, { toValue: 1, duration: 700, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
                Animated.timing(bob, { toValue: 0, duration: 700, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
            ]),
        );
        loop.start();
        return () => loop.stop();
    }, [touched, bob]);

    const measure = () => ref.current?.measureInWindow((px, py) => { origin.current = { x: px, y: py }; });

    const add = (pageX: number, pageY: number) => {
        const px = Math.max(0, Math.min(w, pageX - origin.current.x));
        const py = Math.max(0, Math.min(h, pageY - origin.current.y));
        hand.setValue({ x: px, y: py });
        const pts = current.current;
        const n = pts.length;
        if (n >= 2) {
            const dx = px - pts[n - 2];
            const dy = py - pts[n - 1];
            if (dx * dx + dy * dy < 9) return;
        }
        if (n / 2 >= MAX_POINTS) return;
        pts.push(px, py);
        setLive(toPath(pts));
    };

    const finish = () => {
        if (current.current.length >= 2) onStrokeRef.current(current.current);
        current.current = [];
        setLive('');
    };

    const responder = useState(() =>
        PanResponder.create({
            onStartShouldSetPanResponder: () => true,
            onMoveShouldSetPanResponder: () => true,
            onPanResponderTerminationRequest: () => false,
            onPanResponderGrant: e => {
                setTouched(true);
                tapHaptic();
                current.current = [];
                add(e.nativeEvent.pageX, e.nativeEvent.pageY);
            },
            onPanResponderMove: e => add(e.nativeEvent.pageX, e.nativeEvent.pageY),
            onPanResponderRelease: finish,
            onPanResponderTerminate: finish,
        }),
    )[0];

    return (
        <View
            ref={ref}
            onLayout={measure}
            {...responder.panHandlers}
            style={{ position: 'absolute', left: x, top: y, width: w, height: h }}
        >
            {/* dashed frame shows where to apply */}
            <View
                pointerEvents="none"
                style={{
                    position: 'absolute', left: area.x - 8, top: area.y - 8, width: area.w + 16, height: area.h + 16,
                    borderRadius: 18, borderWidth: 2, borderStyle: 'dashed', borderColor: 'rgba(255,248,220,0.9)',
                }}
            />
            {!!live && (
                <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0 }}>
                    <SindoorStrokes id="live" paths={[live]} width={w} height={h} area={area} mask={mask} />
                </View>
            )}
            {/* hand: fingertip at the touch point */}
            <Animated.View
                pointerEvents="none"
                style={{
                    position: 'absolute', left: -18, top: -6,
                    transform: [
                        ...hand.getTranslateTransform(),
                        { translateY: touched ? 0 : bob.interpolate({ inputRange: [0, 1], outputRange: [-24, 24] }) },
                    ],
                }}
            >
                <Text style={{ fontSize: 46, textShadowColor: 'rgba(0,0,0,0.5)', textShadowRadius: 6 }}>☝️</Text>
                <View style={{ position: 'absolute', left: 13, top: 0, width: 15, height: 15, borderRadius: 8, backgroundColor: '#E0250C', borderWidth: 1.5, borderColor: '#9E1406' }} />
            </Animated.View>
        </View>
    );
};
