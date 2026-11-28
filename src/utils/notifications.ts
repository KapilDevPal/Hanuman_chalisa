import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type * as NotificationsTypes from 'expo-notifications';
import { Notifications } from './notificationsCompat';

if (Notifications) {
    Notifications.setNotificationHandler({
        handleNotification: async () => ({
            shouldShowAlert: true,
            shouldPlaySound: true,
            shouldSetBadge: false,
            shouldShowBanner: true,
            shouldShowList: true,
        }),
    });
}

const CHANNEL_ID = 'daily-chalisa';

/** Reminder texts per app language (Hindi default). */
const TEXTS: Record<string, { morning: [string, string]; evening: [string, string]; channel: string }> = {
    hi: {
        morning: ['🌅 सुप्रभात · जय श्री राम', 'दिन की शुरुआत हनुमान चालीसा के पाठ से करें 🙏'],
        evening: ['🪔 संध्या आरती का समय', 'आज शाम हनुमान चालीसा सुनें और बजरंगबली का स्मरण करें 🚩'],
        channel: 'दैनिक चालीसा रिमाइंडर',
    },
    en: {
        morning: ['🌅 Good morning · Jai Shri Ram', 'Start your day by reading the Hanuman Chalisa 🙏'],
        evening: ['🪔 Time for evening prayer', 'Listen to the Hanuman Chalisa this evening 🚩'],
        channel: 'Daily Chalisa reminders',
    },
    pa: {
        morning: ['🌅 ਸ਼ੁਭ ਸਵੇਰ · ਜੈ ਸ਼੍ਰੀ ਰਾਮ', 'ਦਿਨ ਦੀ ਸ਼ੁਰੂਆਤ ਹਨੂਮਾਨ ਚਾਲੀਸਾ ਦੇ ਪਾਠ ਨਾਲ ਕਰੋ 🙏'],
        evening: ['🪔 ਸ਼ਾਮ ਦੀ ਆਰਤੀ ਦਾ ਸਮਾਂ', 'ਅੱਜ ਸ਼ਾਮ ਹਨੂਮਾਨ ਚਾਲੀਸਾ ਸੁਣੋ 🚩'],
        channel: 'ਰੋਜ਼ਾਨਾ ਚਾਲੀਸਾ ਯਾਦ-ਦਹਾਨੀ',
    },
};

/**
 * Daily reminders: 8:00 AM "read the Chalisa" and 6:00 PM "listen to the Chalisa",
 * in the user's app language. Tapping either opens the Chalisa (see AppNavigator).
 * Uses the DAILY trigger, which works on both Android and iOS (the old CALENDAR
 * trigger is iOS-only, so the Android reminder never fired).
 */
export const scheduleDailyReminder = async () => {
    if (!Notifications) return false;
    try {
        const { status } = await Notifications.getPermissionsAsync();
        let finalStatus = status;
        if (status !== 'granted') {
            const { status: newStatus } = await Notifications.requestPermissionsAsync();
            finalStatus = newStatus;
        }
        if (finalStatus !== 'granted') return false;

        const lang = (await AsyncStorage.getItem('app_language').catch(() => null)) ?? 'hi';
        const t = TEXTS[lang] ?? TEXTS.hi;

        if (Platform.OS === 'android') {
            await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
                name: t.channel,
                importance: Notifications.AndroidImportance.HIGH,
                sound: 'default',
            });
        }

        // Replace any previously scheduled reminders (including the old 6 AM one).
        await Notifications.cancelAllScheduledNotificationsAsync();

        const daily = (hour: number): NotificationsTypes.DailyTriggerInput => ({
            type: Notifications!.SchedulableTriggerInputTypes.DAILY,
            hour,
            minute: 0,
            ...(Platform.OS === 'android' ? { channelId: CHANNEL_ID } : {}),
        });

        await Notifications.scheduleNotificationAsync({
            content: { title: t.morning[0], body: t.morning[1], data: { screen: 'Chalisa' } },
            trigger: daily(8),
        });
        await Notifications.scheduleNotificationAsync({
            content: { title: t.evening[0], body: t.evening[1], data: { screen: 'Chalisa', listen: true } },
            trigger: daily(18),
        });
        return true;
    } catch (error) {
        console.warn('Notification scheduling failed (likely due to Expo Go limitations):', error);
        return false;
    }
};
