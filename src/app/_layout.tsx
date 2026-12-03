import { IBMPlexSansArabic_400Regular, IBMPlexSansArabic_500Medium, IBMPlexSansArabic_600SemiBold, IBMPlexSansArabic_700Bold } from '@expo-google-fonts/ibm-plex-sans-arabic';
import { ReadexPro_600SemiBold, ReadexPro_700Bold } from '@expo-google-fonts/readex-pro';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { useColorScheme, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ToastProvider } from '@/components/toast';
import { ClinicProvider } from '@/data/store';
import { useColors } from '@/theme/use-colors';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const c = useColors();
  const scheme = useColorScheme();
  const [loaded, error] = useFonts({
    IBMPlexSansArabic_400Regular,
    IBMPlexSansArabic_500Medium,
    IBMPlexSansArabic_600SemiBold,
    IBMPlexSansArabic_700Bold,
    ReadexPro_600SemiBold,
    ReadexPro_700Bold,
  });

  useEffect(() => {
    if (loaded || error) SplashScreen.hideAsync();
  }, [loaded, error]);

  if (!loaded && !error) return null;

  return (
    <SafeAreaProvider>
      <ClinicProvider>
        <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
        {/* direction: 'rtl' makes the web build lay out right to left like the native app (forcesRTL). */}
        <View style={{ flex: 1, direction: 'rtl', backgroundColor: c.ground }}>
          <ToastProvider>
            <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.ground } }} />
          </ToastProvider>
        </View>
      </ClinicProvider>
    </SafeAreaProvider>
  );
}
