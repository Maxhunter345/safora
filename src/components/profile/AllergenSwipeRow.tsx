import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useCallback, useMemo } from "react";
import { LayoutChangeEvent, StyleSheet, Text, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import { colors, radii, spacing, typography } from "../../constants/theme";
import { useLanguage } from "../../i18n/LanguageContext";

const SWIPE_THRESHOLD = 88;
const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);

export interface AllergenSwipeRowProps {
  id: string;
  name: string;
  icon?: string;
  onDelete: (id: string) => void;
  onPress?: () => void;
}

export const AllergenSwipeRow: React.FC<AllergenSwipeRowProps> = ({
  id,
  name,
  icon,
  onDelete,
  onPress,
}) => {
  const { t } = useLanguage();
  const translateX = useSharedValue(0);
  const startX = useSharedValue(0);
  const rowWidth = useSharedValue(0);

  const commitDelete = useCallback(
    (allergenId: string) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      onDelete(allergenId);
    },
    [onDelete],
  );

  const pan = useMemo(
    () =>
      Gesture.Pan()
        .activeOffsetX([-10, 10])
        .failOffsetY([-12, 12])
        .onStart(() => startX.set(translateX.get()))
        .onUpdate((event) =>
          translateX.set(Math.min(0, startX.get() + event.translationX)),
        )
        .onEnd((event) => {
          const projectedX = translateX.get() + event.velocityX * 0.2;
          if (projectedX < -SWIPE_THRESHOLD) {
            translateX.set(
              withTiming(
                -Math.max(rowWidth.get(), SWIPE_THRESHOLD * 3),
                {
                  duration: 200,
                  easing: EASE_OUT,
                  reduceMotion: ReduceMotion.System,
                },
                (finished) => {
                  if (finished) scheduleOnRN(commitDelete, id);
                },
              ),
            );
            return;
          }

          translateX.set(
            withSpring(0, {
              duration: 300,
              dampingRatio: 1,
              velocity: event.velocityX,
              reduceMotion: ReduceMotion.System,
            }),
          );
        }),
    [commitDelete, id, rowWidth, startX, translateX],
  );

  const tap = useMemo(
    () =>
      Gesture.Tap().onEnd(() => {
        if (onPress) scheduleOnRN(onPress);
      }),
    [onPress],
  );

  const composed = Gesture.Simultaneous(pan, tap);

  const rowStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.get() }],
  }));

  return (
    <View
      style={styles.swipeRow}
      accessibilityLabel={name}
      accessibilityHint={t("profile.swipeToDelete")}
    >
      <View style={styles.deleteReveal} pointerEvents="none">
        <Feather name="trash-2" color="#FFFFFF" size={18} />
        <Text style={styles.deleteRevealText}>{t("common.delete")}</Text>
      </View>
      <GestureDetector gesture={composed}>
        <Animated.View
          onLayout={(event: LayoutChangeEvent) =>
            rowWidth.set(event.nativeEvent.layout.width)
          }
          style={[styles.savedAllergenRow, rowStyle]}
        >
          <View style={styles.rowContent}>
            <View style={styles.iconContainer}>
              <Text style={styles.iconEmoji}>{icon || "⚠️"}</Text>
            </View>
            <Text style={styles.savedAllergenText} numberOfLines={1}>
              {name}
            </Text>
          </View>
          <Feather name="chevron-right" size={20} color={colors.textMuted} />
        </Animated.View>
      </GestureDetector>
    </View>
  );
};

const styles = StyleSheet.create({
  swipeRow: {
    overflow: "hidden",
    borderRadius: radii.md,
  },
  deleteReveal: {
    ...StyleSheet.absoluteFill,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 6,
    paddingRight: spacing.lg,
    backgroundColor: colors.danger,
  },
  deleteRevealText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "700",
  },
  savedAllergenRow: {
    minHeight: 56,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: radii.md,
    backgroundColor: "#FFFFFF",
  },
  rowContent: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    marginRight: spacing.sm,
  },
  iconContainer: {
    width: 36,
    height: 36,
    borderRadius: radii.sm,
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    alignItems: "center",
    justifyContent: "center",
    marginRight: spacing.md,
  },
  iconEmoji: {
    fontSize: 18,
  },
  savedAllergenText: {
    ...typography.titleCard,
    color: "#0F172A",
    flex: 1,
  },
});
