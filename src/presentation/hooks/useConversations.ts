import { useCallback, useEffect, useState } from 'react';

import type { Conversation } from '@/domain/entities';
import { DomainError } from '@/domain/errors';
import { useDependencies } from '@/presentation/context';

import { useAuth } from './useAuth';

export function useConversations() {
  const { chat } = useDependencies();
  const { user } = useAuth();

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadConversations = useCallback(
    async (refresh = false) => {
      if (!user) {
        setConversations([]);
        setIsLoading(false);
        return;
      }

      if (refresh) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }
      setError(null);

      try {
        const items = await chat.getConversations.execute({
          userId: user.id,
          role: user.role,
        });
        setConversations(items);
      } catch (err) {
        const message =
          err instanceof DomainError
            ? err.message
            : 'No se pudieron cargar las conversaciones.';
        setError(message);
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [chat, user]
  );

  useEffect(() => {
    let active = true;

    const bootstrap = async () => {
      if (!user) {
        if (active) {
          setConversations([]);
          setIsLoading(false);
        }
        return;
      }

      try {
        const items = await chat.getConversations.execute({
          userId: user.id,
          role: user.role,
        });
        if (active) {
          setConversations(items);
          setError(null);
        }
      } catch (err) {
        if (active) {
          const message =
            err instanceof DomainError
              ? err.message
              : 'No se pudieron cargar las conversaciones.';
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
  }, [chat, user]);

  useEffect(() => {
    if (!user) {
      return;
    }

    const unsubscribe = chat.subscribeToConversations.execute({
      userId: user.id,
      role: user.role,
      onConversationChanged: () => {
        void loadConversations(true);
      },
    });

    return () => {
      unsubscribe();
    };
  }, [chat, loadConversations, user]);

  const totalUnread = conversations.reduce(
    (acc, item) => acc + item.unreadCount,
    0
  );

  return {
    conversations,
    totalUnread,
    isLoading,
    isRefreshing,
    error,
    refresh: () => loadConversations(true),
    reload: () => loadConversations(false),
  };
}
