import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import {
  colors,
  motion,
  radii,
  shadows,
  spacing,
  typography,
} from '@/presentation/theme';
import { triggerLightImpact } from '@/presentation/utils/haptics';

type ButtonVariant =
  | 'primary'
  | 'vendor'
  | 'identity'
  | 'secondary'
  | 'outline'
  | 'ghost'
  | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg';

interface CustomButtonProps {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  disabled?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  fullWidth?: boolean;
  haptic?: boolean;
  style?: StyleProp<ViewStyle>;
}

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);
const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function CustomButton({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  leftIcon,
  rightIcon,
  fullWidth = true,
  haptic = true,
  style,
}: CustomButtonProps) {
  const reducedMotion = useReducedMotion();
  const scale = useSharedValue(1);
  const isDisabled = disabled || loading;

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.get() }],
  }));

  const handlePressIn = () => {
    if (isDisabled || reducedMotion) {
      return;
    }
    scale.set(
      withTiming(0.97, {
        duration: motion.pressDuration,
        easing: EASE_OUT,
        reduceMotion: ReduceMotion.System,
      })
    );
  };

  const handlePressOut = () => {
    if (reducedMotion) {
      return;
    }
    scale.set(
      withTiming(1, {
        duration: motion.pressDuration,
        easing: EASE_OUT,
        reduceMotion: ReduceMotion.System,
      })
    );
  };

  const handlePress = () => {
    if (haptic) {
      triggerLightImpact();
    }
    onPress();
  };

  const sizeStyles = SIZE_MAP[size];
  const isOliveFilled = variant === 'primary' || variant === 'vendor';
  const isIdentityFilled = variant === 'identity';

  const textColor = isOliveFilled
    ? colors.inkOnAccent
    : isIdentityFilled
      ? colors.inkInverse
      : variant === 'danger'
        ? colors.danger
        : colors.inkPrimary;

  return (
    <AnimatedPressable
      onPress={handlePress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      disabled={isDisabled}
      hitSlop={6}
      pressRetentionOffset={16}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      style={[
        animatedStyle,
        fullWidth ? styles.fullWidth : undefined,
        isDisabled ? styles.disabled : undefined,
        style,
      ]}
    >
      <View
        style={[
          styles.base,
          sizeStyles,
          isOliveFilled ? [styles.primary, shadows.sm] : undefined,
          isIdentityFilled ? [styles.identity, shadows.sm] : undefined,
          variant === 'secondary' ? styles.secondary : undefined,
          variant === 'outline' ? styles.outline : undefined,
          variant === 'ghost' ? styles.ghost : undefined,
          variant === 'danger' ? styles.danger : undefined,
        ]}
      >
        <View style={styles.innerRow}>
          {loading ? (
            <ActivityIndicator size="small" color={textColor} />
          ) : (
            <>
              {leftIcon ? <View style={styles.iconSlot}>{leftIcon}</View> : null}
              <Text
                style={[
                  styles.label,
                  size === 'sm' ? styles.labelSm : undefined,
                  { color: textColor },
                ]}
                numberOfLines={1}
              >
                {title}
              </Text>
              {rightIcon ? (
                <View style={styles.iconSlot}>{rightIcon}</View>
              ) : null}
            </>
          )}
        </View>
      </View>
    </AnimatedPressable>
  );
}

const SIZE_MAP: Record<ButtonSize, ViewStyle> = {
  sm: {
    minHeight: 44,
    paddingHorizontal: spacing.md,
    borderRadius: radii.sm,
  },
  md: {
    minHeight: 50,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.md,
  },
  lg: {
    minHeight: 54,
    paddingHorizontal: spacing.xl,
    borderRadius: radii.md,
  },
};

const styles = StyleSheet.create({
  fullWidth: {
    width: '100%',
  },
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    borderCurve: 'continuous',
  },
  primary: {
    backgroundColor: colors.primary,
  },
  identity: {
    backgroundColor: colors.identity,
  },
  secondary: {
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
  },
  outline: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderEditorial,
  },
  ghost: {
    backgroundColor: 'transparent',
  },
  danger: {
    backgroundColor: colors.dangerSoft,
    borderWidth: 1,
    borderColor: colors.dangerBorder,
  },
  disabled: {
    opacity: 0.48,
  },
  innerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    flexShrink: 1,
  },
  iconSlot: {
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  label: {
    ...typography.bodySemiBold,
    fontSize: 15,
    flexShrink: 1,
  },
  labelSm: {
    fontSize: 13,
  },
});
