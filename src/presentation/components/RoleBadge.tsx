import { ShoppingBag, Store } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';

import type { UserRole } from '@/domain/entities';
import { colors, radii, spacing, typography } from '@/presentation/theme';
import { ROLE_LABELS } from '@/shared';

interface RoleBadgeProps {
  role: UserRole;
  compact?: boolean;
}

export function RoleBadge({ role, compact = false }: RoleBadgeProps) {
  const isVendor = role === 'vendor';
  const accentColor = isVendor ? colors.vendorAccent : colors.clientAccent;
  const surfaceColor = isVendor ? colors.vendorSoft : colors.clientSoft;

  return (
    <View
      style={[
        styles.badge,
        compact ? styles.compact : undefined,
        { backgroundColor: surfaceColor, borderColor: `${accentColor}30` },
      ]}
    >
      {isVendor ? (
        <Store size={compact ? 11 : 13} color={accentColor} />
      ) : (
        <ShoppingBag size={compact ? 11 : 13} color={accentColor} />
      )}
      <Text
        style={[
          styles.label,
          compact ? styles.compactLabel : undefined,
          { color: accentColor },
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
    gap: 5,
    paddingHorizontal: spacing.sm,
    paddingVertical: 5,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  compact: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    gap: 4,
  },
  label: {
    ...typography.micro,
    fontSize: 12,
    fontWeight: '700',
  },
  compactLabel: {
    fontSize: 10,
  },
});
