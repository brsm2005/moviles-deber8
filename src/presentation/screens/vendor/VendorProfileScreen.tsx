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
  radii,
  shadows,
  spacing,
  typography,
} from '@/presentation/theme';
import {
  triggerErrorHaptic,
  triggerSuccessHaptic,
} from '@/presentation/utils/haptics';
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
      triggerSuccessHaptic();
      setFullName('');
      setEmail('');
      setPassword('');
    } catch {
      triggerErrorHaptic();
    }
  };

  return (
    <KeyboardAvoidingView style={styles.root} behavior="padding">
      <ScrollView
        style={styles.flex}
        contentContainerStyle={[
          styles.scrollRoot,
          { paddingBottom: Math.max(insets.bottom, spacing.xl) + spacing.lg },
        ]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        automaticallyAdjustKeyboardInsets
        showsVerticalScrollIndicator={false}
      >
        {/* Editorial Warm Profile Header */}
        <View style={[styles.header, { paddingTop: insets.top + spacing.md }]}>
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
                <RoleBadge role="vendor" compact tone="solid" />
              </View>
              <Text selectable style={styles.profileEmail} numberOfLines={1}>
                {user?.email ?? ''}
              </Text>
            </View>
          </View>

          <View style={styles.metricsStrip}>
            <View style={styles.metricCell}>
              <Text style={styles.metricValue}>{productsCount}</Text>
              <Text style={styles.metricLabel}>Artículos</Text>
            </View>
            <View style={styles.metricDivider} />
            <View style={styles.metricCell}>
              <Text style={styles.metricValue}>{conversationsCount}</Text>
              <Text style={styles.metricLabel}>Consultas</Text>
            </View>
            <View style={styles.metricDivider} />
            <View style={styles.metricCell}>
              <Text style={[styles.metricValue, styles.metricValueAccent]}>
                {vendors.length}
              </Text>
              <Text style={styles.metricLabel}>Equipo</Text>
            </View>
          </View>
        </View>

        <View style={styles.scrollContent}>
          {/* Private Vendor Creation Card */}
          <View style={[styles.card, shadows.sm]}>
            <View style={styles.cardTitleRow}>
              <View style={styles.sectionIconBox}>
                <UserPlus size={20} color={colors.primaryInk} />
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
              <ShieldCheck size={16} color={colors.primaryInk} />
              <Text style={styles.securityNoteText}>
                El registro público solo crea clientes. Esta sección es el único
                punto habilitado para dar de alta nuevos vendedores.
              </Text>
            </View>

            {successMessage ? (
              <View style={styles.successBanner}>
                <CheckCircle2 size={18} color={colors.primaryInk} />
                <Text selectable style={styles.successText}>
                  {successMessage}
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
                variant="primary"
                size="lg"
                loading={isCreating}
                leftIcon={<UserPlus size={18} color={colors.inkOnAccent} />}
                onPress={() => void handleCreateVendor()}
                style={styles.submitButton}
              />
            </View>
          </View>

          {/* Registered Vendors List */}
          <View style={[styles.card, shadows.sm]}>
            <View style={styles.cardTitleRow}>
              <View style={styles.sectionIconBox}>
                <Users size={19} color={colors.primaryInk} />
              </View>
              <View style={styles.cardTitleCopy}>
                <Text style={styles.cardTitle}>Equipo de vendedores</Text>
                <Text style={styles.cardSubtitle}>
                  Cuentas con permisos de gestión de catálogo y consultas.
                </Text>
              </View>
            </View>

            {isLoadingVendors ? (
              <View style={styles.loadingRow}>
                <ActivityIndicator size="small" color={colors.identity} />
                <Text style={styles.loadingText}>Cargando vendedores…</Text>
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
                        <Store size={16} color={colors.primaryInk} />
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
                        <Text
                          selectable
                          style={styles.vendorEmail}
                          numberOfLines={1}
                        >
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
  scrollRoot: {
    flexGrow: 1,
  },
  header: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: spacing.md,
    backgroundColor: colors.background,
  },
  profileHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: radii.md,
    borderCurve: 'continuous',
    backgroundColor: colors.identity,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  avatarText: {
    ...typography.title,
    fontSize: 20,
    color: colors.inkInverse,
  },
  profileInfo: {
    flex: 1,
    minWidth: 0,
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
    fontSize: 22,
    lineHeight: 28,
    color: colors.inkPrimary,
    flexShrink: 1,
  },
  profileEmail: {
    ...typography.caption,
    color: colors.inkSecondary,
  },
  metricsStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: spacing.sm,
  },
  metricCell: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: spacing.xs,
  },
  metricDivider: {
    width: 1,
    height: 28,
    backgroundColor: colors.borderSubtle,
  },
  metricValue: {
    ...typography.price,
    fontSize: 18,
    lineHeight: 22,
    color: colors.inkPrimary,
  },
  metricValueAccent: {
    color: colors.primaryInk,
  },
  metricLabel: {
    ...typography.micro,
    fontSize: 10,
    color: colors.inkMuted,
  },
  scrollContent: {
    padding: spacing.lg,
    gap: spacing.md,
    paddingBottom: spacing.xxl,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderCurve: 'continuous',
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
    borderRadius: radii.sm,
    borderCurve: 'continuous',
    backgroundColor: colors.vendorSoft,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  cardTitleCopy: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  cardTitle: {
    ...typography.cardHeading,
    color: colors.inkPrimary,
  },
  cardSubtitle: {
    ...typography.caption,
    color: colors.inkSecondary,
  },
  securityNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.xs,
    backgroundColor: colors.vendorSoft,
    padding: spacing.sm,
    borderRadius: radii.sm,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: colors.primaryBorder,
  },
  securityNoteText: {
    flex: 1,
    ...typography.micro,
    color: colors.primaryInk,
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
    borderRadius: radii.sm,
    borderCurve: 'continuous',
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
  },
  vendorAvatar: {
    width: 38,
    height: 38,
    borderRadius: radii.xs,
    borderCurve: 'continuous',
    backgroundColor: colors.vendorSoft,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  vendorCopy: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  vendorNameLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  vendorName: {
    ...typography.bodySemiBold,
    color: colors.inkPrimary,
    flexShrink: 1,
  },
  youBadge: {
    backgroundColor: colors.primary,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radii.pill,
    flexShrink: 0,
  },
  youBadgeText: {
    ...typography.micro,
    fontSize: 10,
    color: colors.inkOnAccent,
  },
  vendorEmail: {
    ...typography.micro,
    color: colors.inkSecondary,
  },
});
