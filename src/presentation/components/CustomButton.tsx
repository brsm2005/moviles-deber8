import { LinearGradient } from 'expo-linear-gradient';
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
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import {
  colors,
  gradients,
  radii,
  shadows,
  spacing,
  typography,
} from '@/presentation/theme';

type ButtonVariant =
  | 'primary'
  | 'vendor'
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
  style?: StyleProp<ViewStyle>;
}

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
  style,
}: CustomButtonProps) {
  const scale = useSharedValue(1);
  const isDisabled = disabled || loading;

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    if (!isDisabled) {
      scale.set(withSpring(0.97, { damping: 18, stiffness: 320 }));
    }
  };

  const handlePressOut = () => {
    scale.set(withSpring(1, { damping: 18, stiffness: 320 }));
  };

  const sizeStyles = SIZE_MAP[size];
  const isGradient = variant === 'primary' || variant === 'vendor';
  const gradientColors =
    variant === 'vendor' ? gradients.vendor : gradients.primary;

  const textColor = isGradient
    ? colors.inkInverse
    : variant === 'secondary'
      ? colors.primary
      : variant === 'danger'
        ? colors.danger
        : colors.inkPrimary;

  const content = (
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
          {rightIcon ? <View style={styles.iconSlot}>{rightIcon}</View> : null}
        </>
      )}
    </View>
  );

  return (
    <AnimatedPressable
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      style={[
        animatedStyle,
        fullWidth ? styles.fullWidth : undefined,
        isDisabled ? styles.disabled : undefined,
        style,
      ]}
    >
      {isGradient ? (
        <LinearGradient
          colors={gradientColors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.base, sizeStyles, shadows.md]}
        >
          {content}
        </LinearGradient>
      ) : (
        <View
          style={[
            styles.base,
            sizeStyles,
            variant === 'secondary' ? styles.secondary : undefined,
            variant === 'outline' ? styles.outline : undefined,
            variant === 'ghost' ? styles.ghost : undefined,
            variant === 'danger' ? styles.danger : undefined,
          ]}
        >
          {content}
        </View>
      )}
    </AnimatedPressable>
  );
}

const SIZE_MAP: Record<ButtonSize, ViewStyle> = {
  sm: {
    minHeight: 40,
    paddingHorizontal: spacing.md,
    borderRadius: radii.sm,
  },
  md: {
    minHeight: 50,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.md,
  },
  lg: {
    minHeight: 56,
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
  },
  secondary: {
    backgroundColor: colors.primarySoft,
  },
  outline: {
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  ghost: {
    backgroundColor: 'transparent',
  },
  danger: {
    backgroundColor: colors.dangerSoft,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.28)',
  },
  disabled: {
    opacity: 0.55,
  },
  innerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  iconSlot: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    ...typography.bodyMedium,
    fontSize: 15,
  },
  labelSm: {
    fontSize: 13,
  },
});
