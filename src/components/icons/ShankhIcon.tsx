import React from 'react';
import Svg, { Path } from 'react-native-svg';

/** Conch shell (shankh). */
export const ShankhIcon: React.FC<{ size?: number; color?: string }> = ({ size = 32, color = '#FFFFFF' }) => (
    <Svg width={size} height={size} viewBox="0 0 32 32" fill="none">
        <Path
            d="M5 18.5C5 10.8 12.6 5.6 20.6 6.8 26.1 7.6 28.8 12.3 26.3 16L20.4 25.6C18.4 28.8 13.4 29.2 10.3 26.4 7.4 23.8 5 21.6 5 18.5Z"
            fill={color}
            fillOpacity={0.95}
        />
        <Path d="M11.5 17.5c.2-3.6 4.6-5.8 8-4.2M13.6 21c.8-2.6 3.8-3.6 5.8-2.2" stroke="#C8401B" strokeWidth={1.6} strokeLinecap="round" />
        <Path d="M26 15.8l3.6-1.1" stroke={color} strokeWidth={2.4} strokeLinecap="round" />
        <Path d="M20.4 25.6l1.8 3" stroke={color} strokeWidth={2.4} strokeLinecap="round" />
    </Svg>
);
