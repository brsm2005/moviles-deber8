import { LinearGradient } from 'expo-linear-gradient';
import { Check, CheckCheck, Clock } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';

import type { Message, UserRole } from '@/domain/entities';
import {
  colors,
  gradients,
  radii,
  shadows,
  spacing,
  typography,
} from '@/presentation/theme';
import { formatMessageTime } from '@/shared';

interface ChatBubbleProps {
  message: Message;
  isOwn: boolean;
  senderRole?: UserRole;
}

export function ChatBubble({
  message,
  isOwn,
  senderRole = 'client',
}: ChatBubbleProps) {
  const timeLabel = formatMessageTime(message.createdAt);
  const bubbleGradient =
    senderRole === 'vendor' ? gradients.vendor : gradients.client;

  const renderStatusIcon = () => {
    if (!isOwn) {
      return null;
    }

    if (message.status === 'sending') {
      return <Clock size={12} color="rgba(255,255,255,0.75)" />;
    }

    if (message.isRead || message.status === 'read') {
      return <CheckCheck size={14} color="#A7F3D0" />;
    }

    return <Check size={13} color="rgba(255,255,255,0.8)" />;
  };

  return (
    <Animated.View
      entering={FadeInUp.duration(220).springify().damping(20)}
      style={[
        styles.row,
        isOwn ? styles.rowOwn : styles.rowOther,
      ]}
    >
      {isOwn ? (
        <LinearGradient
          colors={bubbleGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.bubble, styles.ownBubble, shadows.sm]}
        >
          <Text style={[styles.text, styles.ownText]}>{message.content}</Text>
          <View style={styles.metaRow}>
            <Text style={[styles.time, styles.ownTime]}>{timeLabel}</Text>
            {renderStatusIcon()}
          </View>
        </LinearGradient>
      ) : (
        <View style={[styles.bubble, styles.otherBubble, shadows.sm]}>
          <Text style={[styles.text, styles.otherText]}>{message.content}</Text>
          <View style={styles.metaRow}>
            <Text style={[styles.time, styles.otherTime]}>{timeLabel}</Text>
          </View>
        </View>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: {
    width: '100%',
    paddingHorizontal: spacing.md,
    marginVertical: 3,
    flexDirection: 'row',
  },
  rowOwn: {
    justifyContent: 'flex-end',
  },
  rowOther: {
    justifyContent: 'flex-start',
  },
  bubble: {
    maxWidth: '80%',
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 8,
    borderRadius: radii.lg,
  },
  ownBubble: {
    borderBottomRightRadius: 4,
  },
  otherBubble: {
    backgroundColor: colors.chatReceivedBg,
    borderWidth: 1,
    borderColor: colors.chatReceivedBorder,
    borderBottomLeftRadius: 4,
  },
  text: {
    ...typography.body,
    fontSize: 15,
    lineHeight: 21,
  },
  ownText: {
    color: colors.inkInverse,
  },
  otherText: {
    color: colors.inkPrimary,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 4,
    marginTop: 4,
  },
  time: {
    ...typography.micro,
    fontSize: 10,
  },
  ownTime: {
    color: 'rgba(255,255,255,0.8)',
  },
  otherTime: {
    color: colors.inkMuted,
  },
});
