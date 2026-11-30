import { Store, UserRound } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';

import type { UserRole } from '@/domain/entities';
import { colors, radii, spacing, typography } from '@/presentation/theme';
import { ROLE_LABELS } from '@/shared';

interface RoleBadgeProps {
  role: UserRole;
  compact?: boolean;
  tone?: 'soft' | 'solid';
}

export function RoleBadge({
  role,
  compact = false,
  tone = 'soft',
}: RoleBadgeProps) {
  const isVendor = role === 'vendor';

  const backgroundColor =
    tone === 'solid'
      ? isVendor
        ? colors.primary
        : colors.identity
      : isVendor
        ? colors.vendorSoft
        : colors.surfaceMuted;

  const borderColor =
    tone === 'solid'
      ? 'transparent'
      : isVendor
        ? colors.primaryBorder
        : colors.border;

  const foregroundColor =
    tone === 'solid'
      ? isVendor
        ? colors.inkOnAccent
        : colors.inkInverse
      : isVendor
        ? colors.vendorInk
        : colors.inkPrimary;

  return (
    <View
      style={[
        styles.badge,
        compact ? styles.compact : undefined,
        { backgroundColor, borderColor },
      ]}
    >
      {isVendor ? (
        <Store size={compact ? 11 : 13} color={foregroundColor} />
      ) : (
        <UserRound size={compact ? 11 : 13} color={foregroundColor} />
      )}
      <Text
        numberOfLines={1}
        style={[
          styles.label,
          compact ? styles.compactLabel : undefined,
          { color: foregroundColor },
        ]}
      >
        {ROLE_LABELS[role]}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    flexShrink: 0,
    gap: 5,
    paddingHorizontal: spacing.sm,
    paddingVertical: 5,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  compact: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    gap: 4,
  },
  label: {
    ...typography.micro,
    fontSize: 12,
  },
  compactLabel: {
    fontSize: 10,
  },
});
