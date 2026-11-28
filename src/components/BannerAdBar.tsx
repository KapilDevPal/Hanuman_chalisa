import React, { useState } from 'react';
import { View } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { useAdsReady } from '../ads/initAds';
import { ADS_ENABLED, BANNER_AD_UNIT_ID } from '../ads/config';
import { gma } from '../ads/gma';

/**
 * Anchored adaptive banner. Collapses to nothing until an ad has loaded, so no
 * empty gap is left when there is no fill.
 */
const LoadedBanner = ({ unitId, compact }: { unitId: string; compact?: boolean }) => {
    const { colors } = useTheme();
    const ready = useAdsReady();
    const [loaded, setLoaded] = useState(false);

    if (!ready || !gma) return null;
    const { BannerAd, BannerAdSize } = gma;

    return (
        <View
            style={{
                backgroundColor: colors.background,
                alignItems: 'center',
                borderTopWidth: loaded ? 1 : 0,
                borderTopColor: colors.border,
                height: loaded ? undefined : 0,
                overflow: 'hidden',
            }}
        >
            <BannerAd
                unitId={unitId}
                // compact: the smallest standard AdMob banner (320×50). Ads can't be shrunk below their size (AdMob policy).
                size={compact ? BannerAdSize.BANNER : BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
                onAdLoaded={() => setLoaded(true)}
                onAdFailedToLoad={() => setLoaded(false)}
            />
        </View>
    );
};

export const BannerAdBar = ({ compact }: { compact?: boolean } = {}) =>
    ADS_ENABLED && BANNER_AD_UNIT_ID ? <LoadedBanner unitId={BANNER_AD_UNIT_ID} compact={compact} /> : null;
