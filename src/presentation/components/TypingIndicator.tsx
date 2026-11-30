import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeOut,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { colors, radii, spacing, typography } from '@/presentation/theme';

interface TypingIndicatorProps {
  visible: boolean;
  userName?: string | null;
}

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);

function AnimatedDot({ delayMs }: { delayMs: number }) {
  const reducedMotion = useReducedMotion();
  const translateY = useSharedValue(0);
  const opacity = useSharedValue(0.45);

  useEffect(() => {
    if (reducedMotion) {
      translateY.set(0);
      opacity.set(0.8);
      return;
    }

    translateY.set(
      withDelay(
        delayMs,
        withRepeat(
          withSequence(
            withTiming(-3.5, { duration: 280, easing: EASE_OUT }),
            withTiming(0, { duration: 280, easing: EASE_OUT })
          ),
          -1,
          false
        )
      )
    );
    opacity.set(
      withDelay(
        delayMs,
        withRepeat(
          withSequence(
            withTiming(1, { duration: 280 }),
            withTiming(0.35, { duration: 280 })
          ),
          -1,
          false
        )
      )
    );
  }, [delayMs, opacity, reducedMotion, translateY]);

  const dotStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.get() }],
    opacity: opacity.get(),
  }));

  return <Animated.View style={[styles.dot, dotStyle]} />;
}

export function TypingIndicator({ visible, userName }: TypingIndicatorProps) {
  if (!visible) {
    return null;
  }

  return (
    <Animated.View
      entering={FadeIn.duration(180)}
      exiting={FadeOut.duration(150)}
      style={styles.container}
    >
      <View style={styles.pill}>
        <View style={styles.dotsRow}>
          <AnimatedDot delayMs={0} />
          <AnimatedDot delayMs={130} />
          <AnimatedDot delayMs={260} />
        </View>
        <Text style={styles.label} numberOfLines={1}>
          {userName ? `${userName} está escribiendo…` : 'Escribiendo…'}
        </Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xxs,
    alignItems: 'flex-start',
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.sm,
    paddingVertical: 7,
    borderRadius: radii.pill,
    maxWidth: '88%',
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    height: 12,
    flexShrink: 0,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.primary,
  },
  label: {
    ...typography.micro,
    color: colors.inkSecondary,
    flexShrink: 1,
  },
});
