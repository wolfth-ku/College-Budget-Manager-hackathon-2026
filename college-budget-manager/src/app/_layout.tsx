import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useColorScheme } from 'react-native';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { ErrorBoundary } from '@/components/error-boundary';
import { YearProvider } from '@/hooks/use-year';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const colorScheme = useColorScheme();
  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      {/* A render crash anywhere below shows a message, not a white screen. */}
      <ErrorBoundary>
        {/* Single source of truth for both screens: budget + calendar. */}
        <YearProvider>
          <AnimatedSplashOverlay />
          {/* No tab bar, no header — each page draws its own title. */}
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="index" />
            <Stack.Screen name="calendar" />
          </Stack>
        </YearProvider>
      </ErrorBoundary>
    </ThemeProvider>
  );
}
