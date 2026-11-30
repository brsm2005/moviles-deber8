import { LinearGradient } from 'expo-linear-gradient';
import {
  AlertCircle,
  CheckCircle2,
  Lock,
  LogOut,
  Mail,
  ShieldCheck,
  Store,
  User as UserIcon,
  UserPlus,
  Users,
} from 'lucide-react-native';
import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  CustomButton,
  CustomInput,
  RoleBadge,
} from '@/presentation/components';
import { useAuth, useVendorManagement } from '@/presentation/hooks';
import {
  colors,
  gradients,
  radii,
  shadows,
  spacing,
  typography,
} from '@/presentation/theme';
import { getInitials } from '@/shared';

interface VendorProfileScreenProps {
  productsCount: number;
  conversationsCount: number;
}

export function VendorProfileScreen({
  productsCount,
  conversationsCount,
}: VendorProfileScreenProps) {
  const insets = useSafeAreaInsets();
  const { user, logout, isSubmitting: isLoggingOut } = useAuth();
  const {
    vendors,
    isLoadingVendors,
    isCreating,
    error,
    successMessage,
    clearFeedback,
    createVendor,
  } = useVendorManagement();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleCreateVendor = async () => {
    try {
      await createVendor({
        fullName,
        email,
        password,
      });
      setFullName('');
      setEmail('');
      setPassword('');
    } catch {
      // Error feedback is handled cleanly by useVendorManagement
    }
  };

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={gradients.vendor}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.header, { paddingTop: insets.top + spacing.md }]}
      >
        <View style={styles.profileHeaderRow}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {getInitials(user?.fullName ?? 'Vendedor')}
            </Text>
          </View>

          <View style={styles.profileInfo}>
            <View style={styles.nameRow}>
              <Text style={styles.profileName} numberOfLines={1}>
                {user?.fullName ?? 'Vendedor'}
              </Text>
              <RoleBadge role="vendor" compact />
            </View>
            <Text style={styles.profileEmail} numberOfLines={1}>
              {user?.email ?? ''}
            </Text>
          </View>
        </View>

        <View style={styles.metricsRow}>
          <View style={styles.metricCard}>
            <Text style={styles.metricValue}>{productsCount}</Text>
            <Text style={styles.metricLabel}>Productos</Text>
          </View>
          <View style={styles.metricCard}>
            <Text style={styles.metricValue}>{conversationsCount}</Text>
            <Text style={styles.metricLabel}>Consultas</Text>
          </View>
          <View style={styles.metricCard}>
            <Text style={styles.metricValue}>{vendors.length}</Text>
            <Text style={styles.metricLabel}>Vendedores</Text>
          </View>
        </View>
      </LinearGradient>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Private Vendor Creation Card */}
          <View style={[styles.card, shadows.md]}>
            <View style={styles.cardTitleRow}>
              <View style={styles.sectionIconBox}>
                <UserPlus size={20} color={colors.vendorAccent} />
              </View>
              <View style={styles.cardTitleCopy}>
                <Text style={styles.cardTitle}>Crear cuenta de vendedor</Text>
                <Text style={styles.cardSubtitle}>
                  Registra un nuevo vendedor autorizado sin cerrar tu sesión
                  actual.
                </Text>
              </View>
            </View>

            <View style={styles.securityNote}>
              <ShieldCheck size={16} color={colors.vendorAccent} />
              <Text style={styles.securityNoteText}>
                El registro público solo crea clientes. Esta sección es el único
                punto habilitado para dar de alta nuevos vendedores.
              </Text>
            </View>

            {successMessage ? (
              <View style={styles.successBanner}>
                <CheckCircle2 size={18} color={colors.vendorAccent} />
                <Text style={styles.successText}>{successMessage}</Text>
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
                label="Nombre completo del vendedor"
                placeholder="Ej. Carlos Andrés Mejía"
                autoCapitalize="words"
                value={fullName}
                onChangeText={(value) => {
                  if (error || successMessage) clearFeedback();
                  setFullName(value);
                }}
                leftIcon={<UserIcon size={18} color={colors.inkMuted} />}
              />

              <CustomInput
                label="Correo electrónico"
                placeholder="vendedor@tienda.com"
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                value={email}
                onChangeText={(value) => {
                  if (error || successMessage) clearFeedback();
                  setEmail(value);
                }}
                leftIcon={<Mail size={18} color={colors.inkMuted} />}
              />

              <CustomInput
                label="Contraseña inicial"
                placeholder="Mínimo 6 caracteres"
                isPassword
                autoCapitalize="none"
                value={password}
                onChangeText={(value) => {
                  if (error || successMessage) clearFeedback();
                  setPassword(value);
                }}
                leftIcon={<Lock size={18} color={colors.inkMuted} />}
              />

              <CustomButton
                title="Registrar nuevo vendedor"
                variant="vendor"
                size="lg"
                loading={isCreating}
                leftIcon={<UserPlus size={18} color={colors.inkInverse} />}
                onPress={() => void handleCreateVendor()}
                style={styles.submitButton}
              />
            </View>
          </View>

          {/* Registered Vendors List */}
          <View style={[styles.card, shadows.sm]}>
            <View style={styles.cardTitleRow}>
              <View style={styles.sectionIconBox}>
                <Users size={19} color={colors.vendorAccent} />
              </View>
              <View style={styles.cardTitleCopy}>
                <Text style={styles.cardTitle}>Equipo de vendedores</Text>
                <Text style={styles.cardSubtitle}>
                  Cuentas con permisos de gestión de productos y consultas.
                </Text>
              </View>
            </View>

            {isLoadingVendors ? (
              <View style={styles.loadingRow}>
                <ActivityIndicator size="small" color={colors.vendorAccent} />
                <Text style={styles.loadingText}>Cargando vendedores...</Text>
              </View>
            ) : vendors.length === 0 ? (
              <Text style={styles.emptyTeamText}>
                No se encontraron otros vendedores registrados.
              </Text>
            ) : (
              <View style={styles.vendorList}>
                {vendors.map((vendor) => {
                  const isCurrent = vendor.id === user?.id;
                  return (
                    <View key={vendor.id} style={styles.vendorRow}>
                      <View style={styles.vendorAvatar}>
                        <Store size={16} color={colors.vendorAccent} />
                      </View>
                      <View style={styles.vendorCopy}>
                        <View style={styles.vendorNameLine}>
                          <Text style={styles.vendorName} numberOfLines={1}>
                            {vendor.fullName}
                          </Text>
                          {isCurrent ? (
                            <View style={styles.youBadge}>
                              <Text style={styles.youBadgeText}>Tú</Text>
                            </View>
                          ) : null}
                        </View>
                        <Text style={styles.vendorEmail} numberOfLines={1}>
                          {vendor.email}
                        </Text>
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
          </View>

          {/* Sign Out */}
          <CustomButton
            title="Cerrar sesión"
            variant="danger"
            size="md"
            loading={isLoggingOut}
            leftIcon={<LogOut size={17} color={colors.danger} />}
            onPress={() => void logout()}
          />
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
  header: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    borderBottomLeftRadius: 26,
    borderBottomRightRadius: 26,
    gap: spacing.md,
  },
  profileHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  avatar: {
    width: 54,
    height: 54,
    borderRadius: radii.lg,
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    ...typography.heading,
    fontSize: 19,
    color: colors.inkInverse,
    fontWeight: '800',
  },
  profileInfo: {
    flex: 1,
    gap: 4,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    flexWrap: 'wrap',
  },
  profileName: {
    ...typography.title,
    fontSize: 20,
    color: colors.inkInverse,
    flexShrink: 1,
  },
  profileEmail: {
    ...typography.caption,
    color: 'rgba(255, 255, 255, 0.84)',
  },
  metricsRow: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  metricCard: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    borderRadius: radii.md,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
    gap: 2,
  },
  metricValue: {
    ...typography.heading,
    color: colors.inkInverse,
    fontWeight: '800',
  },
  metricLabel: {
    ...typography.micro,
    color: 'rgba(255, 255, 255, 0.82)',
  },
  scrollContent: {
    padding: spacing.lg,
    gap: spacing.md,
    paddingBottom: spacing.xxl,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    gap: spacing.md,
  },
  cardTitleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  sectionIconBox: {
    width: 40,
    height: 40,
    borderRadius: radii.md,
    backgroundColor: colors.vendorSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitleCopy: {
    flex: 1,
    gap: 2,
  },
  cardTitle: {
    ...typography.heading,
    color: colors.inkPrimary,
  },
  cardSubtitle: {
    ...typography.caption,
    color: colors.inkSecondary,
    lineHeight: 18,
  },
  securityNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.xs,
    backgroundColor: colors.vendorSoft,
    padding: spacing.sm,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: 'rgba(5, 150, 105, 0.18)',
  },
  securityNoteText: {
    flex: 1,
    ...typography.micro,
    color: colors.vendorAccent,
    fontWeight: '500',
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
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.xs,
  },
  loadingText: {
    ...typography.caption,
    color: colors.inkSecondary,
  },
  emptyTeamText: {
    ...typography.caption,
    color: colors.inkSecondary,
  },
  vendorList: {
    gap: spacing.xs,
  },
  vendorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.sm,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  vendorAvatar: {
    width: 36,
    height: 36,
    borderRadius: radii.sm,
    backgroundColor: colors.vendorSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  vendorCopy: {
    flex: 1,
    gap: 2,
  },
  vendorNameLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  vendorName: {
    ...typography.bodyMedium,
    fontSize: 14,
    color: colors.inkPrimary,
    flexShrink: 1,
  },
  youBadge: {
    backgroundColor: colors.vendorAccent,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: radii.pill,
  },
  youBadgeText: {
    ...typography.micro,
    fontSize: 10,
    color: colors.inkInverse,
  },
  vendorEmail: {
    ...typography.micro,
    color: colors.inkSecondary,
    fontWeight: '400',
  },
});
