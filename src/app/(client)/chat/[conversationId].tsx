import { useLocalSearchParams } from 'expo-router';

import { ClientChatScreen } from '@/presentation/screens/client/ClientChatScreen';

export default function ClientChatRoute() {
  const { conversationId } = useLocalSearchParams<{
    conversationId: string;
  }>();

  return <ClientChatScreen conversationId={conversationId ?? ''} />;
}
