import { useCallback, useEffect, useRef, useState } from 'react';
import { LayoutChangeEvent, NativeScrollEvent, NativeSyntheticEvent } from 'react-native';
import type { ScrollViewInstance } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const SPEED_KEY = 'reader_autoscroll_speed';
const PX_PER_SEC = 14; // at speed 1×; speed n scrolls n times faster
export const MAX_SPEED = 5;

/**
 * Hands-free reading: scrolls a ScrollView at speed 1–5×. Dragging pauses it,
 * reaching the end stops it, and leaving the screen pauses it. The speed is remembered.
 * Spread `scrollProps` on the ScrollView and pass `ref`.
 */
export function useAutoScroll(onScrollExtra?: (e: NativeSyntheticEvent<NativeScrollEvent>) => void) {
    const ref = useRef<ScrollViewInstance>(null);
    const [playing, setPlaying] = useState(false);
    const [speed, setSpeed] = useState(2);
    const offset = useRef(0);
    const contentH = useRef(0);
    const viewH = useRef(0);
    const raf = useRef<number | null>(null);
    const last = useRef(0);

    useEffect(() => {
        AsyncStorage.getItem(SPEED_KEY).then(v => {
            const n = Number(v);
            if (n >= 1 && n <= MAX_SPEED) setSpeed(n);
        }).catch(() => { });
    }, []);

    const stop = useCallback(() => {
        if (raf.current != null) cancelAnimationFrame(raf.current);
        raf.current = null;
    }, []);

    useEffect(() => {
        if (!playing) { stop(); return; }
        last.current = 0;
        const step = (t: number) => {
            const dt = last.current ? Math.min(64, t - last.current) : 16;
            last.current = t;
            const max = Math.max(0, contentH.current - viewH.current);
            const next = Math.min(max, offset.current + (PX_PER_SEC * speed * dt) / 1000);
            offset.current = next;
            ref.current?.scrollTo({ y: next, animated: false });
            if (next >= max) { setPlaying(false); return; }
            raf.current = requestAnimationFrame(step);
        };
        raf.current = requestAnimationFrame(step);
        return stop;
    }, [playing, speed, stop]);

    // Pause when the screen loses focus (tab switch, navigation).
    useFocusEffect(useCallback(() => () => setPlaying(false), []));

    const toggle = useCallback(() => {
        if (!playing && contentH.current - viewH.current - offset.current < 4) {
            // at the end: start again from the top
            offset.current = 0;
            ref.current?.scrollTo({ y: 0, animated: false });
        }
        setPlaying(p => !p);
    }, [playing]);

    const cycleSpeed = useCallback(() => {
        setSpeed(s => {
            const n = (s % MAX_SPEED) + 1;
            AsyncStorage.setItem(SPEED_KEY, String(n)).catch(() => { });
            return n;
        });
    }, []);

    const scrollProps = {
        onScroll: (e: NativeSyntheticEvent<NativeScrollEvent>) => {
            offset.current = e.nativeEvent.contentOffset.y;
            onScrollExtra?.(e);
        },
        onScrollBeginDrag: () => setPlaying(false),
        onContentSizeChange: (_w: number, h: number) => { contentH.current = h; },
        onLayout: (e: LayoutChangeEvent) => { viewH.current = e.nativeEvent.layout.height; },
        scrollEventThrottle: 16,
    };

    return { ref, scrollProps, playing, toggle, speed, cycleSpeed };
}
