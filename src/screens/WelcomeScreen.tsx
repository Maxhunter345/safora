import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import {
    StatusBar,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLanguage } from "../i18n/LanguageContext";

export interface WelcomeScreenProps {
  onGetStarted?: () => void;
}

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({
  onGetStarted,
}) => {
  const router = useRouter();
  const { t } = useLanguage();

  const handleGetStarted = () => {
    if (onGetStarted) {
      onGetStarted();
    } else {
      router.push("/login");
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* Main Content Centered */}
      <View style={styles.centerContainer}>
        {/* Shield Icon Badge */}
        <View style={styles.iconCircle}>
          <Ionicons name="shield-checkmark-outline" size={44} color="#111827" />
        </View>

        {/* Brand Name */}
        <Text style={styles.brandTitle}>Safora</Text>

        {/* Tagline */}
        <Text style={styles.tagline}>Scan. Detect. Stay Safe.</Text>
      </View>

      {/* Bottom Action Area */}
      <View style={styles.bottomContainer}>
        <TouchableOpacity
          style={styles.getStartedButton}
          onPress={handleGetStarted}
          activeOpacity={0.88}
          accessibilityRole="button"
          accessibilityLabel={t("common.getStarted")}
        >
          <Text style={styles.getStartedText}>{t("common.getStarted")}</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    justifyContent: "space-between",
  },
  centerContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  iconCircle: {
    width: 104,
    height: 104,
    borderRadius: 52,
    backgroundColor: "#F1F5F9",
    borderWidth: 1.5,
    borderColor: "#E2E8F0",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 28,
  },
  brandTitle: {
    fontSize: 34,
    fontWeight: "700",
    color: "#0F172A",
    letterSpacing: -0.5,
    marginBottom: 10,
    textAlign: "center",
  },
  tagline: {
    fontSize: 16,
    color: "#64748B",
    fontWeight: "400",
    textAlign: "center",
  },
  bottomContainer: {
    paddingHorizontal: 24,
    paddingBottom: 24,
  },
  getStartedButton: {
    backgroundColor: "#0F172A",
    borderRadius: 14,
    paddingVertical: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  getStartedText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },
});

export default WelcomeScreen;
