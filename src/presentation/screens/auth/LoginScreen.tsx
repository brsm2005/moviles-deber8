import { Link } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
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
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, {
  Easing,
  FadeInDown,
  FadeInUp,
  ReduceMotion,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CustomButton, CustomInput } from '@/presentation/components';
import { useAuth } from '@/presentation/hooks';
import {
  colors,
  radii,
  shadows,
  spacing,
  typography,
} from '@/presentation/theme';

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);
const HERO_ENTER = FadeInDown.duration(300)
  .easing(EASE_OUT)
  .reduceMotion(ReduceMotion.System);
const CARD_ENTER = FadeInUp.duration(320)
  .delay(70)
  .easing(EASE_OUT)
  .reduceMotion(ReduceMotion.System);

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
    <KeyboardAvoidingView style={styles.root} behavior="padding">
      <StatusBar style="light" />
      <ScrollView
        style={styles.flex}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, spacing.xl) + spacing.md },
        ]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        automaticallyAdjustKeyboardInsets
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        <View style={[styles.hero, { paddingTop: insets.top + spacing.xl }]}>
          <Animated.View entering={HERO_ENTER} style={styles.brand}>
            <View style={styles.logoTile}>
              <MessageSquareText
                size={26}
                color={colors.inkInverse}
                strokeWidth={1.7}
              />
            </View>
            <View style={styles.brandCopy}>
              <Text style={styles.brandName}>MarketChat</Text>
              <Text style={styles.brandTagline}>
                Catálogo editorial y consultas directas
              </Text>
            </View>
          </Animated.View>
        </View>

        <View style={styles.cardWrap}>
          <Animated.View entering={CARD_ENTER} style={[styles.card, shadows.lg]}>
            <View style={styles.cardHeader}>
              <Text style={styles.title}>Bienvenido de nuevo</Text>
              <Text style={styles.subtitle}>
                Inicia sesión como cliente o vendedor para retomar tus
                conversaciones y acuerdos.
              </Text>
            </View>

            {error ? (
              <View style={styles.errorBanner}>
                <AlertCircle size={18} color={colors.danger} />
                <Text selectable style={styles.errorBannerText}>
                  {error}
                </Text>
              </View>
            ) : null}

            <View style={styles.form}>
              <CustomInput
                label="Correo electrónico"
                placeholder="nombre@ejemplo.com"
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                returnKeyType="next"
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
                returnKeyType="done"
                onSubmitEditing={() => void handleLogin()}
                value={password}
                onChangeText={(value) => {
                  if (error) clearError();
                  setPassword(value);
                }}
                leftIcon={<Lock size={18} color={colors.inkMuted} />}
              />

              <CustomButton
                title="Iniciar sesión"
                variant="primary"
                onPress={() => void handleLogin()}
                loading={isSubmitting}
                size="lg"
                rightIcon={<ArrowRight size={18} color={colors.inkOnAccent} />}
                style={styles.submitButton}
              />
            </View>

            <View style={styles.footerRow}>
              <Text style={styles.footerPrompt}>¿Aún no tienes cuenta?</Text>
              <Link href="/(auth)/register" asChild>
                <Pressable hitSlop={10}>
                  <Text style={styles.footerLink}>Crear cuenta</Text>
                </Pressable>
              </Link>
            </View>
          </Animated.View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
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
  scrollContent: {
    flexGrow: 1,
  },
  hero: {
    backgroundColor: colors.identity,
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xl,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  logoTile: {
    width: 54,
    height: 54,
    borderRadius: radii.md,
    borderCurve: 'continuous',
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  brandCopy: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  brandName: {
    ...typography.display,
    color: colors.inkInverse,
  },
  brandTagline: {
    ...typography.editorialItalic,
    fontSize: 14,
    color: colors.chatOwnMeta,
  },
  cardWrap: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xl,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    borderCurve: 'continuous',
    padding: spacing.xl,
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
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.dangerSoft,
    borderWidth: 1,
    borderColor: colors.dangerBorder,
    padding: spacing.sm,
    borderRadius: radii.sm,
    borderCurve: 'continuous',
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
    paddingTop: spacing.xxs,
  },
  footerPrompt: {
    ...typography.caption,
    color: colors.inkSecondary,
  },
  footerLink: {
    ...typography.captionMedium,
    color: colors.primaryInk,
  },
});
