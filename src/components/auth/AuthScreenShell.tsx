import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { PropsWithChildren } from "react";
import {
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { colors, spacing, typography } from "../../constants/theme";
import { useLanguage } from "../../i18n/LanguageContext";

type AuthScreenShellProps = PropsWithChildren<{
  title: string;
  heading: string;
  subtitle?: string;
  footer?: React.ReactNode;
  onBack?: () => void;
}>;

export function AuthScreenShell({
  title,
  heading,
  subtitle,
  footer,
  onBack,
  children,
}: AuthScreenShellProps) {
  const router = useRouter();
  const { t } = useLanguage();

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View style={styles.header}>
          <TouchableOpacity
            onPress={
              onBack ??
              (() =>
                router.canGoBack() ? router.back() : router.replace("/welcome"))
            }
            hitSlop={12}
            accessibilityLabel={t("common.back")}
          >
            <Feather name="arrow-left" size={24} color={colors.textPrimary} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{title}</Text>
          <View style={styles.headerSpacer} />
        </View>

        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Text style={[styles.heading, !subtitle && styles.headingLowered]}>
            {heading}
          </Text>
          {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
          {children}
          {footer ? <View style={styles.footer}>{footer}</View> : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export const authStyles = StyleSheet.create({
  primaryButton: {
    minHeight: 52,
    borderRadius: 10,
    backgroundColor: "#111827",
    alignItems: "center",
    justifyContent: "center",
    marginTop: spacing.sm,
  },
  primaryButtonDisabled: {
    backgroundColor: "#9CA3AF",
  },
  primaryButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },
  secondaryButton: {
    minHeight: 52,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: "#111827",
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    marginTop: spacing.md,
  },
  secondaryButtonText: {
    color: "#111827",
    fontSize: 16,
    fontWeight: "700",
  },
  guestButton: {
    minHeight: 52,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: "#111827",
    backgroundColor: "#FFFFFF",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: spacing.md,
  },
  guestButtonText: {
    color: "#111827",
    fontSize: 15,
    fontWeight: "700",
  },
  orRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    marginTop: spacing.xl,
    marginBottom: spacing.sm,
  },
  orLine: {
    flex: 1,
    height: 1,
    backgroundColor: "#E5E7EB",
  },
  orText: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: "700",
  },
  linkRow: {
    flexDirection: "row",
    justifyContent: "center",
    flexWrap: "wrap",
    gap: 4,
  },
  linkMuted: {
    color: colors.textSecondary,
    fontSize: 14,
  },
  linkBold: {
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: "700",
  },
  forgotLink: {
    alignSelf: "flex-end",
    marginTop: -4,
    marginBottom: spacing.lg,
  },
  forgotLinkText: {
    color: colors.textPrimary,
    fontSize: 13,
    fontWeight: "600",
  },
  errorText: {
    color: colors.danger,
    fontSize: 13,
    marginBottom: spacing.md,
  },
  successText: {
    color: colors.safe,
    fontSize: 13,
    marginBottom: spacing.md,
  },
});

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  flex: {
    flex: 1,
  },
  header: {
    height: 56,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
  },
  headerTitle: {
    ...typography.titleSection,
  },
  headerSpacer: {
    width: 24,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.xxxl,
  },
  heading: {
    ...typography.titlePage,
    marginBottom: 8,
  },
  headingLowered: {
    marginTop: spacing.lg,
    marginBottom: spacing.xl,
  },
  subtitle: {
    ...typography.subtitle,
    marginBottom: spacing.xxl,
  },
  footer: {
    marginTop: "auto",
    paddingTop: spacing.xxxl,
  },
});
