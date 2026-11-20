import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Easing,
} from 'react-native';
import Svg, { Path, G, Defs, LinearGradient, Stop } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, radii, spacing, typography } from '../../constants/theme';
import { useLanguage } from '../../i18n/LanguageContext';

interface TabTransitionGuardProps {
  currentPathname: string;
  isGuest: boolean;
}

export const TabTransitionGuard: React.FC<TabTransitionGuardProps> = ({
  currentPathname,
  isGuest,
}) => {
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();

  const [visible, setVisible] = useState(false);
  const [dotCount, setDotCount] = useState(1);

  const prevPathRef = useRef<string | null>(null);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const auraAnim = useRef(new Animated.Value(0)).current;

  // Dot cycle: 1 -> 2 -> 3 -> 1
  useEffect(() => {
    if (!visible) return;
    const interval = setInterval(() => {
      setDotCount((prev) => (prev % 3) + 1);
    }, 400);
    return () => clearInterval(interval);
  }, [visible]);

  // Breathing pulse loop for the Safora Blue Apple
  useEffect(() => {
    if (!visible) return;

    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.06,
          duration: 900,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 900,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );

    const aura = Animated.loop(
      Animated.sequence([
        Animated.timing(auraAnim, {
          toValue: 1,
          duration: 1200,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(auraAnim, {
          toValue: 0,
          duration: 0,
          useNativeDriver: true,
        }),
      ])
    );

    pulse.start();
    aura.start();

    return () => {
      pulse.stop();
      aura.stop();
    };
  }, [visible, pulseAnim, auraAnim]);

  // Handle tab path transition
  const triggerTransition = useCallback(() => {
    setVisible(true);
    fadeAnim.setValue(1);

    // Smooth ~450ms aesthetic transition then smoothly fade out
    setTimeout(() => {
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 250,
        useNativeDriver: true,
      }).start(() => {
        setVisible(false);
      });
    }, 450);
  }, [fadeAnim]);

  useEffect(() => {
    if (prevPathRef.current === null) {
      prevPathRef.current = currentPathname;
      return;
    }

    if (prevPathRef.current !== currentPathname) {
      prevPathRef.current = currentPathname;
      triggerTransition();
    }
  }, [currentPathname, triggerTransition]);

  if (!visible) {
    return null;
  }

  const loadingText = `${t('connection.loading')}${'.'.repeat(dotCount)}`;

  const auraScale = auraAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.85, 1.45],
  });

  const auraOpacity = auraAnim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0.6, 0.3, 0],
  });

  return (
    <Animated.View
      pointerEvents="auto"
      style={[
        styles.overlay,
        {
          paddingTop: insets.top,
          paddingBottom: insets.bottom,
          opacity: fadeAnim,
        },
      ]}
    >
      <View style={styles.centerStage}>
        {/* Apple Container with Expanding Protective Aura */}
        <View style={styles.appleWrapper}>
          <Animated.View
            style={[
              styles.auraRing,
              {
                transform: [{ scale: auraScale }],
                opacity: auraOpacity,
              },
            ]}
          />

          <Animated.View
            style={[
              styles.appleContainer,
              {
                transform: [{ scale: pulseAnim }],
              },
            ]}
          >
            {/* Safora Official Blue Apple Vector (Pure Apple, No Scanner) */}
            <Svg width={120} height={120} viewBox="0 0 200 200" fill="none">
              <Defs>
                <LinearGradient id="appleGrad" x1="15%" y1="10%" x2="85%" y2="90%">
                  <Stop offset="0%" stopColor="#0284C7" />
                  <Stop offset="65%" stopColor="#0369A1" />
                  <Stop offset="100%" stopColor="#075985" />
                </LinearGradient>
                <LinearGradient id="leafGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <Stop offset="0%" stopColor="#34D399" />
                  <Stop offset="100%" stopColor="#059669" />
                </LinearGradient>
              </Defs>

              {/* Apple Stem (Tangkai Abu-abu Gelap) */}
              <Path
                d="M98 68 C102 46 114 34 122 28"
                stroke="#334155"
                strokeWidth={7}
                strokeLinecap="round"
              />

              {/* Fresh Leaf (Daun Hijau Segar) */}
              <Path
                d="M112 40 C125 24 150 28 154 39 C154 48 138 58 116 52 Z"
                fill="url(#leafGrad)"
              />

              {/* Apple Main Body (Badan Apel Biru Safora) */}
              <Path
                d="M100 68 C88 50 62 46 45 62 C26 80 26 112 44 140 C58 162 82 178 98 179 C100 179 100 179 102 179 C118 178 142 162 156 140 C174 112 174 80 155 62 C138 46 112 50 100 68 Z"
                fill="url(#appleGrad)"
              />

              {/* Subtle 3D Highlight Curve */}
              <Path
                d="M52 74 C40 90 40 114 54 136"
                stroke="rgba(255, 255, 255, 0.3)"
                strokeWidth={5}
                strokeLinecap="round"
              />
            </Svg>
          </Animated.View>
        </View>

        {/* Animated Loading Text with Stepped Dots */}
        <View style={styles.textRow}>
          <Text style={styles.loadingTitle}>{loadingText}</Text>
        </View>
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 999999,
    elevation: 999999,
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerStage: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  appleWrapper: {
    width: 140,
    height: 140,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  auraRing: {
    position: 'absolute',
    width: 130,
    height: 130,
    borderRadius: 65,
    borderWidth: 2,
    borderColor: '#38BDF8',
  },
  appleContainer: {
    width: 120,
    height: 120,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.22,
    shadowRadius: 16,
    elevation: 6,
  },
  textRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.md,
  },
  loadingTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0F172A',
    letterSpacing: 0.3,
  },
});
