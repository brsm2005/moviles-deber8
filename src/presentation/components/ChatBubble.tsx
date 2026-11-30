import { Check, CheckCheck, Clock } from 'lucide-react-native';
import { memo, useEffect, useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Extrapolation,
  ReduceMotion,
  cancelAnimation,
  interpolate,
  useAnimatedReaction,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import type { Message, UserRole } from '@/domain/entities';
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
  formatExactMessageTime,
  formatMessageTime,
  ROLE_LABELS,
} from '@/shared';

interface ChatBubbleProps {
  message: Message;
  isOwn: boolean;
  counterpartyRole?: UserRole;
  showSenderRole?: boolean;
  isNew?: boolean;
}

const MAX_REVEAL_DRAG = 78;
const HAPTIC_DETENT = -42;

function rubberband(overshoot: number, dimension: number, constant = 0.55) {
  'worklet';
  return (
    (overshoot * dimension * constant) /
    (dimension + constant * Math.abs(overshoot))
  );
}

export const ChatBubble = memo(function ChatBubble({
  message,
  isOwn,
  counterpartyRole = 'vendor',
  showSenderRole = false,
  isNew = false,
}: ChatBubbleProps) {
  const reducedMotion = useReducedMotion();
  const timeLabel = formatMessageTime(message.createdAt);
  const exactTimeLabel = formatExactMessageTime(message.createdAt);

  // Organic entrance animation for newly sent / received real-time messages
  const enterProgress = useSharedValue(isNew && !reducedMotion ? 0 : 1);

  // Swipe-to-reveal exact timestamp state on the UI thread
  const dragX = useSharedValue(0);
  const dragContext = useSharedValue(0);

  useEffect(() => {
    if (!isNew) {
      return;
    }

    triggerLightImpact();

    if (reducedMotion) {
      enterProgress.set(1);
      return;
    }

    enterProgress.set(
      withSpring(1, {
        ...motion.springBubble,
        reduceMotion: ReduceMotion.System,
      })
    );
  }, [enterProgress, isNew, reducedMotion]);

  useAnimatedReaction(
    () => dragX.get() <= HAPTIC_DETENT,
    (crossed, prevCrossed) => {
      if (crossed && !prevCrossed) {
        scheduleOnRN(triggerSelectionHaptic);
      }
    }
  );

  const panGesture = useMemo(
    () =>
      Gesture.Pan()
        .activeOffsetX([-10, 10])
        .failOffsetY([-12, 12])
        .onStart(() => {
          cancelAnimation(dragX);
          dragContext.set(dragX.get());
        })
        .onUpdate((event) => {
          const raw = dragContext.get() + event.translationX;
          if (raw >= 0) {
            dragX.set(0);
            return;
          }
          if (raw >= -MAX_REVEAL_DRAG) {
            dragX.set(raw);
          } else {
            const extra = raw + MAX_REVEAL_DRAG;
            dragX.set(-MAX_REVEAL_DRAG + rubberband(extra, 60));
          }
        })
        .onEnd((event) => {
          dragX.set(
            reducedMotion
              ? withTiming(0, { duration: 120 })
              : withSpring(0, {
                  duration: 320,
                  dampingRatio: 0.85,
                  velocity: event.velocityX,
                  overshootClamping: true,
                  reduceMotion: ReduceMotion.System,
                })
          );
        }),
    [dragContext, dragX, reducedMotion]
  );

  const bubbleContainerStyle = useAnimatedStyle(() => {
    const originShift = isOwn ? 18 : -18;
    const tx = interpolate(
      enterProgress.get(),
      [0, 1],
      [originShift, 0],
      Extrapolation.CLAMP
    );
    const ty = interpolate(
      enterProgress.get(),
      [0, 1],
      [8, 0],
      Extrapolation.CLAMP
    );
    const sc = interpolate(
      enterProgress.get(),
      [0, 1],
      [0.95, 1],
      Extrapolation.CLAMP
    );

    return {
      opacity: enterProgress.get(),
      transform: [
        { translateX: tx + dragX.get() },
        { translateY: ty },
        { scale: sc },
      ],
    };
  });

  const revealTimeStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      dragX.get(),
      [-12, -56],
      [0, 1],
      Extrapolation.CLAMP
    ),
    transform: [
      {
        translateX: interpolate(
          dragX.get(),
          [0, -MAX_REVEAL_DRAG],
          [14, 0],
          Extrapolation.CLAMP
        ),
      },
    ],
  }));

  const statusText = isOwn
    ? message.status === 'sending'
      ? 'Enviando'
      : message.isRead || message.status === 'read'
        ? 'Leído'
        : 'Enviado'
    : 'Recibido';

  const renderStatusIcon = () => {
    if (!isOwn) {
      return null;
    }

    if (message.status === 'sending') {
      return <Clock size={12} color={colors.chatOwnMeta} />;
    }

    if (message.isRead || message.status === 'read') {
      return <CheckCheck size={14} color={colors.primarySoft} />;
    }

    return <Check size={13} color={colors.chatOwnMeta} />;
  };

  return (
    <View style={styles.rowContainer}>
      {/* Hidden exact timestamp + read status revealed when swiping left */}
      <Animated.View
        pointerEvents="none"
        style={[styles.revealTimestampBox, revealTimeStyle]}
      >
        <Text style={styles.revealTimeText}>{exactTimeLabel}</Text>
        <Text style={styles.revealStatusText}>{statusText}</Text>
      </Animated.View>

      <GestureDetector gesture={panGesture}>
        <Animated.View
          style={[
            styles.row,
            isOwn ? styles.rowOwn : styles.rowOther,
            bubbleContainerStyle,
          ]}
        >
          {isOwn ? (
            <View style={[styles.bubble, styles.ownBubble, shadows.sm]}>
              <Text selectable style={[styles.text, styles.ownText]}>
                {message.content}
              </Text>
              <View style={styles.metaRow}>
                <Text style={[styles.time, styles.ownTime]}>{timeLabel}</Text>
                {renderStatusIcon()}
              </View>
            </View>
          ) : (
            <View style={[styles.bubble, styles.otherBubble, shadows.sm]}>
              {showSenderRole ? (
                <View style={styles.senderRoleRow}>
                  <View style={styles.senderRoleDot} />
                  <Text style={styles.senderRoleText}>
                    {ROLE_LABELS[counterpartyRole]}
                  </Text>
                </View>
              ) : null}
              <Text selectable style={[styles.text, styles.otherText]}>
                {message.content}
              </Text>
              <View style={styles.metaRow}>
                <Text style={[styles.time, styles.otherTime]}>{timeLabel}</Text>
              </View>
            </View>
          )}
        </Animated.View>
      </GestureDetector>
    </View>
  );
});

const styles = StyleSheet.create({
  rowContainer: {
    width: '100%',
    position: 'relative',
    justifyContent: 'center',
  },
  revealTimestampBox: {
    position: 'absolute',
    right: spacing.md,
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: 1,
  },
  revealTimeText: {
    ...typography.tabularMicro,
    fontSize: 10,
    color: colors.inkPrimary,
  },
  revealStatusText: {
    ...typography.micro,
    fontSize: 9,
    color: colors.primaryInk,
  },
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
    borderRadius: radii.md,
    borderCurve: 'continuous',
  },
  ownBubble: {
    backgroundColor: colors.chatOwnBg,
    borderBottomRightRadius: 4,
  },
  otherBubble: {
    backgroundColor: colors.chatReceivedBg,
    borderWidth: 1,
    borderColor: colors.chatReceivedBorder,
    borderBottomLeftRadius: 4,
  },
  senderRoleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 4,
  },
  senderRoleDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.primary,
  },
  senderRoleText: {
    ...typography.micro,
    fontSize: 10,
    color: colors.primaryInk,
  },
  text: {
    ...typography.body,
    fontSize: 14,
    lineHeight: 21,
  },
  ownText: {
    color: colors.chatOwnText,
  },
  otherText: {
    color: colors.chatReceivedText,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 4,
    marginTop: 4,
  },
  time: {
    ...typography.tabularMicro,
    fontSize: 10,
  },
  ownTime: {
    color: colors.chatOwnMeta,
  },
  otherTime: {
    color: colors.inkMuted,
  },
});
