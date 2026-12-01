import { useCallback, useEffect, useRef, useState } from 'react';

import type { Conversation, Message, TypingEvent } from '@/domain/entities';
import { DomainError } from '@/domain/errors';
import type { TypingSubscriptionHandle } from '@/domain/repositories';
import { useDependencies } from '@/presentation/context';
import { TYPING_TIMEOUT_MS } from '@/shared';

import { useAuth } from './useAuth';

export function useChat(conversationId: string) {
  const { chat } = useDependencies();
  const { user } = useAuth();

  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [typingUser, setTypingUser] = useState<string | null>(null);

  const typingHandleRef = useRef<TypingSubscriptionHandle | null>(null);
  const localTypingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null
  );
  const remoteTypingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null
  );

  const upsertMessage = useCallback((incoming: Message) => {
    setMessages((prev) => {
      if (prev.some((msg) => msg.id === incoming.id)) {
        return prev.map((msg) => (msg.id === incoming.id ? incoming : msg));
      }

      // Replace matching optimistic message if present
      const optimisticIndex = prev.findIndex(
        (msg) =>
          msg.status === 'sending' &&
          msg.senderId === incoming.senderId &&
          msg.content === incoming.content
      );

      if (optimisticIndex >= 0) {
        const next = [...prev];
        next[optimisticIndex] = incoming;
        return next;
      }

      return [...prev, incoming];
    });
  }, []);

  const loadChat = useCallback(async () => {
    if (!conversationId) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const [conv, history] = await Promise.all([
        chat.getConversationById.execute(conversationId),
        chat.getMessages.execute(conversationId),
      ]);

      setConversation(conv);
      setMessages(history);

      if (user) {
        void chat.markMessagesAsRead.execute({
          conversationId,
          readerId: user.id,
        });
      }
    } catch (err) {
      const message =
        err instanceof DomainError
          ? err.message
          : 'No se pudo cargar la conversación.';
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, [chat, conversationId, user]);

  useEffect(() => {
    let active = true;

    const bootstrap = async () => {
      if (!conversationId) {
        if (active) {
          setIsLoading(false);
        }
        return;
      }

      try {
        const [conv, history] = await Promise.all([
          chat.getConversationById.execute(conversationId),
          chat.getMessages.execute(conversationId),
        ]);

        if (!active) {
          return;
        }

        setConversation(conv);
        setMessages(history);
        setError(null);

        if (user) {
          void chat.markMessagesAsRead.execute({
            conversationId,
            readerId: user.id,
          });
        }
      } catch (err) {
        if (active) {
          const message =
            err instanceof DomainError
              ? err.message
              : 'No se pudo cargar la conversación.';
          setError(message);
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    };

    void bootstrap();

    return () => {
      active = false;
    };
  }, [chat, conversationId, user]);

  useEffect(() => {
    if (!conversationId || !user) {
      return;
    }

    const unsubscribeMessages = chat.subscribeToMessages.execute({
      conversationId,
      onMessage: (incoming) => {
        upsertMessage(incoming);
        if (incoming.senderId !== user.id) {
          if (remoteTypingTimerRef.current) {
            clearTimeout(remoteTypingTimerRef.current);
            remoteTypingTimerRef.current = null;
          }
          setTypingUser(null);
          void chat.markMessagesAsRead.execute({
            conversationId,
            readerId: user.id,
          });
        }
      },
      onMessageUpdated: (updated) => {
        upsertMessage(updated);
      },
    });

    const handleTypingEvent = (event: TypingEvent) => {
      if (remoteTypingTimerRef.current) {
        clearTimeout(remoteTypingTimerRef.current);
      }

      if (event.isTyping) {
        setTypingUser(event.userName);
        remoteTypingTimerRef.current = setTimeout(() => {
          setTypingUser(null);
        }, TYPING_TIMEOUT_MS + 1000);
      } else {
        setTypingUser(null);
      }
    };

    const typingHandle = chat.subscribeToTyping.execute({
      conversationId,
      currentUserId: user.id,
      onTypingChange: handleTypingEvent,
    });

    typingHandleRef.current = typingHandle;

    return () => {
      unsubscribeMessages();
      typingHandle.setTyping(false, user.fullName);
      typingHandle.unsubscribe();
      typingHandleRef.current = null;

      if (localTypingTimerRef.current) {
        clearTimeout(localTypingTimerRef.current);
      }
      if (remoteTypingTimerRef.current) {
        clearTimeout(remoteTypingTimerRef.current);
      }
    };
  }, [chat, conversationId, upsertMessage, user]);

  const notifyTyping = useCallback(
    (hasText: boolean) => {
      if (!user || !typingHandleRef.current) {
        return;
      }

      typingHandleRef.current.setTyping(hasText, user.fullName);

      if (localTypingTimerRef.current) {
        clearTimeout(localTypingTimerRef.current);
      }

      if (hasText) {
        localTypingTimerRef.current = setTimeout(() => {
          typingHandleRef.current?.setTyping(false, user.fullName);
        }, TYPING_TIMEOUT_MS);
      }
    },
    [user]
  );

  const sendMessage = useCallback(
    async (rawContent: string): Promise<boolean> => {
      if (!user || !conversationId) {
        return false;
      }

      const content = rawContent.trim();
      if (!content) {
        return false;
      }

      const optimisticId = `optimistic-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const optimisticMessage: Message = {
        id: optimisticId,
        conversationId,
        senderId: user.id,
        content,
        isRead: false,
        createdAt: new Date().toISOString(),
        status: 'sending',
      };

      setMessages((prev) => [...prev, optimisticMessage]);
      setIsSending(true);
      setError(null);
      notifyTyping(false);

      try {
        const persisted = await chat.sendMessage.execute({
          conversationId,
          senderId: user.id,
          content,
        });

        setMessages((prev) => {
          const withoutOptimistic = prev.filter(
            (msg) => msg.id !== optimisticId
          );
          if (withoutOptimistic.some((msg) => msg.id === persisted.id)) {
            return withoutOptimistic;
          }
          return [...withoutOptimistic, persisted];
        });

        return true;
      } catch (err) {
        setMessages((prev) => prev.filter((msg) => msg.id !== optimisticId));
        const message =
          err instanceof DomainError
            ? err.message
            : 'No se pudo enviar el mensaje.';
        setError(message);
        return false;
      } finally {
        setIsSending(false);
      }
    },
    [chat, conversationId, notifyTyping, user]
  );

  return {
    conversation,
    messages,
    isLoading,
    isSending,
    error,
    typingUser,
    sendMessage,
    notifyTyping,
    reload: loadChat,
  };
}
