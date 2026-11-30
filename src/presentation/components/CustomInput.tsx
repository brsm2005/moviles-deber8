import { Eye, EyeOff } from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';

import { colors, radii, spacing, typography } from '@/presentation/theme';

interface CustomInputProps extends TextInputProps {
  label: string;
  leftIcon?: ReactNode;
  error?: string | null;
  isPassword?: boolean;
}

export function CustomInput({
  label,
  leftIcon,
  error,
  isPassword = false,
  onFocus,
  onBlur,
  style,
  ...rest
}: CustomInputProps) {
  const [isFocused, setIsFocused] = useState(false);
  const [obscureText, setObscureText] = useState(isPassword);

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <View
        style={[
          styles.inputWrapper,
          isFocused ? styles.inputFocused : undefined,
          error ? styles.inputError : undefined,
        ]}
      >
        {leftIcon ? <View style={styles.leftIcon}>{leftIcon}</View> : null}
        <TextInput
          {...rest}
          secureTextEntry={isPassword ? obscureText : rest.secureTextEntry}
          placeholderTextColor={colors.inkMuted}
          selectionColor={colors.primary}
          cursorColor={colors.primary}
          onFocus={(event) => {
            setIsFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setIsFocused(false);
            onBlur?.(event);
          }}
          style={[styles.input, style]}
        />
        {isPassword ? (
          <Pressable
            onPress={() => setObscureText((prev) => !prev)}
            hitSlop={12}
            pressRetentionOffset={16}
            style={styles.toggleButton}
            accessibilityRole="button"
            accessibilityLabel={
              obscureText ? 'Mostrar contraseña' : 'Ocultar contraseña'
            }
          >
            {obscureText ? (
              <Eye size={18} color={colors.inkMuted} />
            ) : (
              <EyeOff size={18} color={colors.primary} />
            )}
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <Text selectable style={styles.errorText}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    gap: 6,
  },
  label: {
    ...typography.label,
    color: colors.inkPrimary,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 50,
    borderRadius: radii.sm,
    borderCurve: 'continuous',
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.sm,
  },
  inputFocused: {
    borderWidth: 1.5,
    borderColor: colors.primary,
    backgroundColor: colors.surfaceElevated,
  },
  inputError: {
    borderWidth: 1.5,
    borderColor: colors.danger,
    backgroundColor: colors.dangerSoft,
  },
  leftIcon: {
    marginRight: spacing.xs,
    flexShrink: 0,
  },
  input: {
    flex: 1,
    minWidth: 0,
    ...typography.body,
    color: colors.inkPrimary,
    paddingVertical: spacing.xs,
  },
  toggleButton: {
    paddingLeft: spacing.xs,
    flexShrink: 0,
  },
  errorText: {
    ...typography.micro,
    color: colors.danger,
  },
});
