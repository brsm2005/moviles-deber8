import { router } from 'expo-router';
import {
  AlertCircle,
  Inbox,
  LogOut,
  Search,
  X,
} from 'lucide-react-native';
import { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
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
  radii,
  spacing,
  typography,
} from '@/presentation/theme';
import {
  triggerLightImpact,
  triggerSelectionHaptic,
} from '@/presentation/utils/haptics';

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
  const [searchFocused, setSearchFocused] = useState(false);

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

  const handleOpenConversation = useCallback((conversation: Conversation) => {
    router.push({
      pathname: '/(vendor)/chat/[conversationId]',
      params: { conversationId: conversation.id },
    });
  }, []);

  const renderConversationItem = useCallback(
    ({ item, index }: { item: Conversation; index: number }) => (
      <ConversationCard
        conversation={item}
        index={index}
        perspective="vendor"
        onPress={handleOpenConversation}
      />
    ),
    [handleOpenConversation]
  );

  return (
    <KeyboardAvoidingView style={styles.root} behavior="padding">
      {/* Editorial Warm Header */}
      <View style={[styles.header, { paddingTop: insets.top + spacing.md }]}>
        <View style={styles.topBar}>
          <View style={styles.greetingBlock}>
            <Text style={styles.greetingSub} numberOfLines={1}>
              Atelier de {user?.fullName ?? 'Vendedor'}
            </Text>
            <Text style={styles.greetingTitle}>Bandeja de consultas</Text>
          </View>

          <View style={styles.topActions}>
            <RoleBadge role="vendor" compact tone="solid" />
            <Pressable
              onPress={() => {
                triggerLightImpact();
                void logout();
              }}
              hitSlop={8}
              pressRetentionOffset={14}
              style={({ pressed }) => [
                styles.logoutBtn,
                pressed ? styles.logoutBtnPressed : undefined,
              ]}
              accessibilityRole="button"
              accessibilityLabel="Cerrar sesión"
            >
              <LogOut size={18} color={colors.inkPrimary} />
            </Pressable>
          </View>
        </View>

        {/* Hairline Metrics Strip */}
        <View style={styles.metricsStrip}>
          <View style={styles.metricCell}>
            <Text style={styles.metricValue}>{conversations.length}</Text>
            <Text style={styles.metricLabel}>Hilos activos</Text>
          </View>
          <View style={styles.metricDivider} />
          <View style={styles.metricCell}>
            <Text
              style={[
                styles.metricValue,
                totalUnread > 0 ? styles.metricValueAccent : undefined,
              ]}
            >
              {totalUnread}
            </Text>
            <Text style={styles.metricLabel}>Sin leer</Text>
          </View>
          <View style={styles.metricDivider} />
          <View style={styles.metricCell}>
            <View style={styles.liveRow}>
              <View style={styles.liveDot} />
              <Text style={styles.liveValue}>En línea</Text>
            </View>
            <Text style={styles.metricLabel}>Tiempo real</Text>
          </View>
        </View>
      </View>

      {/* Search + Filter pills */}
      <View style={styles.controlsBlock}>
        <View
          style={[
            styles.searchBox,
            searchFocused ? styles.searchBoxFocused : undefined,
          ]}
        >
          <Search size={18} color={colors.inkMuted} />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setSearchFocused(false)}
            placeholder="Filtrar por cliente o artículo…"
            placeholderTextColor={colors.inkMuted}
            selectionColor={colors.primary}
            cursorColor={colors.primary}
            style={styles.searchInput}
          />
          {searchQuery.length > 0 ? (
            <Pressable
              onPress={() => setSearchQuery('')}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Limpiar filtro"
            >
              <X size={16} color={colors.inkMuted} />
            </Pressable>
          ) : null}
        </View>

        <View style={styles.filterPills}>
          <Pressable
            onPress={() => {
              triggerSelectionHaptic();
              setFilter('all');
            }}
            accessibilityRole="button"
            accessibilityState={{ selected: filter === 'all' }}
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
            onPress={() => {
              triggerSelectionHaptic();
              setFilter('unread');
            }}
            accessibilityRole="button"
            accessibilityState={{ selected: filter === 'unread' }}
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
          <ActivityIndicator size="large" color={colors.identity} />
          <Text style={styles.loadingText}>Sincronizando bandeja…</Text>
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
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          automaticallyAdjustKeyboardInsets
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={() => void refresh()}
              tintColor={colors.identity}
              colors={[colors.primary, colors.identity]}
            />
          }
          ListEmptyComponent={
            <EmptyState
              icon={<Inbox size={28} color={colors.primaryInk} />}
              title={
                filter === 'unread'
                  ? 'Todo al día'
                  : 'Sin consultas todavía'
              }
              description={
                filter === 'unread'
                  ? 'Has respondido todos los mensajes pendientes.'
                  : 'Cuando un cliente pregunte por uno de tus productos, el hilo aparecerá aquí al instante.'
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
          renderItem={renderConversationItem}
        />
      )}
    </KeyboardAvoidingView>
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
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: spacing.md,
    backgroundColor: colors.background,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
  greetingBlock: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  greetingSub: {
    ...typography.caption,
    color: colors.inkSecondary,
  },
  greetingTitle: {
    ...typography.display,
    fontSize: 26,
    lineHeight: 32,
    color: colors.inkPrimary,
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    flexShrink: 0,
  },
  logoutBtn: {
    width: 44,
    height: 44,
    borderRadius: radii.sm,
    borderCurve: 'continuous',
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoutBtnPressed: {
    opacity: 0.72,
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
  liveRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 22,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.onlineDot,
  },
  liveValue: {
    ...typography.bodySemiBold,
    fontSize: 13,
    color: colors.primaryInk,
  },
  metricLabel: {
    ...typography.micro,
    fontSize: 10,
    color: colors.inkMuted,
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
    backgroundColor: colors.surfaceSubtle,
    borderRadius: radii.md,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.sm,
    minHeight: 48,
  },
  searchBoxFocused: {
    borderColor: colors.primary,
    borderWidth: 1.5,
    backgroundColor: colors.surfaceElevated,
  },
  searchInput: {
    flex: 1,
    minWidth: 0,
    ...typography.body,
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
    minHeight: 38,
    justifyContent: 'center',
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pillActive: {
    backgroundColor: colors.identity,
    borderColor: colors.identity,
  },
  pillText: {
    ...typography.tabularMicro,
    fontSize: 12,
    color: colors.inkSecondary,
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
