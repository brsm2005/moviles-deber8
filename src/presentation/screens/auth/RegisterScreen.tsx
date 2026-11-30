import { Link, router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Compass,
  Lock,
  Mail,
  ShieldCheck,
  User as UserIcon,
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
  FadeInUp,
  ReduceMotion,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AuthError } from '@/domain/errors';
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
const CARD_ENTER = FadeInUp.duration(300)
  .easing(EASE_OUT)
  .reduceMotion(ReduceMotion.System);

export function RegisterScreen() {
  const insets = useSafeAreaInsets();
  const { register, isSubmitting, error, clearError } = useAuth();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmationMessage, setConfirmationMessage] = useState<string | null>(
    null
  );

  const handleRegister = async () => {
    setConfirmationMessage(null);
    try {
      await register({
        fullName,
        email,
        password,
      });
    } catch (err) {
      if (
        err instanceof AuthError &&
        err.code === 'EMAIL_CONFIRMATION_REQUIRED'
      ) {
        clearError();
        setConfirmationMessage(err.message);
      }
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
        <View style={[styles.hero, { paddingTop: insets.top + spacing.md }]}>
          <Pressable
            onPress={() => router.back()}
            hitSlop={10}
            style={({ pressed }) => [
              styles.backPill,
              pressed ? styles.backPillPressed : undefined,
            ]}
            accessibilityRole="button"
            accessibilityLabel="Volver a iniciar sesión"
          >
            <ArrowLeft size={16} color={colors.inkInverse} />
            <Text style={styles.backText}>Volver</Text>
          </Pressable>

          <View style={styles.heroCopy}>
            <Text style={styles.heroTitle}>Crea tu cuenta</Text>
            <Text style={styles.heroSubtitle}>
              Explora el catálogo y conversa en tiempo real con cada vendedor.
            </Text>
          </View>
        </View>

        <View style={styles.cardWrap}>
          <Animated.View entering={CARD_ENTER} style={[styles.card, shadows.lg]}>
            {/* Account type notice: public registration is strictly Client */}
            <View style={styles.accountTypeBox}>
              <View style={styles.accountTypeIcon}>
                <Compass size={20} color={colors.inkPrimary} strokeWidth={1.7} />
              </View>
              <View style={styles.accountTypeCopy}>
                <View style={styles.accountTypeHeader}>
                  <Text style={styles.accountTypeTitle}>Cuenta de Cliente</Text>
                  <View style={styles.verifiedTag}>
                    <ShieldCheck size={12} color={colors.primaryInk} />
                    <Text style={styles.verifiedTagText}>Registro público</Text>
                  </View>
                </View>
                <Text style={styles.accountTypeDescription}>
                  Las cuentas de vendedor son privadas y solo pueden ser creadas
                  desde el perfil de un vendedor autorizado.
                </Text>
              </View>
            </View>

            {confirmationMessage ? (
              <View style={styles.successBanner}>
                <CheckCircle2 size={18} color={colors.primaryInk} />
                <Text selectable style={styles.successText}>
                  {confirmationMessage}
                </Text>
              </View>
            ) : null}

            {error ? (
              <View style={styles.errorBanner}>
                <AlertCircle size={18} color={colors.danger} />
                <Text selectable style={styles.errorText}>
                  {error}
                </Text>
              </View>
            ) : null}

            <View style={styles.form}>
              <CustomInput
                label="Nombre completo"
                placeholder="Ej. María Fernanda López"
                autoCapitalize="words"
                returnKeyType="next"
                value={fullName}
                onChangeText={(value) => {
                  if (error) clearError();
                  setFullName(value);
                }}
                leftIcon={<UserIcon size={18} color={colors.inkMuted} />}
              />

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
                placeholder="Mínimo 6 caracteres"
                isPassword
                autoCapitalize="none"
                returnKeyType="done"
                onSubmitEditing={() => void handleRegister()}
                value={password}
                onChangeText={(value) => {
                  if (error) clearError();
                  setPassword(value);
                }}
                leftIcon={<Lock size={18} color={colors.inkMuted} />}
              />

              <CustomButton
                title="Crear cuenta de Cliente"
                variant="primary"
                onPress={() => void handleRegister()}
                loading={isSubmitting}
                size="lg"
                style={styles.submitButton}
              />
            </View>

            <View style={styles.footerRow}>
              <Text style={styles.footerPrompt}>¿Ya tienes una cuenta?</Text>
              <Link href="/(auth)/login" asChild>
                <Pressable hitSlop={10}>
                  <Text style={styles.footerLink}>Inicia sesión</Text>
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
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xl,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    gap: spacing.md,
  },
  backPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 8,
    minHeight: 38,
    borderRadius: radii.pill,
    backgroundColor: 'rgba(233, 220, 195, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(233, 220, 195, 0.24)',
  },
  backPillPressed: {
    opacity: 0.75,
  },
  backText: {
    ...typography.captionMedium,
    color: colors.inkInverse,
  },
  heroCopy: {
    gap: 4,
  },
  heroTitle: {
    ...typography.display,
    color: colors.inkInverse,
  },
  heroSubtitle: {
    ...typography.editorialItalic,
    fontSize: 14,
    color: colors.chatOwnMeta,
  },
  cardWrap: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    borderCurve: 'continuous',
    padding: spacing.lg,
    gap: spacing.md,
  },
  accountTypeBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.md,
    borderCurve: 'continuous',
    padding: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  accountTypeIcon: {
    width: 40,
    height: 40,
    borderRadius: radii.sm,
    borderCurve: 'continuous',
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  accountTypeCopy: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  accountTypeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
    flexWrap: 'wrap',
  },
  accountTypeTitle: {
    ...typography.bodySemiBold,
    color: colors.inkPrimary,
  },
  verifiedTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.vendorSoft,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.pill,
    flexShrink: 0,
  },
  verifiedTagText: {
    ...typography.micro,
    fontSize: 10,
    color: colors.primaryInk,
  },
  accountTypeDescription: {
    ...typography.micro,
    color: colors.inkSecondary,
  },
  successBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.vendorSoft,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    padding: spacing.sm,
    borderRadius: radii.sm,
    borderCurve: 'continuous',
  },
  successText: {
    flex: 1,
    ...typography.caption,
    color: colors.primaryInk,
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
  errorText: {
    flex: 1,
    ...typography.caption,
    color: colors.danger,
  },
  form: {
    gap: spacing.sm,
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
