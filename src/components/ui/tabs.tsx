import React from "react";
import {
  StyleProp,
  StyleSheet,
  Text,
  TextStyle,
  TouchableOpacity,
  View,
  ViewStyle,
} from "react-native";

export interface TabsListProps {
  children: React.ReactNode;
}

export interface TabsTriggerProps {
  value: string;
  activeValue: string;
  onPress: (value: string) => void;
  children: React.ReactNode;
  badge?: number | string;
  badgeStyle?: StyleProp<ViewStyle>;
  badgeTextStyle?: StyleProp<TextStyle>;
  activeTextStyle?: StyleProp<TextStyle>;
}

export const TabsList: React.FC<TabsListProps> = ({ children }) => {
  return <View style={styles.list}>{children}</View>;
};

export const TabsTrigger: React.FC<TabsTriggerProps> = ({
  value,
  activeValue,
  onPress,
  children,
  badge,
  badgeStyle,
  badgeTextStyle,
  activeTextStyle,
}) => {
  const isActive = value === activeValue;
  return (
    <TouchableOpacity
      style={[styles.trigger, isActive && styles.triggerActive]}
      onPress={() => onPress(value)}
      activeOpacity={0.7}
      accessibilityRole="tab"
      accessibilityState={{ selected: isActive }}
    >
      {typeof children === "string" ? (
        <Text
          numberOfLines={1}
          style={[
            styles.triggerText,
            isActive && styles.triggerTextActive,
            isActive && activeTextStyle,
          ]}
        >
          {children}
        </Text>
      ) : (
        children
      )}
      {badge !== undefined && (
        <View
          style={[
            styles.badge,
            isActive && styles.badgeActive,
            badgeStyle,
          ]}
        >
          <Text
            numberOfLines={1}
            style={[
              styles.badgeText,
              isActive && styles.badgeTextActive,
              badgeTextStyle,
            ]}
          >
            {badge}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  list: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F1F5F9",
    borderRadius: 9,
    padding: 3,
    gap: 2,
    width: "100%",
  },
  trigger: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    paddingVertical: 7,
    paddingHorizontal: 2,
    borderRadius: 7,
  },
  triggerActive: {
    backgroundColor: "#FFFFFF",
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
    elevation: 2,
  },
  triggerText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#64748B",
  },
  triggerTextActive: {
    color: "#0F172A",
    fontWeight: "700",
  },
  badge: {
    minWidth: 17,
    height: 17,
    borderRadius: 8.5,
    backgroundColor: "#E2E8F0",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 3,
  },
  badgeActive: {
    backgroundColor: "#F1F5F9",
  },
  badgeText: {
    fontSize: 10,
    fontWeight: "800",
    color: "#64748B",
  },
  badgeTextActive: {
    color: "#0F172A",
  },
});
