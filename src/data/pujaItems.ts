import { ImageSourcePropType } from 'react-native';
import type { L } from './deities';

export type FlowerKind = 'genda' | 'gulab' | 'mogra';
export type ThaliKind = 'pooja' | 'brass' | 'silver';

/** Punya points needed to unlock: the first flower and the first plate are free. */
export const PRICE_2 = 51;
export const PRICE_3 = 108;

export type FlowerDef = {
    id: FlowerKind;
    label: L;
    price: number;
    /** petal colours, picked at random per petal */
    petals: string[];
    /** darker edge of each petal */
    edge: string;
    center: string;
};

export const FLOWERS: FlowerDef[] = [
    {
        id: 'genda',
        label: { hi: 'गेंदा', en: 'Marigold', pa: 'ਗੇਂਦਾ' },
        price: 0,
        petals: ['#FF8F00', '#FFB300', '#FF7A00', '#FFC107'],
        edge: '#E65100',
        center: '#BF360C',
    },
    {
        id: 'gulab',
        label: { hi: 'गुलाब', en: 'Rose', pa: 'ਗੁਲਾਬ' },
        price: PRICE_2,
        petals: ['#D81B60', '#E53935', '#C2185B', '#EC407A'],
        edge: '#880E4F',
        center: '#6A0F2E',
    },
    {
        id: 'mogra',
        label: { hi: 'मोगरा', en: 'Jasmine', pa: 'ਮੋਗਰਾ' },
        price: PRICE_3,
        petals: ['#FFFFFF', '#FFF8E7', '#FFFDF5', '#FFF3D6'],
        edge: '#E8D9B0',
        center: '#F9A825',
    },
];

export type ThaliDef = { id: ThaliKind; label: L; image: ImageSourcePropType; price: number };

// 'silver' is the five-diya plate (id kept so saved choices stay valid).
export const THALIS: ThaliDef[] = [
    { id: 'pooja', label: { hi: 'पूजा थाली', en: 'Puja Thali', pa: 'ਪੂਜਾ ਥਾਲੀ' }, image: require('../../assets/mandir/thali_puja.png'), price: 0 },
    { id: 'brass', label: { hi: 'पीतल दीया', en: 'Brass Diya', pa: 'ਪਿੱਤਲ ਦੀਵਾ' }, image: require('../../assets/mandir/thali_brass_diya.png'), price: PRICE_2 },
    { id: 'silver', label: { hi: 'पंच दीप थाली', en: 'Five-Diya Plate', pa: 'ਪੰਜ ਦੀਪ ਥਾਲੀ' }, image: require('../../assets/mandir/thali_five_diya.png'), price: PRICE_3 },
];

export const flowerDef = (k: FlowerKind) => FLOWERS.find(f => f.id === k) ?? FLOWERS[0];

/** Unlock keys, e.g. 'flower:gulab'. Free items are always unlocked. */
export const unlockKey = (mode: 'flower' | 'thali', id: string) => `${mode}:${id}`;
export const priceOf = (mode: 'flower' | 'thali', id: string) =>
    (mode === 'flower' ? FLOWERS : THALIS).find(i => i.id === id)?.price ?? 0;
