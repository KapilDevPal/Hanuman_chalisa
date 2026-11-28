import { Image, ImageSourcePropType } from 'react-native';

export const TEMPLE_BG = require('../../../assets/mandir/temple_bg.jpg');

/** Landmarks measured on assets/mandir/temple_bg.jpg (841 × 1870 px). */
const BG = {
    w: 841,
    h: 1870,
    platformY: 1392, // top edge of the garbhagriha platform the murti stands on
    bells: [
        { x: 125, y: 410, w: 105, h: 125 },
        { x: 610, y: 410, w: 105, h: 125 },
    ],
};

export type Rect = { x: number; y: number; w: number; h: number };

/**
 * Fit the temple image to the stage (cover) and return stage coordinates of its
 * landmarks. The crop keeps the platform about 80% down the stage, so the murti
 * stands on the steps on any screen height.
 */
export const templeLayout = (W: number, H: number) => {
    const scale = Math.max(W / BG.w, H / BG.h);
    const visH = H / scale;
    const y0 = Math.max(0, Math.min(BG.h - visH, BG.platformY - 0.8 * visH));
    const offX = (W - BG.w * scale) / 2;
    const toRect = (r: Rect): Rect => ({ x: offX + r.x * scale, y: (r.y - y0) * scale, w: r.w * scale, h: r.h * scale });

    const platformY = (BG.platformY - y0) * scale;
    const bells = BG.bells.map(toRect);
    const bellsBottom = bells[0].y + bells[0].h;

    // Box the murti is fitted into, standing on the platform.
    const boxH = Math.min(H * 0.6, platformY - Math.max(bellsBottom - bells[0].h * 0.4, H * 0.08));
    const boxW = W * 0.62;
    const box: Rect = { x: (W - boxW) / 2, y: platformY + 6 - boxH, w: boxW, h: boxH };

    return {
        bg: { left: offX, top: -y0 * scale, width: BG.w * scale, height: BG.h * scale },
        platformY,
        bells,
        box,
    };
};

const aspectOf = (src?: ImageSourcePropType) => {
    if (!src) return 0.68;
    const a = Image.resolveAssetSource(src as any);
    return a?.width && a?.height ? a.width / a.height : 0.68;
};

/** The murti's drawn rect inside the box: contained, centred and standing on the bottom edge. */
export const murtiRect = (box: Rect, image?: ImageSourcePropType): Rect => {
    const a = aspectOf(image);
    let w = box.w;
    let h = w / a;
    if (h > box.h) { h = box.h; w = h * a; }
    return { x: (box.w - w) / 2, y: box.h - h, w, h }; // relative to the box
};
