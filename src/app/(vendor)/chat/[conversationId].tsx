import { useLocalSearchParams } from 'expo-router';

import { VendorChatScreen } from '@/presentation/screens/vendor/VendorChatScreen';

export default function VendorChatRoute() {
  const { conversationId } = useLocalSearchParams<{
    conversationId: string;
  }>();

  return <VendorChatScreen conversationId={conversationId ?? ''} />;
}
