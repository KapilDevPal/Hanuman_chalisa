import React, { createContext, useContext, useEffect, useMemo } from 'react';
import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';

/**
 * One app-wide Hanuman Chalisa player, so the recitation keeps playing while the
 * user moves between the Mandir and the Chalisa reading screen.
 * Playback stops when the app goes to the background (background playback is
 * off in app.json to avoid the Play foreground-service declaration).
 */
type ChalisaAudio = {
    playing: boolean;
    /** seconds */
    position: number;
    /** seconds (0 until loaded) */
    duration: number;
    toggle: () => void;
    pause: () => void;
    seekBy: (seconds: number) => void;
    seekTo: (seconds: number) => void;
};

const noop = () => {};
const Ctx = createContext<ChalisaAudio>({
    playing: false, position: 0, duration: 0, toggle: noop, pause: noop, seekBy: noop, seekTo: noop,
});

export const ChalisaAudioProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const player = useAudioPlayer(require('../../assets/audio/hanuman_chalisa.mp3'), { updateInterval: 500 });
    const status = useAudioPlayerStatus(player);

    useEffect(() => {
        setAudioModeAsync({ playsInSilentMode: true, interruptionMode: 'mixWithOthers' }).catch(() => {});
    }, []);

    // Rewind at the end so the next tap starts from the beginning.
    useEffect(() => {
        if (status.didJustFinish) {
            player.pause();
            player.seekTo(0).catch(() => {});
        }
    }, [status.didJustFinish, player]);

    const value = useMemo<ChalisaAudio>(() => {
        const duration = status.duration || 0;
        const clamp = (s: number) => Math.max(0, duration ? Math.min(duration - 0.5, s) : s);
        return {
            playing: status.playing,
            position: status.currentTime || 0,
            duration,
            toggle: () => {
                try {
                    if (status.playing) player.pause();
                    else player.play();
                } catch {}
            },
            pause: () => { try { player.pause(); } catch {} },
            seekBy: (sec: number) => { player.seekTo(clamp((status.currentTime || 0) + sec)).catch(() => {}); },
            seekTo: (sec: number) => { player.seekTo(clamp(sec)).catch(() => {}); },
        };
    }, [status.playing, status.currentTime, status.duration, player]);

    return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
};

export const useChalisaAudio = () => useContext(Ctx);

/** 83 → "1:23" */
export const formatTime = (s: number) => {
    const t = Math.max(0, Math.floor(s));
    return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
};
