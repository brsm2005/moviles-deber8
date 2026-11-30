import { ChatRoomView } from '@/presentation/components';

const VENDOR_QUICK_REPLIES = [
  '¡Hola! Sí, tenemos stock disponible.',
  'Hacemos envíos a todo el país.',
  'Cuenta con garantía de 12 meses.',
] as const;

interface VendorChatScreenProps {
  conversationId: string;
}

export function VendorChatScreen({ conversationId }: VendorChatScreenProps) {
  return (
    <ChatRoomView
      conversationId={conversationId}
      perspective="vendor"
      quickReplies={VENDOR_QUICK_REPLIES}
    />
  );
}
