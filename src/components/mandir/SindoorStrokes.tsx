import React from 'react';
import { ImageSourcePropType } from 'react-native';
import Svg, { ClipPath, Defs, G, Image as SvgImage, Mask, Path, Rect as SvgRect } from 'react-native-svg';
import type { Rect } from './templeLayout';

/** A finger stroke as flat [x0, y0, x1, y1, …] in murti-box coordinates. */
export type Stroke = number[];

export const toPath = (pts: Stroke) => {
    if (pts.length < 2) return '';
    let d = `M${pts[0].toFixed(1)} ${pts[1].toFixed(1)}`;
    if (pts.length === 2) d += ` L${(pts[0] + 0.1).toFixed(1)} ${pts[1].toFixed(1)}`; // a dot
    for (let i = 2; i < pts.length; i += 2) d += ` L${pts[i].toFixed(1)} ${pts[i + 1].toFixed(1)}`;
    return d;
};

export const BRUSH = 30;

/** Sindoor paste look: rich vermilion body, a darker rim and a bright orange sheen. */
const SindoorPath: React.FC<{ d: string }> = ({ d }) => (
    <>
        <Path d={d} stroke="#9E1406" strokeOpacity={0.9} strokeWidth={BRUSH} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <Path d={d} stroke="#E0250C" strokeOpacity={1} strokeWidth={BRUSH - 6} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <Path d={d} stroke="#FF5A1F" strokeOpacity={0.55} strokeWidth={BRUSH * 0.35} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </>
);

/**
 * Draws sindoor strokes over the murti box. With `mask` (a white silhouette of the
 * murti), paint only lands on the murti itself; without it, it is clipped to `area`.
 */
export const SindoorStrokes: React.FC<{
    id: string;
    paths: string[];
    width: number;
    height: number;
    area: Rect;
    mask?: ImageSourcePropType;
}> = ({ id, paths, width, height, area, mask }) => {
    const maskId = `sm_${id}`;
    const clipId = `sc_${id}`;
    return (
        <Svg width={width} height={height}>
            <Defs>
                {mask ? (
                    <Mask id={maskId} maskUnits="userSpaceOnUse" x={0} y={0} width={width} height={height} maskType="alpha">
                        <SvgImage href={mask} x={area.x} y={area.y} width={area.w} height={area.h} preserveAspectRatio="none" />
                    </Mask>
                ) : (
                    <ClipPath id={clipId}>
                        <SvgRect x={area.x} y={area.y} width={area.w} height={area.h} rx={12} />
                    </ClipPath>
                )}
            </Defs>
            <G mask={mask ? `url(#${maskId})` : undefined} clipPath={mask ? undefined : `url(#${clipId})`}>
                {paths.map((d, i) => <SindoorPath key={i} d={d} />)}
            </G>
        </Svg>
    );
};
