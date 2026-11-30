import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import {
  AlertCircle,
  Inbox,
  LogOut,
  Radio,
  Search,
  X,
} from 'lucide-react-native';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Conversation } from '@/domain/entities';
import {
  ConversationCard,
  EmptyState,
  RoleBadge,
} from '@/presentation/components';
import { useAuth, useConversations } from '@/presentation/hooks';
import {
  colors,
  gradients,
  radii,
  shadows,
  spacing,
  typography,
} from '@/presentation/theme';

type InboxFilter = 'all' | 'unread';
type ConversationsState = ReturnType<typeof useConversations>;

interface VendorInboxScreenProps {
  conversationsState?: ConversationsState;
}

export function VendorInboxScreen({
  conversationsState,
}: VendorInboxScreenProps) {
  if (conversationsState) {
    return <VendorInboxContent conversationsState={conversationsState} />;
  }
  return <StandaloneVendorInbox />;
}

function StandaloneVendorInbox() {
  const conversationsState = useConversations();
  return <VendorInboxContent conversationsState={conversationsState} />;
}

function VendorInboxContent({
  conversationsState,
}: {
  conversationsState: ConversationsState;
}) {
  const insets = useSafeAreaInsets();
  const { user, logout } = useAuth();
  const {
    conversations,
    totalUnread,
    isLoading,
    isRefreshing,
    error,
    refresh,
    reload,
  } = conversationsState;

  const [filter, setFilter] = useState<InboxFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredConversations = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return conversations.filter((item) => {
      if (filter === 'unread' && item.unreadCount === 0) {
        return false;
      }

      if (!query) {
        return true;
      }

      const clientName = item.client?.fullName.toLowerCase() ?? '';
      const productName = item.product?.name.toLowerCase() ?? '';
      const preview = item.lastMessagePreview?.toLowerCase() ?? '';

      return (
        clientName.includes(query) ||
        productName.includes(query) ||
        preview.includes(query)
      );
    });
  }, [conversations, filter, searchQuery]);

  const handleOpenConversation = (conversation: Conversation) => {
    router.push({
      pathname: '/(vendor)/chat/[conversationId]',
      params: { conversationId: conversation.id },
    });
  };

  return (
    <View style={styles.root}>
      {/* Vendor Emerald Gradient Header */}
      <LinearGradient
        colors={gradients.vendor}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.header, { paddingTop: insets.top + spacing.md }]}
      >
        <View style={styles.topBar}>
          <View style={styles.greetingBlock}>
            <Text style={styles.greetingSub}>
              Panel de {user?.fullName ?? 'Vendedor'}
            </Text>
            <Text style={styles.greetingTitle}>Bandeja de consultas</Text>
          </View>

          <View style={styles.topActions}>
            <RoleBadge role="vendor" compact />
            <Pressable
              onPress={() => void logout()}
              hitSlop={10}
              style={styles.logoutBtn}
              accessibilityLabel="Cerrar sesión"
            >
              <LogOut size={18} color={colors.inkInverse} />
            </Pressable>
          </View>
        </View>

        {/* Live Metrics Strip */}
        <View style={styles.metricsRow}>
          <View style={styles.metricCard}>
            <Text style={styles.metricValue}>{conversations.length}</Text>
            <Text style={styles.metricLabel}>Consultas</Text>
          </View>
          <View style={styles.metricCard}>
            <Text style={styles.metricValue}>{totalUnread}</Text>
            <Text style={styles.metricLabel}>Sin leer</Text>
          </View>
          <View style={styles.metricCard}>
            <View style={styles.liveRow}>
              <Radio size={14} color="#A7F3D0" />
              <Text style={styles.liveValue}>En vivo</Text>
            </View>
            <Text style={styles.metricLabel}>Realtime</Text>
          </View>
        </View>
      </LinearGradient>

      {/* Search + Filter pills */}
      <View style={styles.controlsBlock}>
        <View style={[styles.searchBox, shadows.sm]}>
          <Search size={18} color={colors.inkMuted} />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Filtrar por cliente o producto..."
            placeholderTextColor={colors.inkMuted}
            style={styles.searchInput}
          />
          {searchQuery.length > 0 ? (
            <Pressable onPress={() => setSearchQuery('')} hitSlop={8}>
              <X size={16} color={colors.inkMuted} />
            </Pressable>
          ) : null}
        </View>

        <View style={styles.filterPills}>
          <Pressable
            onPress={() => setFilter('all')}
            style={[
              styles.pill,
              filter === 'all' ? styles.pillActive : undefined,
            ]}
          >
            <Text
              style={[
                styles.pillText,
                filter === 'all' ? styles.pillTextActive : undefined,
              ]}
            >
              Todas ({conversations.length})
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setFilter('unread')}
            style={[
              styles.pill,
              filter === 'unread' ? styles.pillActive : undefined,
            ]}
          >
            <Text
              style={[
                styles.pillText,
                filter === 'unread' ? styles.pillTextActive : undefined,
              ]}
            >
              Sin leer ({totalUnread})
            </Text>
          </Pressable>
        </View>
      </View>

      {isLoading ? (
        <View style={styles.centerState}>
          <ActivityIndicator size="large" color={colors.vendorAccent} />
          <Text style={styles.loadingText}>Sincronizando bandeja...</Text>
        </View>
      ) : error ? (
        <EmptyState
          icon={<AlertCircle size={28} color={colors.danger} />}
          title="Error al cargar la bandeja"
          description={error}
          actionLabel="Reintentar"
          onAction={() => void reload()}
        />
      ) : (
        <FlatList
          data={filteredConversations}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={() => void refresh()}
              tintColor={colors.vendorAccent}
              colors={[colors.vendorAccent]}
            />
          }
          ListEmptyComponent={
            <EmptyState
              icon={<Inbox size={28} color={colors.vendorAccent} />}
              title={
                filter === 'unread'
                  ? '¡Todo al día!'
                  : 'Sin consultas de clientes todavía'
              }
              description={
                filter === 'unread'
                  ? 'Has respondido todos los mensajes pendientes.'
                  : 'Cuando un cliente consulte sobre uno de tus productos, la conversación aparecerá aquí al instante.'
              }
              actionLabel={filter === 'unread' ? 'Ver todas' : 'Actualizar'}
              onAction={() => {
                if (filter === 'unread') {
                  setFilter('all');
                } else {
                  void reload();
                }
              }}
            />
          }
          renderItem={({ item, index }) => (
            <ConversationCard
              conversation={item}
              index={index}
              perspective="vendor"
              onPress={handleOpenConversation}
            />
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    borderBottomLeftRadius: 26,
    borderBottomRightRadius: 26,
    gap: spacing.md,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
  greetingBlock: {
    flex: 1,
    gap: 2,
  },
  greetingSub: {
    ...typography.caption,
    color: 'rgba(255, 255, 255, 0.85)',
  },
  greetingTitle: {
    ...typography.title,
    color: colors.inkInverse,
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  logoutBtn: {
    width: 38,
    height: 38,
    borderRadius: radii.md,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    alignItems: 'center',
    justifyContent: 'center',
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
  liveRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  liveValue: {
    ...typography.bodyMedium,
    color: colors.inkInverse,
    fontWeight: '700',
  },
  metricLabel: {
    ...typography.micro,
    color: 'rgba(255, 255, 255, 0.82)',
  },
  controlsBlock: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    gap: spacing.sm,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    paddingHorizontal: spacing.sm,
    minHeight: 46,
  },
  searchInput: {
    flex: 1,
    ...typography.body,
    fontSize: 14,
    color: colors.inkPrimary,
    paddingVertical: spacing.xs,
  },
  filterPills: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  pill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pillActive: {
    backgroundColor: colors.vendorAccent,
    borderColor: colors.vendorAccent,
  },
  pillText: {
    ...typography.caption,
    color: colors.inkSecondary,
    fontWeight: '600',
  },
  pillTextActive: {
    color: colors.inkInverse,
  },
  listContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xl,
  },
  centerState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  loadingText: {
    ...typography.caption,
    color: colors.inkSecondary,
  },
});
