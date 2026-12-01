import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeOut,
  ReduceMotion,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { colors, radii, shadows, spacing, typography } from '@/presentation/theme';

interface TypingIndicatorProps {
  visible: boolean;
  userName?: string | null;
}

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);
const EASE_IN_OUT = Easing.bezier(0.77, 0, 0.175, 1);
const ENTER_ANIM = FadeIn.duration(180).reduceMotion(ReduceMotion.System);
const EXIT_ANIM = FadeOut.duration(140).reduceMotion(ReduceMotion.System);

function AnimatedDot({ delayMs }: { delayMs: number }) {
  const reducedMotion = useReducedMotion();
  const translateY = useSharedValue(0);
  const scale = useSharedValue(0.92);
  const opacity = useSharedValue(0.45);

  useEffect(() => {
    if (reducedMotion) {
      translateY.set(0);
      scale.set(1);
      opacity.set(0.8);
      return;
    }

    translateY.set(
      withDelay(
        delayMs,
        withRepeat(
          withSequence(
            withTiming(-4.5, {
              duration: 240,
              easing: EASE_OUT,
              reduceMotion: ReduceMotion.System,
            }),
            withTiming(0, {
              duration: 240,
              easing: EASE_IN_OUT,
              reduceMotion: ReduceMotion.System,
            }),
            withTiming(0, {
              duration: 260,
              reduceMotion: ReduceMotion.System,
            })
          ),
          -1,
          false
        )
      )
    );

    scale.set(
      withDelay(
        delayMs,
        withRepeat(
          withSequence(
            withTiming(1.14, {
              duration: 240,
              easing: EASE_OUT,
              reduceMotion: ReduceMotion.System,
            }),
            withTiming(0.9, {
              duration: 240,
              easing: EASE_IN_OUT,
              reduceMotion: ReduceMotion.System,
            }),
            withTiming(0.9, {
              duration: 260,
              reduceMotion: ReduceMotion.System,
            })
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
            withTiming(1, {
              duration: 240,
              reduceMotion: ReduceMotion.System,
            }),
            withTiming(0.4, {
              duration: 240,
              reduceMotion: ReduceMotion.System,
            }),
            withTiming(0.4, {
              duration: 260,
              reduceMotion: ReduceMotion.System,
            })
          ),
          -1,
          false
        )
      )
    );

    return () => {
      cancelAnimation(translateY);
      cancelAnimation(scale);
      cancelAnimation(opacity);
    };
  }, [delayMs, opacity, reducedMotion, scale, translateY]);

  const dotStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.get() }, { scale: scale.get() }],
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
      entering={ENTER_ANIM}
      exiting={EXIT_ANIM}
      style={styles.container}
      accessibilityRole="text"
      accessibilityLabel={
        userName ? `${userName} está escribiendo` : 'Escribiendo'
      }
    >
      <View style={[styles.dialogBubble, shadows.sm]}>
        <View style={styles.dotsRow}>
          <AnimatedDot delayMs={0} />
          <AnimatedDot delayMs={150} />
          <AnimatedDot delayMs={300} />
        </View>
      </View>
      <Text style={styles.caption} numberOfLines={1}>
        {userName ? `${userName} está escribiendo…` : 'Escribiendo…'}
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: spacing.md,
    paddingTop: 2,
    paddingBottom: 6,
    alignItems: 'flex-start',
    gap: 3,
  },
  dialogBubble: {
    backgroundColor: colors.chatReceivedBg,
    borderWidth: 1,
    borderColor: colors.chatReceivedBorder,
    borderRadius: radii.md,
    borderCurve: 'continuous',
    borderBottomLeftRadius: 4,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    height: 12,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: colors.primary,
  },
  caption: {
    ...typography.micro,
    fontSize: 10,
    lineHeight: 13,
    color: colors.inkMuted,
    marginLeft: 4,
    maxWidth: '80%',
  },
});
