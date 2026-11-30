import { Image } from 'expo-image';
import { ChevronRight, Package } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import type { Conversation } from '@/domain/entities';
import {
  colors,
  radii,
  shadows,
  spacing,
  typography,
} from '@/presentation/theme';
import {
  formatConversationTimestamp,
  formatPrice,
  getInitials,
} from '@/shared';

interface ConversationCardProps {
  conversation: Conversation;
  index: number;
  perspective: 'vendor' | 'client';
  onPress: (conversation: Conversation) => void;
}

export function ConversationCard({
  conversation,
  index,
  perspective,
  onPress,
}: ConversationCardProps) {
  const otherUser =
    perspective === 'vendor' ? conversation.client : conversation.vendor;
  const displayName =
    otherUser?.fullName ??
    (perspective === 'vendor' ? 'Cliente interesado' : 'Vendedor');
  const timestamp = formatConversationTimestamp(
    conversation.lastMessageAt ?? conversation.createdAt
  );
  const hasUnread = conversation.unreadCount > 0;

  return (
    <Animated.View
      entering={FadeInDown.delay(Math.min(index * 50, 250)).duration(280)}
    >
      <Pressable
        onPress={() => onPress(conversation)}
        style={({ pressed }) => [
          styles.card,
          shadows.sm,
          hasUnread ? styles.unreadCard : undefined,
          pressed ? styles.pressed : undefined,
        ]}
      >
        <View style={styles.avatarStack}>
          {conversation.product?.imageUrl ? (
            <Image
              source={{ uri: conversation.product.imageUrl }}
              style={styles.productThumb}
              contentFit="cover"
              transition={200}
            />
          ) : (
            <View style={styles.productFallback}>
              <Package size={22} color={colors.vendorAccent} />
            </View>
          )}
          <View style={styles.initialsBadge}>
            <Text style={styles.initialsText}>{getInitials(displayName)}</Text>
          </View>
        </View>

        <View style={styles.content}>
          <View style={styles.topRow}>
            <Text style={styles.personName} numberOfLines={1}>
              {displayName}
            </Text>
            <Text
              style={[
                styles.timestamp,
                hasUnread ? styles.timestampUnread : undefined,
              ]}
            >
              {timestamp}
            </Text>
          </View>

          {conversation.product ? (
            <View style={styles.productPillRow}>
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
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.sm,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    gap: spacing.sm,
  },
  unreadCard: {
    borderColor: `${colors.vendorAccent}45`,
    backgroundColor: '#FBFFFD',
  },
  pressed: {
    opacity: 0.9,
    transform: [{ scale: 0.99 }],
  },
  avatarStack: {
    width: 58,
    height: 58,
    position: 'relative',
  },
  productThumb: {
    width: 54,
    height: 54,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceMuted,
  },
  productFallback: {
    width: 54,
    height: 54,
    borderRadius: radii.md,
    backgroundColor: colors.vendorSoft,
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
    backgroundColor: colors.inkPrimary,
    borderWidth: 2,
    borderColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initialsText: {
    ...typography.micro,
    fontSize: 9,
    color: colors.inkInverse,
  },
  content: {
    flex: 1,
    gap: 4,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  personName: {
    flex: 1,
    ...typography.bodyMedium,
    color: colors.inkPrimary,
  },
  timestamp: {
    ...typography.micro,
    color: colors.inkMuted,
  },
  timestampUnread: {
    color: colors.vendorAccent,
    fontWeight: '700',
  },
  productPillRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  productName: {
    flex: 1,
    ...typography.micro,
    color: colors.primary,
    fontWeight: '700',
  },
  productPrice: {
    ...typography.micro,
    color: colors.inkSecondary,
    fontWeight: '700',
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  preview: {
    flex: 1,
    ...typography.caption,
    color: colors.inkSecondary,
  },
  previewUnread: {
    color: colors.inkPrimary,
    fontWeight: '600',
  },
  unreadBadge: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    paddingHorizontal: 6,
    backgroundColor: colors.vendorAccent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unreadCount: {
    ...typography.micro,
    fontSize: 11,
    color: colors.inkInverse,
    fontWeight: '700',
  },
});
