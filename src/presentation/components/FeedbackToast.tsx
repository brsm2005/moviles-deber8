import { CheckCircle2, Trash2 } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  FadeInDown,
  FadeOutDown,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  colors,
  radii,
  shadows,
  spacing,
  typography,
} from '@/presentation/theme';

export type ToastTone = 'success' | 'neutral';

interface FeedbackToastProps {
  message: string | null;
  tone?: ToastTone;
  bottomOffset?: number;
}

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);
const TOAST_ENTER = FadeInDown.duration(260).easing(EASE_OUT);
const TOAST_EXIT = FadeOutDown.duration(200).easing(EASE_OUT);

export function FeedbackToast({
  message,
  tone = 'success',
  bottomOffset = 0,
}: FeedbackToastProps) {
  const insets = useSafeAreaInsets();

  if (!message) {
    return null;
  }

  const isSuccess = tone === 'success';

  return (
    <Animated.View
      entering={TOAST_ENTER}
      exiting={TOAST_EXIT}
      pointerEvents="none"
      accessibilityLiveRegion="polite"
      style={[
        styles.wrapper,
        { bottom: Math.max(insets.bottom, spacing.md) + bottomOffset },
      ]}
    >
      <View
        style={[
          styles.toast,
          shadows.md,
          isSuccess ? styles.toastSuccess : styles.toastNeutral,
        ]}
      >
        {isSuccess ? (
          <CheckCircle2 size={18} color={colors.inkOnAccent} />
        ) : (
          <Trash2 size={16} color={colors.inkInverse} />
        )}
        <Text
          style={[
            styles.text,
            isSuccess ? styles.textSuccess : styles.textNeutral,
          ]}
          numberOfLines={2}
        >
          {message}
        </Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    zIndex: 50,
    alignItems: 'center',
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.md,
    borderCurve: 'continuous',
    maxWidth: 420,
    width: '100%',
  },
  toastSuccess: {
    backgroundColor: colors.primary,
  },
  toastNeutral: {
    backgroundColor: colors.identity,
  },
  text: {
    ...typography.captionMedium,
    flex: 1,
  },
  textSuccess: {
    color: colors.inkOnAccent,
  },
  textNeutral: {
    color: colors.inkInverse,
  },
});
