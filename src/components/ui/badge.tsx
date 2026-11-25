import React from "react";
import { StyleSheet, Text, View, ViewProps } from "react-native";

export type BadgeVariant =
  | "default"
  | "secondary"
  | "destructive"
  | "warning"
  | "success"
  | "outline";

export interface BadgeProps extends ViewProps {
  variant?: BadgeVariant;
  children: React.ReactNode;
}

export const Badge: React.FC<BadgeProps> = ({
  variant = "default",
  style,
  children,
  ...props
}) => {
  return (
    <View style={[styles.badge, styles[variant], style]} {...props}>
      {typeof children === "string" ? (
        <Text style={[textStyles.base, textStyles[variant]]}>{children}</Text>
      ) : (
        children
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "transparent",
  },
  default: {
    backgroundColor: "#0F172A",
  },
  secondary: {
    backgroundColor: "#F1F5F9",
  },
  destructive: {
    backgroundColor: "#FEF2F2",
    borderColor: "#FECACA",
  },
  warning: {
    backgroundColor: "#FFFBEB",
    borderColor: "#FDE68A",
  },
  success: {
    backgroundColor: "#ECFDF5",
    borderColor: "#A7F3D0",
  },
  outline: {
    backgroundColor: "transparent",
    borderColor: "#E2E8F0",
  },
});

const textStyles = StyleSheet.create({
  base: {
    fontSize: 11,
    fontWeight: "600",
  },
  default: {
    color: "#FFFFFF",
    fontWeight: "700",
  },
  secondary: {
    color: "#475569",
    fontWeight: "600",
  },
  destructive: {
    color: "#DC2626",
    fontWeight: "700",
  },
  warning: {
    color: "#D97706",
    fontWeight: "700",
  },
  success: {
    color: "#059669",
    fontWeight: "700",
  },
  outline: {
    color: "#0F172A",
    fontWeight: "600",
  },
});
