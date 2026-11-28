import type React from 'react';
import { ImageSourcePropType } from 'react-native';
import type { MaterialCommunityIcons } from '@expo/vector-icons';

export type MCIName = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

/** Localised label. Punjabi falls back to Hindi when not given. */
export type L = { hi: string; en: string; pa?: string };

export const pick = (l: L, lang: string) =>
    lang === 'hi' ? l.hi : lang === 'pa' ? (l.pa ?? l.hi) : l.en;

export type Deity = {
    id: string;
    /** Title in the top pill */
    name: L;
    /** Chip label */
    short: L;
    /** Placeholder glyph shown in the framed chitra until a licensed PNG is added via `image` */
    glyph: string;
    image?: ImageSourcePropType;
    /** White silhouette of `image` (same alpha); keeps sindoor on the murti only */
    mask?: ImageSourcePropType;
    /** Halo colour behind the idol */
    glow: string;
    /** top → middle → bottom background gradient */
    bg: [string, string, string];
    /** Right-side offering button */
    offering: { label: L; icon: MCIName };
    /** Mini-player title */
    chalisa: L;
};

const CHALISA: L = { hi: 'हनुमान चालीसा', en: 'Hanuman Chalisa', pa: 'ਹਨੂਮਾਨ ਚਾਲੀਸਾ' };

/** Swipe pages: forms of Hanuman ji. Add/remove entries to change the temple. */
export const deities: Deity[] = [
    {
        id: 'salasar',
        name: { hi: 'सालासर बालाजी', en: 'Salasar Balaji', pa: 'ਸਾਲਾਸਰ ਬਾਲਾਜੀ' },
        short: { hi: 'सालासर बालाजी', en: 'Salasar Balaji', pa: 'ਸਾਲਾਸਰ ਬਾਲਾਜੀ' },
        glyph: 'श्री',
        image: require('../../assets/mandir/murti_salasar.png'),
        mask: require('../../assets/mandir/murti_salasar_mask.png'),
        glow: '#FFB86B',
        bg: ['#D9772F', '#6B2A10', '#250E05'],
        offering: { label: { hi: 'लड्डू चढ़ाएं', en: 'Offer Laddoo', pa: 'ਲੱਡੂ ਚੜ੍ਹਾਓ' }, icon: 'circle-multiple' },
        chalisa: CHALISA,
    },
    {
        id: 'hanuman',
        name: { hi: 'श्री हनुमान जी', en: 'Shri Hanuman Ji', pa: 'ਸ਼੍ਰੀ ਹਨੂਮਾਨ ਜੀ' },
        short: { hi: 'हनुमान जी', en: 'Hanuman Ji', pa: 'ਹਨੂਮਾਨ ਜੀ' },
        glyph: 'राम',
        image: require('../../assets/mandir/murti_hanuman.png'),
        mask: require('../../assets/mandir/murti_hanuman_mask.png'),
        glow: '#FFC48A',
        bg: ['#E2873A', '#7A3512', '#2B1206'],
        offering: { label: { hi: 'चमेली तेल', en: 'Jasmine Oil', pa: 'ਚਮੇਲੀ ਤੇਲ' }, icon: 'oil' },
        chalisa: CHALISA,
    },
    {
        id: 'panchmukhi',
        name: { hi: 'पंचमुखी हनुमान', en: 'Panchmukhi Hanuman', pa: 'ਪੰਚਮੁਖੀ ਹਨੂਮਾਨ' },
        short: { hi: 'पंचमुखी', en: 'Panchmukhi', pa: 'ਪੰਚਮੁਖੀ' },
        glyph: 'ॐ',
        image: require('../../assets/mandir/murti_panchmukhi.png'),
        mask: require('../../assets/mandir/murti_panchmukhi_mask.png'),
        glow: '#FFD27A',
        bg: ['#C9562B', '#5E1D0C', '#1E0904'],
        offering: { label: { hi: 'चोला चढ़ाएं', en: 'Offer Chola', pa: 'ਚੋਲਾ ਚੜ੍ਹਾਓ' }, icon: 'tshirt-crew' },
        chalisa: CHALISA,
    },
    {
        id: 'bal',
        name: { hi: 'बाल हनुमान', en: 'Bal Hanuman', pa: 'ਬਾਲ ਹਨੂਮਾਨ' },
        short: { hi: 'बाल हनुमान', en: 'Bal Hanuman', pa: 'ਬਾਲ ਹਨੂਮਾਨ' },
        glyph: 'ॐ',
        image: require('../../assets/mandir/murti_balhanuman.png'),
        mask: require('../../assets/mandir/murti_balhanuman_mask.png'),
        glow: '#FFE08A',
        bg: ['#E89B3C', '#8A4A14', '#2E1607'],
        offering: { label: { hi: 'माला चढ़ाएं', en: 'Offer Garland', pa: 'ਮਾਲਾ ਚੜ੍ਹਾਓ' }, icon: 'flower-poppy' },
        chalisa: CHALISA,
    },
];

const WEEKDAYS: Record<string, string[]> = {
    hi: ['रविवार', 'सोमवार', 'मंगलवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार'],
    en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    pa: ['ਐਤਵਾਰ', 'ਸੋਮਵਾਰ', 'ਮੰਗਲਵਾਰ', 'ਬੁੱਧਵਾਰ', 'ਵੀਰਵਾਰ', 'ਸ਼ੁੱਕਰਵਾਰ', 'ਸ਼ਨੀਵਾਰ'],
};

/** Today's weekday in the app language. Tuesday & Saturday are Hanuman ji's days. */
export const todayInfo = (lang: string, date = new Date()) => {
    const day = date.getDay();
    return { weekday: (WEEKDAYS[lang] ?? WEEKDAYS.en)[day], isHanumanDay: day === 2 || day === 6 };
};
