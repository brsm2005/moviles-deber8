import { LinearGradient } from 'expo-linear-gradient';
import { Link } from 'expo-router';
import {
  AlertCircle,
  ArrowRight,
  Lock,
  Mail,
  MessageSquareText,
} from 'lucide-react-native';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CustomButton, CustomInput } from '@/presentation/components';
import { useAuth } from '@/presentation/hooks';
import {
  colors,
  gradients,
  radii,
  shadows,
  spacing,
  typography,
} from '@/presentation/theme';

export function LoginScreen() {
  const insets = useSafeAreaInsets();
  const { login, isSubmitting, error, clearError } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleLogin = async () => {
    try {
      await login({ email, password });
    } catch {
      // Error state is handled cleanly by AuthContext
    }
  };

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={gradients.heroDark}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.hero, { paddingTop: insets.top + spacing.xl }]}
      >
        <Animated.View entering={FadeInDown.duration(360)} style={styles.brand}>
          <View style={styles.logoTile}>
            <MessageSquareText size={28} color={colors.inkInverse} />
          </View>
          <View style={styles.brandCopy}>
            <Text style={styles.brandName}>MarketChat</Text>
            <Text style={styles.brandTagline}>
              Consultas de productos en tiempo real
            </Text>
          </View>
        </Animated.View>
      </LinearGradient>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: Math.max(insets.bottom, spacing.xl) },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Animated.View
            entering={FadeInUp.duration(380).delay(80)}
            style={[styles.card, shadows.lg]}
          >
            <View style={styles.cardHeader}>
              <Text style={styles.title}>Bienvenido de nuevo</Text>
              <Text style={styles.subtitle}>
                Inicia sesión como cliente o vendedor para continuar tus
                conversaciones.
              </Text>
            </View>

            {error ? (
              <View style={styles.errorBanner}>
                <AlertCircle size={18} color={colors.danger} />
                <Text style={styles.errorBannerText}>{error}</Text>
              </View>
            ) : null}

            <View style={styles.form}>
              <CustomInput
                label="Correo electrónico"
                placeholder="nombre@ejemplo.com"
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                value={email}
                onChangeText={(value) => {
                  if (error) clearError();
                  setEmail(value);
                }}
                leftIcon={<Mail size={18} color={colors.inkMuted} />}
              />

              <CustomInput
                label="Contraseña"
                placeholder="••••••••"
                isPassword
                autoCapitalize="none"
                value={password}
                onChangeText={(value) => {
                  if (error) clearError();
                  setPassword(value);
                }}
                leftIcon={<Lock size={18} color={colors.inkMuted} />}
              />

              <CustomButton
                title="Iniciar sesión"
                onPress={() => void handleLogin()}
                loading={isSubmitting}
                size="lg"
                rightIcon={<ArrowRight size={18} color={colors.inkInverse} />}
                style={styles.submitButton}
              />
            </View>

            <View style={styles.footerRow}>
              <Text style={styles.footerPrompt}>¿Aún no tienes cuenta?</Text>
              <Link href="/(auth)/register" asChild>
                <Pressable hitSlop={8}>
                  <Text style={styles.footerLink}>Crear cuenta</Text>
                </Pressable>
              </Link>
            </View>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flex: {
    flex: 1,
  },
  hero: {
    paddingHorizontal: spacing.xl,
    paddingBottom: 68,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  logoTile: {
    width: 54,
    height: 54,
    borderRadius: radii.lg,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandCopy: {
    flex: 1,
    gap: 2,
  },
  brandName: {
    ...typography.display,
    color: colors.inkInverse,
  },
  brandTagline: {
    ...typography.caption,
    color: 'rgba(255, 255, 255, 0.78)',
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    marginTop: -40,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    padding: spacing.xl,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    gap: spacing.lg,
  },
  cardHeader: {
    gap: 6,
  },
  title: {
    ...typography.title,
    color: colors.inkPrimary,
  },
  subtitle: {
    ...typography.caption,
    color: colors.inkSecondary,
    lineHeight: 20,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.dangerSoft,
    padding: spacing.sm,
    borderRadius: radii.md,
  },
  errorBannerText: {
    flex: 1,
    ...typography.caption,
    color: colors.danger,
  },
  form: {
    gap: spacing.md,
  },
  submitButton: {
    marginTop: spacing.xs,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    paddingTop: spacing.xs,
  },
  footerPrompt: {
    ...typography.caption,
    color: colors.inkSecondary,
  },
  footerLink: {
    ...typography.caption,
    color: colors.primary,
    fontWeight: '700',
  },
});
