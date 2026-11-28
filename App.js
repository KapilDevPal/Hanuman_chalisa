import 'react-native-gesture-handler';
import React, { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { Notifications } from './src/utils/notificationsCompat';
import { LanguageProvider, useLanguage } from './src/context/LanguageContext';
import { ThemeProvider, useTheme } from './src/context/ThemeContext';
import { UserProvider } from './src/context/UserContext';
import { ChalisaAudioProvider } from './src/context/ChalisaAudioContext';
import AppNavigator from './src/navigation/AppNavigator';
import { scheduleDailyReminder } from './src/utils/notifications';
import { initAds } from './src/ads/initAds';
import { InAppUpdateHost } from './src/components/InAppUpdateHost';

// Keep the native splash (logo on app background) up until saved theme/language are loaded,
// so the first frame the user sees is the real home screen in the right theme and language.
SplashScreen.preventAutoHideAsync().catch(() => { });
SplashScreen.setOptions({ duration: 300, fade: true });

function ThemedStatusBar() {
  const { colors } = useTheme();
  return <StatusBar style={colors.statusBar} />;
}

// ─── App Content ──────────────────────────────────────────────────────────────
function AppContent() {
  const { isLoading: themeLoading } = useTheme();
  const { isLoading: languageLoading } = useLanguage();
  const ready = !themeLoading && !languageLoading;

  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => { });
  }, [ready]);

  if (!ready) return null;
  return (
    <>
      <AppNavigator />
      {/* Google Play in-app updates by release priority (Android Play builds only; no-op on iOS / Expo Go) */}
      <InAppUpdateHost ready={ready} />
    </>
  );
}

// ─── Root App ─────────────────────────────────────────────────────────────────
export default function App() {
  // Defer non-essential startup work until the first screen is interactive, so the
  // AdMob SDK init and notification scheduling never block the main thread at launch (ANR).
  useEffect(() => {
    // (InteractionManager was removed in React Native 0.82+; requestIdleCallback replaces it.)
    let timer;
    const idle = requestIdleCallback(() => {
      timer = setTimeout(() => {
        scheduleDailyReminder();
        initAds();
      }, 3000);
    });
    return () => {
      cancelIdleCallback(idle);
      clearTimeout(timer);
    };
  }, []);

  return (
    <ThemeProvider>
      <LanguageProvider>
        <UserProvider>
          <ChalisaAudioProvider>
            <ThemedStatusBar />
            <AppContent />
          </ChalisaAudioProvider>
        </UserProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
}
