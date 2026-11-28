import React from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { pick } from '../../data/deities';
import { FLOWERS, THALIS, ThaliKind, unlockKey } from '../../data/pujaItems';
import { FlowerHead } from './FlowerArt';
import { ThaliArt } from './ThaliArt';
import { tapHaptic } from './haptic';

/**
 * Bottom sheet to choose the flower or the aarti plate. Locked items show their
 * punya price; `onSelect` decides (unlock / not enough punya) and returns true
 * when the sheet should close.
 */
export const PujaPicker: React.FC<{
    visible: boolean;
    mode: 'flower' | 'thali';
    value: string;
    unlocked: string[];
    balance: number;
    title: string;
    balanceLabel: string;
    language: string;
    onSelect: (id: string) => boolean;
    onClose: () => void;
}> = ({ visible, mode, value, unlocked, balance, title, balanceLabel, language, onSelect, onClose }) => {
    const insets = useSafeAreaInsets();
    const items = mode === 'flower' ? FLOWERS : THALIS;

    return (
        <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
            <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)' }} onPress={onClose} accessibilityLabel="Close" />
            <View
                style={{
                    backgroundColor: '#FFF6E6', borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingTop: 10,
                    paddingBottom: insets.bottom + 18, paddingHorizontal: 16, borderTopWidth: 2, borderColor: '#E9C46A',
                }}
            >
                <View style={{ alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: '#D9C39A', marginBottom: 12 }} />
                <Text style={{ fontSize: 18, fontWeight: '900', color: '#5A1A0A', textAlign: 'center' }}>{title}</Text>
                <View style={{ alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 6, marginBottom: 14, backgroundColor: '#5A2A08', borderRadius: 14, paddingHorizontal: 12, paddingVertical: 4 }}>
                    <MaterialCommunityIcons name="hand-coin" size={14} color="#FFD27A" />
                    <Text style={{ color: '#FFE08A', fontWeight: '800', fontSize: 13 }}>{balanceLabel}: {balance}</Text>
                </View>
                <View style={{ flexDirection: 'row', gap: 10 }}>
                    {items.map(item => {
                        const selected = item.id === value;
                        const locked = item.price > 0 && !unlocked.includes(unlockKey(mode, item.id));
                        const affordable = balance >= item.price;
                        return (
                            <Pressable
                                key={item.id}
                                onPress={() => {
                                    tapHaptic();
                                    if (onSelect(item.id)) onClose();
                                }}
                                accessibilityRole="button"
                                accessibilityState={{ selected }}
                                accessibilityLabel={`${pick(item.label, language)}${locked ? `, ${item.price}` : ''}`}
                                style={{
                                    flex: 1, alignItems: 'center', paddingVertical: 14, borderRadius: 16,
                                    backgroundColor: selected ? '#FFE3B3' : '#FFFFFF', borderWidth: 2, borderColor: selected ? '#F0662F' : '#EBD9B4',
                                }}
                            >
                                <View style={{ height: 64, alignItems: 'center', justifyContent: 'center', opacity: locked ? 0.55 : 1 }}>
                                    {mode === 'flower'
                                        ? <FlowerHead def={FLOWERS.find(f => f.id === item.id)!} size={50} />
                                        : <ThaliArt kind={item.id as ThaliKind} scale={item.id === 'brass' ? 0.78 : 0.66} />}
                                </View>
                                <Text style={{ marginTop: 8, fontSize: 13, fontWeight: '800', color: '#5A1A0A' }} numberOfLines={1}>
                                    {pick(item.label, language)}
                                </Text>
                                {locked ? (
                                    <View style={{ marginTop: 6, flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: affordable ? '#F0662F' : '#C9B99A', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3 }}>
                                        <Ionicons name="lock-closed" size={11} color="#FFF" />
                                        <Text style={{ color: '#FFF', fontWeight: '800', fontSize: 12 }}>{item.price}</Text>
                                        <MaterialCommunityIcons name="hand-coin" size={12} color="#FFF" />
                                    </View>
                                ) : (
                                    <View style={{ height: 23 }} />
                                )}
                                {selected && (
                                    <View style={{ position: 'absolute', top: 6, right: 6 }}>
                                        <Ionicons name="checkmark-circle" size={20} color="#F0662F" />
                                    </View>
                                )}
                            </Pressable>
                        );
                    })}
                </View>
            </View>
        </Modal>
    );
};
