import { Stack } from 'expo-router';
import { useReducedMotion } from 'react-native-reanimated';

import { colors } from '@/presentation/theme';

export const unstable_settings = {
  initialRouteName: 'login',
};

export default function AuthLayout() {
  const reducedMotion = useReducedMotion();

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: reducedMotion ? 'fade' : 'slide_from_right',
        animationMatchesGesture: true,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="login" />
      <Stack.Screen name="register" />
    </Stack>
  );
}
