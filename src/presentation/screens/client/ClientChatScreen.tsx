import { ChatRoomView } from '@/presentation/components';

const CLIENT_QUICK_REPLIES = [
  '¿Sigue disponible este producto?',
  '¿Hacen envíos a domicilio?',
  '¿Cuenta con garantía oficial?',
] as const;

interface ClientChatScreenProps {
  conversationId: string;
}

export function ClientChatScreen({ conversationId }: ClientChatScreenProps) {
  return (
    <ChatRoomView
      conversationId={conversationId}
      perspective="client"
      quickReplies={CLIENT_QUICK_REPLIES}
    />
  );
}
