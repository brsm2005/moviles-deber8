import { Stack } from 'expo-router';
import { useReducedMotion } from 'react-native-reanimated';

import { colors } from '@/presentation/theme';

export default function VendorLayout() {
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
      <Stack.Screen name="index" />
      <Stack.Screen name="chat/[conversationId]" />
    </Stack>
  );
}
