import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import {
  AlertCircle,
  ArrowLeft,
  MessageSquare,
  Send,
  Sparkles,
} from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Message, UserRole } from '@/domain/entities';
import { useAuth, useChat } from '@/presentation/hooks';
import {
  colors,
  gradients,
  radii,
  shadows,
  spacing,
  typography,
} from '@/presentation/theme';
import {
  formatDateDivider,
  isSameDay,
  MAX_MESSAGE_LENGTH,
} from '@/shared';

import { ChatBubble } from './ChatBubble';
import { EmptyState } from './EmptyState';
import { ProductHeaderCard } from './ProductHeaderCard';
import { RoleBadge } from './RoleBadge';
import { TypingIndicator } from './TypingIndicator';

interface ChatRoomViewProps {
  conversationId: string;
  perspective: UserRole;
  quickReplies: readonly string[];
}

export function ChatRoomView({
  conversationId,
  perspective,
  quickReplies,
}: ChatRoomViewProps) {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const {
    conversation,
    messages,
    isLoading,
    isSending,
    error,
    typingUser,
    sendMessage,
    notifyTyping,
    reload,
  } = useChat(conversationId);

  const [draft, setDraft] = useState('');
  const listRef = useRef<FlatList<Message>>(null);

  const counterparty =
    perspective === 'client' ? conversation?.vendor : conversation?.client;
  const counterpartyRole: UserRole =
    perspective === 'client' ? 'vendor' : 'client';
  const counterpartyName =
    counterparty?.fullName ??
    (perspective === 'client' ? 'Vendedor' : 'Cliente');
  const accentGradient =
    perspective === 'vendor' ? gradients.vendor : gradients.client;

  useEffect(() => {
    if (messages.length > 0) {
      const timer = setTimeout(() => {
        listRef.current?.scrollToEnd({ animated: true });
      }, 90);
      return () => clearTimeout(timer);
    }
  }, [messages.length, typingUser]);

  const handleTextChange = (text: string) => {
    setDraft(text);
    notifyTyping(text.trim().length > 0);
  };

  const handleSend = async (overrideText?: string) => {
    const content = (overrideText ?? draft).trim();
    if (!content) {
      return;
    }

    if (!overrideText) {
      setDraft('');
    }

    const ok = await sendMessage(content);
    if (!ok && !overrideText) {
      setDraft(content);
    }
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      {/* Top navigation header */}
      <View style={[styles.header, shadows.sm]}>
        <Pressable
          onPress={() => router.back()}
          hitSlop={10}
          style={styles.backButton}
          accessibilityLabel="Regresar"
        >
          <ArrowLeft size={21} color={colors.inkPrimary} />
        </Pressable>

        <View style={styles.headerMeta}>
          <View style={styles.headerNameRow}>
            <Text style={styles.headerTitle} numberOfLines={1}>
              {counterpartyName}
            </Text>
            <RoleBadge role={counterpartyRole} compact />
          </View>
          <View style={styles.liveRow}>
            <View style={styles.liveDot} />
            <Text style={styles.liveLabel}>
              {typingUser
                ? 'Escribiendo ahora...'
                : 'Chat en tiempo real activo'}
            </Text>
          </View>
        </View>
      </View>

      {/* Sticky Product context card */}
      <ProductHeaderCard
        product={conversation?.product}
        counterpartyLabel={
          perspective === 'client'
            ? 'Consulta de producto'
            : 'Consulta recibida'
        }
      />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 12}
      >
        {isLoading ? (
          <View style={styles.centerState}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={styles.loadingText}>Conectando al canal en vivo...</Text>
          </View>
        ) : error && messages.length === 0 ? (
          <View style={styles.centerState}>
            <EmptyState
              icon={<AlertCircle size={28} color={colors.danger} />}
              title="No se pudo abrir el chat"
              description={error}
              actionLabel="Reintentar"
              onAction={() => void reload()}
            />
          </View>
        ) : (
          <FlatList
            ref={listRef}
            data={messages}
            keyExtractor={(item) => item.id}
            contentContainerStyle={[
              styles.listContent,
              messages.length === 0 ? styles.listEmpty : undefined,
            ]}
            showsVerticalScrollIndicator={false}
            keyboardDismissMode="interactive"
            onContentSizeChange={() => {
              if (messages.length > 0) {
                listRef.current?.scrollToEnd({ animated: false });
              }
            }}
            ListEmptyComponent={
              <EmptyState
                icon={<MessageSquare size={28} color={colors.primary} />}
                title="Inicia la conversación"
                description={
                  perspective === 'client'
                    ? 'Pregunta sobre disponibilidad, garantía, envíos o detalles de este producto.'
                    : 'Responde rápido a tu cliente para cerrar la venta con confianza.'
                }
              />
            }
            renderItem={({ item, index }) => {
              const previous = index > 0 ? messages[index - 1] : null;
              const showDateDivider =
                !previous || !isSameDay(previous.createdAt, item.createdAt);

              return (
                <View>
                  {showDateDivider ? (
                    <View style={styles.dateDividerWrap}>
                      <View style={styles.dateDividerPill}>
                        <Text style={styles.dateDividerText}>
                          {formatDateDivider(item.createdAt)}
                        </Text>
                      </View>
                    </View>
                  ) : null}
                  <ChatBubble
                    message={item}
                    isOwn={item.senderId === user?.id}
                    senderRole={perspective}
                  />
                </View>
              );
            }}
          />
        )}

        <TypingIndicator visible={Boolean(typingUser)} userName={typingUser} />

        {error && messages.length > 0 ? (
          <View style={styles.inlineErrorBanner}>
            <AlertCircle size={14} color={colors.danger} />
            <Text style={styles.inlineErrorText} numberOfLines={2}>
              {error}
            </Text>
          </View>
        ) : null}

        {/* Quick replies strip when chat is fresh or empty draft */}
        {messages.length < 4 && quickReplies.length > 0 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.quickRepliesRow}
          >
            {quickReplies.map((reply) => (
              <Pressable
                key={reply}
                onPress={() => void handleSend(reply)}
                style={({ pressed }) => [
                  styles.quickChip,
                  pressed ? styles.quickChipPressed : undefined,
                ]}
              >
                <Sparkles size={12} color={colors.primary} />
                <Text style={styles.quickChipText}>{reply}</Text>
              </Pressable>
            ))}
          </ScrollView>
        ) : null}

        {/* Composer */}
        <View
          style={[
            styles.composerBar,
            { paddingBottom: Math.max(insets.bottom, spacing.sm) },
          ]}
        >
          <View style={styles.inputPill}>
            <TextInput
              value={draft}
              onChangeText={handleTextChange}
              placeholder="Escribe un mensaje..."
              placeholderTextColor={colors.inkMuted}
              multiline
              maxLength={MAX_MESSAGE_LENGTH}
              style={styles.textInput}
            />
          </View>

          <Pressable
            onPress={() => void handleSend()}
            disabled={!draft.trim() || isSending}
            accessibilityLabel="Enviar mensaje"
            style={({ pressed }) => [
              styles.sendPressable,
              (!draft.trim() || isSending) ? styles.sendDisabled : undefined,
              pressed ? styles.sendPressed : undefined,
            ]}
          >
            <LinearGradient
              colors={accentGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[styles.sendButton, shadows.sm]}
            >
              <Send size={18} color={colors.inkInverse} />
            </LinearGradient>
          </Pressable>
        </View>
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
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle,
    gap: spacing.sm,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerMeta: {
    flex: 1,
    gap: 2,
  },
  headerNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  headerTitle: {
    ...typography.heading,
    color: colors.inkPrimary,
    flexShrink: 1,
  },
  liveRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.onlineDot,
  },
  liveLabel: {
    ...typography.micro,
    color: colors.inkSecondary,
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
  listContent: {
    paddingVertical: spacing.sm,
  },
  listEmpty: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  dateDividerWrap: {
    alignItems: 'center',
    marginVertical: spacing.sm,
  },
  dateDividerPill: {
    backgroundColor: colors.surfaceMuted,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: radii.pill,
  },
  dateDividerText: {
    ...typography.micro,
    color: colors.inkSecondary,
  },
  inlineErrorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginHorizontal: spacing.md,
    marginBottom: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radii.sm,
    backgroundColor: colors.dangerSoft,
  },
  inlineErrorText: {
    flex: 1,
    ...typography.micro,
    color: colors.danger,
  },
  quickRepliesRow: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.xs,
    gap: spacing.xs,
  },
  quickChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: `${colors.primary}30`,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radii.pill,
  },
  quickChipPressed: {
    backgroundColor: colors.primarySoft,
  },
  quickChipText: {
    ...typography.micro,
    color: colors.primary,
    fontWeight: '600',
  },
  composerBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    backgroundColor: colors.surface,
    paddingTop: spacing.xs,
    paddingHorizontal: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
    gap: spacing.xs,
  },
  inputPill: {
    flex: 1,
    minHeight: 46,
    maxHeight: 120,
    backgroundColor: colors.surfaceSubtle,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: Platform.OS === 'ios' ? 10 : 6,
    justifyContent: 'center',
  },
  textInput: {
    ...typography.body,
    color: colors.inkPrimary,
    padding: 0,
    maxHeight: 96,
  },
  sendPressable: {
    marginBottom: 1,
  },
  sendDisabled: {
    opacity: 0.45,
  },
  sendPressed: {
    transform: [{ scale: 0.94 }],
  },
  sendButton: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
