import { router } from 'expo-router';
import {
  AlertCircle,
  ArrowLeft,
  MessageSquare,
  Send,
  Sparkles,
} from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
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
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Message, UserRole } from '@/domain/entities';
import { useAuth, useChat, useKeyboardVisible } from '@/presentation/hooks';
import {
  colors,
  motion,
  radii,
  shadows,
  spacing,
  typography,
} from '@/presentation/theme';
import {
  triggerLightImpact,
  triggerSelectionHaptic,
} from '@/presentation/utils/haptics';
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

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);
const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function ChatRoomView({
  conversationId,
  perspective,
  quickReplies,
}: ChatRoomViewProps) {
  const insets = useSafeAreaInsets();
  const reducedMotion = useReducedMotion();
  const keyboardVisible = useKeyboardVisible();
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
  const [composerFocused, setComposerFocused] = useState(false);
  const listRef = useRef<FlatList<Message>>(null);

  // Track initial message IDs so only newly arriving/sent messages animate & trigger light haptics
  const initialIdsRef = useRef<Set<string> | null>(null);
  const sendScale = useSharedValue(1);

  useEffect(() => {
    if (!isLoading && initialIdsRef.current === null) {
      initialIdsRef.current = new Set(messages.map((m) => m.id));
    }
  }, [isLoading, messages]);

  const counterparty =
    perspective === 'client' ? conversation?.vendor : conversation?.client;
  const counterpartyRole: UserRole =
    perspective === 'client' ? 'vendor' : 'client';
  const counterpartyName =
    counterparty?.fullName ??
    (perspective === 'client' ? 'Vendedor' : 'Cliente');

  useEffect(() => {
    if (messages.length > 0) {
      const timer = setTimeout(() => {
        listRef.current?.scrollToEnd({ animated: true });
      }, 90);
      return () => clearTimeout(timer);
    }
  }, [keyboardVisible, messages.length, typingUser]);

  const handleTextChange = (text: string) => {
    setDraft(text);
    notifyTyping(text.trim().length > 0);
  };

  const handleSend = useCallback(
    async (overrideText?: string) => {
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
    },
    [draft, sendMessage]
  );

  const sendBtnAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: sendScale.get() }],
  }));

  const canSend = draft.trim().length > 0 && !isSending;

  const renderMessageItem = useCallback(
    ({ item, index }: { item: Message; index: number }) => {
      const previous = index > 0 ? messages[index - 1] : null;
      const showDateDivider =
        !previous || !isSameDay(previous.createdAt, item.createdAt);
      const isOwn = item.senderId === user?.id;
      const showSenderRole =
        !isOwn && (showDateDivider || previous?.senderId !== item.senderId);
      const isNew =
        initialIdsRef.current !== null && !initialIdsRef.current.has(item.id);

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
            isOwn={isOwn}
            counterpartyRole={counterpartyRole}
            showSenderRole={showSenderRole}
            isNew={isNew}
          />
        </View>
      );
    },
    [counterpartyRole, messages, user?.id]
  );

  return (
    <KeyboardAvoidingView
      style={[styles.root, { paddingTop: insets.top }]}
      behavior="padding"
    >
      {/* Editorial Top Header */}
      <View style={styles.header}>
        <Pressable
          onPress={() => {
            triggerLightImpact();
            router.back();
          }}
          hitSlop={10}
          pressRetentionOffset={14}
          style={({ pressed }) => [
            styles.backButton,
            pressed ? styles.backButtonPressed : undefined,
          ]}
          accessibilityRole="button"
          accessibilityLabel="Regresar"
        >
          <ArrowLeft size={20} color={colors.inkPrimary} />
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
            <Text style={styles.liveLabel} numberOfLines={1}>
              {typingUser
                ? 'Escribiendo ahora…'
                : 'En línea · Conversación directa'}
            </Text>
          </View>
        </View>
      </View>

      {/* Collapsible Contextual Product Card */}
      <ProductHeaderCard
        key={conversation?.product?.id ?? 'product-card'}
        product={conversation?.product}
        counterpartyLabel={
          perspective === 'client' ? 'Artículo consultado' : 'Consulta activa'
        }
      />

      <View style={styles.flex}>
        {isLoading ? (
          <View style={styles.centerState}>
            <ActivityIndicator size="large" color={colors.identity} />
            <Text style={styles.loadingText}>Conectando conversación…</Text>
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
            style={styles.flex}
            contentContainerStyle={[
              styles.listContent,
              messages.length === 0 ? styles.listEmpty : undefined,
            ]}
            showsVerticalScrollIndicator={false}
            keyboardDismissMode="interactive"
            keyboardShouldPersistTaps="handled"
            onContentSizeChange={() => {
              if (messages.length > 0) {
                listRef.current?.scrollToEnd({ animated: false });
              }
            }}
            ListEmptyComponent={
              <EmptyState
                icon={<MessageSquare size={28} color={colors.primaryInk} />}
                title="Inicia la conversación"
                description={
                  perspective === 'client'
                    ? 'Consulta directamente por disponibilidad, acabados, entrega o acuerda los detalles con el vendedor.'
                    : 'Responde directamente a tu cliente para resolver dudas y coordinar el acuerdo.'
                }
              />
            }
            renderItem={renderMessageItem}
          />
        )}

        <TypingIndicator visible={Boolean(typingUser)} userName={typingUser} />

        {error && messages.length > 0 ? (
          <View style={styles.inlineErrorBanner}>
            <AlertCircle size={14} color={colors.danger} />
            <Text selectable style={styles.inlineErrorText} numberOfLines={2}>
              {error}
            </Text>
          </View>
        ) : null}

        {/* Quick replies strip when chat is fresh */}
        {messages.length < 4 && quickReplies.length > 0 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            style={styles.quickRepliesScroll}
            contentContainerStyle={styles.quickRepliesRow}
          >
            {quickReplies.map((reply) => (
              <Pressable
                key={reply}
                onPress={() => {
                  triggerSelectionHaptic();
                  void handleSend(reply);
                }}
                hitSlop={{ top: 8, bottom: 8, left: 2, right: 2 }}
                style={({ pressed }) => [
                  styles.quickChip,
                  pressed ? styles.quickChipPressed : undefined,
                ]}
              >
                <Sparkles size={11} color={colors.primaryInk} />
                <Text style={styles.quickChipText} numberOfLines={1}>
                  {reply}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        ) : null}

        {/* Ergonomic Multiline Composer */}
        <View
          style={[
            styles.composerBar,
            {
              paddingBottom: keyboardVisible
                ? spacing.xs
                : Math.max(insets.bottom, spacing.sm),
            },
          ]}
        >
          <View
            style={[
              styles.inputPill,
              composerFocused ? styles.inputPillFocused : undefined,
            ]}
          >
            <TextInput
              value={draft}
              onChangeText={handleTextChange}
              onFocus={() => setComposerFocused(true)}
              onBlur={() => {
                setComposerFocused(false);
                notifyTyping(false);
              }}
              placeholder="Escribe tu consulta o respuesta…"
              placeholderTextColor={colors.inkMuted}
              selectionColor={colors.primary}
              cursorColor={colors.primary}
              multiline
              maxLength={MAX_MESSAGE_LENGTH}
              style={styles.textInput}
            />
          </View>

          <AnimatedPressable
            onPress={() => void handleSend()}
            onPressIn={() => {
              if (!canSend || reducedMotion) return;
              sendScale.set(
                withTiming(0.93, {
                  duration: motion.pressDuration,
                  easing: EASE_OUT,
                  reduceMotion: ReduceMotion.System,
                })
              );
            }}
            onPressOut={() => {
              if (reducedMotion) return;
              sendScale.set(
                withTiming(1, {
                  duration: motion.pressDuration,
                  easing: EASE_OUT,
                  reduceMotion: ReduceMotion.System,
                })
              );
            }}
            disabled={!canSend}
            hitSlop={6}
            pressRetentionOffset={16}
            accessibilityRole="button"
            accessibilityLabel="Enviar mensaje"
            accessibilityState={{ disabled: !canSend }}
            style={[
              styles.sendPressable,
              sendBtnAnimStyle,
              !canSend ? styles.sendDisabled : undefined,
            ]}
          >
            <View style={[styles.sendButton, shadows.sm]}>
              <Send size={18} color={colors.inkOnAccent} />
            </View>
          </AnimatedPressable>
        </View>
      </View>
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: spacing.sm,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: radii.sm,
    borderCurve: 'continuous',
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  backButtonPressed: {
    opacity: 0.72,
  },
  headerMeta: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  headerNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  headerTitle: {
    ...typography.cardHeading,
    fontSize: 18,
    lineHeight: 23,
    color: colors.inkPrimary,
    flexShrink: 1,
  },
  liveRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.onlineDot,
    flexShrink: 0,
  },
  liveLabel: {
    ...typography.micro,
    color: colors.inkSecondary,
    flexShrink: 1,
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
    borderWidth: 1,
    borderColor: colors.border,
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
    borderCurve: 'continuous',
    backgroundColor: colors.dangerSoft,
    borderWidth: 1,
    borderColor: colors.dangerBorder,
  },
  inlineErrorText: {
    flex: 1,
    ...typography.micro,
    color: colors.danger,
  },
  quickRepliesScroll: {
    flexGrow: 0,
    flexShrink: 0,
  },
  quickRepliesRow: {
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    gap: 6,
  },
  quickChip: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    gap: 4,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    paddingHorizontal: 10,
    paddingVertical: 5,
    minHeight: 28,
    borderRadius: radii.pill,
  },
  quickChipPressed: {
    backgroundColor: colors.vendorSoft,
  },
  quickChipText: {
    ...typography.micro,
    fontSize: 11,
    lineHeight: 14,
    color: colors.primaryInk,
  },
  composerBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    backgroundColor: colors.surface,
    paddingTop: spacing.xs,
    paddingHorizontal: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: spacing.xs,
  },
  inputPill: {
    flex: 1,
    minWidth: 0,
    minHeight: 46,
    maxHeight: 120,
    backgroundColor: colors.surfaceSubtle,
    borderRadius: radii.xl,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: Platform.OS === 'ios' ? 10 : 7,
    justifyContent: 'center',
  },
  inputPillFocused: {
    borderColor: colors.primary,
    borderWidth: 1.5,
    backgroundColor: colors.surfaceElevated,
  },
  textInput: {
    ...typography.body,
    color: colors.inkPrimary,
    padding: 0,
    maxHeight: 96,
  },
  sendPressable: {
    marginBottom: 1,
    flexShrink: 0,
  },
  sendDisabled: {
    opacity: 0.42,
  },
  sendButton: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
