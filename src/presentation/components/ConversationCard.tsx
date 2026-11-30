import { Image } from 'expo-image';
import { ChevronRight, Package } from 'lucide-react-native';
import { memo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { Conversation, UserRole } from '@/domain/entities';
import {
  colors,
  radii,
  shadows,
  spacing,
  typography,
} from '@/presentation/theme';
import { triggerLightImpact } from '@/presentation/utils/haptics';
import {
  formatConversationTimestamp,
  formatPrice,
  getInitials,
} from '@/shared';

import { RoleBadge } from './RoleBadge';

interface ConversationCardProps {
  conversation: Conversation;
  index: number;
  perspective: 'vendor' | 'client';
  onPress: (conversation: Conversation) => void;
}

export const ConversationCard = memo(function ConversationCard({
  conversation,
  perspective,
  onPress,
}: ConversationCardProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const otherUser =
    perspective === 'vendor' ? conversation.client : conversation.vendor;
  const counterpartyRole: UserRole =
    perspective === 'vendor' ? 'client' : 'vendor';
  const displayName =
    otherUser?.fullName ??
    (perspective === 'vendor' ? 'Cliente interesado' : 'Vendedor');
  const timestamp = formatConversationTimestamp(
    conversation.lastMessageAt ?? conversation.createdAt
  );
  const hasUnread = conversation.unreadCount > 0;
  const showImage = Boolean(conversation.product?.imageUrl) && !imageFailed;

  return (
    <Pressable
      onPress={() => {
        triggerLightImpact();
        onPress(conversation);
      }}
      accessibilityRole="button"
      accessibilityLabel={`Conversación con ${displayName}${conversation.product ? ` sobre ${conversation.product.name}` : ''}`}
      style={({ pressed }) => [
        styles.card,
        shadows.sm,
        hasUnread ? styles.unreadCard : undefined,
        pressed ? styles.pressed : undefined,
      ]}
    >
      <View style={styles.avatarStack}>
        {showImage ? (
          <Image
            source={{ uri: conversation.product!.imageUrl! }}
            style={styles.productThumb}
            contentFit="cover"
            transition={200}
            onError={() => setImageFailed(true)}
          />
        ) : (
          <View style={styles.productFallback}>
            <Package size={22} color={colors.inkMuted} strokeWidth={1.6} />
          </View>
        )}
        <View
          style={[
            styles.initialsBadge,
            counterpartyRole === 'vendor'
              ? styles.initialsBadgeVendor
              : styles.initialsBadgeClient,
          ]}
        >
          <Text style={styles.initialsText}>{getInitials(displayName)}</Text>
        </View>
      </View>

      <View style={styles.content}>
        {conversation.product ? (
          <View style={styles.productHeaderRow}>
            <Text style={styles.productName} numberOfLines={1}>
              {conversation.product.name}
            </Text>
            <Text style={styles.productPrice}>
              {formatPrice(
                conversation.product.price,
                conversation.product.currency
              )}
            </Text>
          </View>
        ) : null}

        <View style={styles.personRow}>
          <Text style={styles.personName} numberOfLines={1}>
            {displayName}
          </Text>
          <RoleBadge role={counterpartyRole} compact />
          <Text
            style={[
              styles.timestamp,
              hasUnread ? styles.timestampUnread : undefined,
            ]}
          >
            {timestamp}
          </Text>
        </View>

        <View style={styles.bottomRow}>
          <Text
            style={[
              styles.preview,
              hasUnread ? styles.previewUnread : undefined,
            ]}
            numberOfLines={1}
          >
            {conversation.lastMessagePreview ??
              'Nueva consulta iniciada sobre este producto'}
          </Text>

          {hasUnread ? (
            <View style={styles.unreadBadge}>
              <Text style={styles.unreadCount}>
                {conversation.unreadCount > 99
                  ? '99+'
                  : conversation.unreadCount}
              </Text>
            </View>
          ) : (
            <ChevronRight size={16} color={colors.inkMuted} />
          )}
        </View>
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderCurve: 'continuous',
    padding: spacing.sm,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    gap: spacing.sm,
  },
  unreadCard: {
    borderColor: colors.primaryBorder,
    backgroundColor: colors.surfaceElevated,
  },
  pressed: {
    opacity: 0.88,
    transform: [{ scale: 0.985 }],
  },
  avatarStack: {
    width: 62,
    height: 62,
    position: 'relative',
    flexShrink: 0,
  },
  productThumb: {
    width: 56,
    height: 56,
    borderRadius: radii.sm,
    borderCurve: 'continuous',
    backgroundColor: colors.surfaceMuted,
  },
  productFallback: {
    width: 56,
    height: 56,
    borderRadius: radii.sm,
    borderCurve: 'continuous',
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initialsBadge: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initialsBadgeVendor: {
    backgroundColor: colors.primary,
  },
  initialsBadgeClient: {
    backgroundColor: colors.identity,
  },
  initialsText: {
    ...typography.micro,
    fontSize: 9,
    color: colors.inkOnAccent,
  },
  content: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  productHeaderRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  productName: {
    flex: 1,
    minWidth: 0,
    ...typography.cardHeading,
    fontSize: 16,
    lineHeight: 21,
    color: colors.inkPrimary,
  },
  productPrice: {
    ...typography.price,
    fontSize: 13,
    lineHeight: 18,
    color: colors.inkPrimary,
    flexShrink: 0,
  },
  personRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  personName: {
    flexShrink: 1,
    minWidth: 0,
    ...typography.captionMedium,
    color: colors.inkSecondary,
  },
  timestamp: {
    ...typography.tabularMicro,
    color: colors.inkMuted,
    marginLeft: 'auto',
    flexShrink: 0,
  },
  timestampUnread: {
    color: colors.primaryInk,
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
    marginTop: 2,
  },
  preview: {
    flex: 1,
    minWidth: 0,
    ...typography.caption,
    fontSize: 13,
    color: colors.inkMuted,
  },
  previewUnread: {
    ...typography.captionMedium,
    color: colors.inkPrimary,
  },
  unreadBadge: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    paddingHorizontal: 6,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  unreadCount: {
    ...typography.tabularMicro,
    fontSize: 11,
    color: colors.inkOnAccent,
  },
});
