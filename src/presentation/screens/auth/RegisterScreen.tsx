import { LinearGradient } from 'expo-linear-gradient';
import { Link, router } from 'expo-router';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Lock,
  Mail,
  ShieldCheck,
  ShoppingBag,
  User as UserIcon,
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
import Animated, { FadeInUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AuthError } from '@/domain/errors';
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
      if (err instanceof AuthError && err.code === 'EMAIL_CONFIRMATION_REQUIRED') {
        clearError();
        setConfirmationMessage(err.message);
      }
    }
  };

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={gradients.heroDark}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.hero, { paddingTop: insets.top + spacing.md }]}
      >
        <Pressable
          onPress={() => router.back()}
          hitSlop={10}
          style={styles.backPill}
          accessibilityLabel="Volver a iniciar sesión"
        >
          <ArrowLeft size={18} color={colors.inkInverse} />
          <Text style={styles.backText}>Volver</Text>
        </Pressable>

        <View style={styles.heroCopy}>
          <Text style={styles.heroTitle}>Crea tu cuenta</Text>
          <Text style={styles.heroSubtitle}>
            Regístrate como cliente para explorar el catálogo y chatear en vivo
            con nuestros vendedores.
          </Text>
        </View>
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
            entering={FadeInUp.duration(340)}
            style={[styles.card, shadows.lg]}
          >
            {/* Account type notice: public registration is strictly Client */}
            <View style={styles.accountTypeBox}>
              <View style={styles.accountTypeIcon}>
                <ShoppingBag size={20} color={colors.clientAccent} />
              </View>
              <View style={styles.accountTypeCopy}>
                <View style={styles.accountTypeHeader}>
                  <Text style={styles.accountTypeTitle}>Cuenta de Cliente</Text>
                  <View style={styles.verifiedTag}>
                    <ShieldCheck size={12} color={colors.clientAccent} />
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
                <CheckCircle2 size={18} color={colors.success} />
                <Text style={styles.successText}>{confirmationMessage}</Text>
              </View>
            ) : null}

            {error ? (
              <View style={styles.errorBanner}>
                <AlertCircle size={18} color={colors.danger} />
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            <View style={styles.form}>
              <CustomInput
                label="Nombre completo"
                placeholder="Ej. María Fernanda López"
                autoCapitalize="words"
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
                <Pressable hitSlop={8}>
                  <Text style={styles.footerLink}>Inicia sesión</Text>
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
    paddingHorizontal: spacing.lg,
    paddingBottom: 56,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    gap: spacing.md,
  },
  backPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radii.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
  },
  backText: {
    ...typography.caption,
    color: colors.inkInverse,
    fontWeight: '600',
  },
  heroCopy: {
    gap: 4,
  },
  heroTitle: {
    ...typography.display,
    color: colors.inkInverse,
  },
  heroSubtitle: {
    ...typography.caption,
    color: 'rgba(255, 255, 255, 0.78)',
    lineHeight: 19,
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    marginTop: -32,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    gap: spacing.md,
  },
  accountTypeBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    backgroundColor: colors.clientSoft,
    borderRadius: radii.lg,
    padding: spacing.sm,
    borderWidth: 1,
    borderColor: 'rgba(79, 70, 229, 0.18)',
  },
  accountTypeIcon: {
    width: 40,
    height: 40,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  accountTypeCopy: {
    flex: 1,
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
    ...typography.bodyMedium,
    fontSize: 14,
    color: colors.inkPrimary,
  },
  verifiedTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.surface,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.pill,
  },
  verifiedTagText: {
    ...typography.micro,
    fontSize: 10,
    color: colors.clientAccent,
  },
  accountTypeDescription: {
    ...typography.micro,
    color: colors.inkSecondary,
    fontWeight: '400',
    lineHeight: 16,
  },
  successBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.successSoft,
    padding: spacing.sm,
    borderRadius: radii.md,
  },
  successText: {
    flex: 1,
    ...typography.caption,
    color: colors.vendorAccent,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.dangerSoft,
    padding: spacing.sm,
    borderRadius: radii.md,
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
    ...typography.caption,
    color: colors.primary,
    fontWeight: '700',
  },
});
