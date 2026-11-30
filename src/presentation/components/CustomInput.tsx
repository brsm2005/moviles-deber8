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
            hitSlop={10}
            style={styles.toggleButton}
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
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    gap: 6,
  },
  label: {
    ...typography.caption,
    color: colors.inkPrimary,
    fontWeight: '600',
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 52,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1.5,
    borderColor: colors.border,
    paddingHorizontal: spacing.sm,
  },
  inputFocused: {
    borderColor: colors.primary,
    backgroundColor: colors.surface,
  },
  inputError: {
    borderColor: colors.danger,
    backgroundColor: '#FFF5F5',
  },
  leftIcon: {
    marginRight: spacing.xs,
  },
  input: {
    flex: 1,
    ...typography.body,
    color: colors.inkPrimary,
    paddingVertical: spacing.xs,
  },
  toggleButton: {
    paddingLeft: spacing.xs,
  },
  errorText: {
    ...typography.micro,
    color: colors.danger,
  },
});
