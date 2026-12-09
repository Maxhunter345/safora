import { Feather } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  Easing,
  Platform,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const useNativeDriver = Platform.OS !== "web";

// Material 3 Motion Curves (Android Native Fluid Motion Specs)
const M3_EMPHASIZED_DECEL = Easing.bezier(0.05, 0.7, 0.1, 1.0);
const M3_DECEL_SOFT = Easing.bezier(0.12, 0.8, 0.2, 1.0);
const M3_EASE_OUT = Easing.out(Easing.cubic);

export interface WelcomeScreenProps {
  onGetStarted?: () => void;
}

// Layar Onboarding: tampilkan slide pengenalan aplikasi sebelum masuk ke alur login/tamu.
export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({ onGetStarted }) => {
  const router = useRouter();

  // State: 'SPLASH' | 'ONBOARDING'
  const [isSplashDone, setIsSplashDone] = useState(false);
  const [currentSlide, setCurrentSlide] = useState(0);

  // Splash animation values (stored via lazy useState for React Compiler compatibility)
  const [logoScale] = useState(() => new Animated.Value(0.85));
  const [logoOpacity] = useState(() => new Animated.Value(0));
  const [logoTranslateY] = useState(() => new Animated.Value(0));
  const [brandOpacity] = useState(() => new Animated.Value(0));
  const [brandTranslateY] = useState(() => new Animated.Value(20));
  const [cornerRaysOpacity] = useState(() => new Animated.Value(0));
  const [splashFadeOut] = useState(() => new Animated.Value(1));
  const [onboardingFadeIn] = useState(() => new Animated.Value(0));

  // Slide transition animation
  const [slideContentAnim] = useState(() => new Animated.Value(1));
  const isMountedRef = useRef(true);
  const hasTransitionedRef = useRef(false);
  const runningAnimationsRef = useRef<Animated.CompositeAnimation[]>([]);

  const startTrackedAnimation = useCallback(
    (animation: Animated.CompositeAnimation, onEnd?: Animated.EndCallback) => {
      runningAnimationsRef.current.push(animation);
      animation.start((result) => {
        runningAnimationsRef.current = runningAnimationsRef.current.filter(
          (item) => item !== animation,
        );
        if (isMountedRef.current && onEnd) {
          onEnd(result);
        }
      });
    },
    [],
  );

  const transitionToOnboarding = useCallback(() => {
    if (hasTransitionedRef.current) return;
    hasTransitionedRef.current = true;
    startTrackedAnimation(
      Animated.timing(splashFadeOut, {
        toValue: 0,
        duration: 400,
        useNativeDriver,
      }),
      ({ finished }) => {
        if (!finished || !isMountedRef.current) return;
        setIsSplashDone(true);
        startTrackedAnimation(
          Animated.timing(onboardingFadeIn, {
            toValue: 1,
            duration: 350,
            useNativeDriver,
          }),
        );
      },
    );
  }, [onboardingFadeIn, splashFadeOut, startTrackedAnimation]);

  useEffect(() => {
    isMountedRef.current = true;

    // FASE 1: LOGO DI TENGAH LAYAR (0ms -> 1200ms)
    startTrackedAnimation(
      Animated.parallel([
        Animated.timing(logoOpacity, {
          toValue: 1,
          duration: 550,
          easing: M3_EASE_OUT,
          useNativeDriver,
        }),
        Animated.spring(logoScale, {
          toValue: 1,
          friction: 7,
          tension: 40,
          useNativeDriver,
        }),
      ]),
    );

    // FASE 2: GENTLE GLIDE SLOW SLIDE-UP & STAGGERED REVEAL (mulai di 1200ms)
    const slideTimer = setTimeout(() => {
      startTrackedAnimation(
        Animated.timing(logoTranslateY, {
          toValue: -38,
          duration: 950,
          easing: M3_EMPHASIZED_DECEL,
          useNativeDriver,
        }),
      );

      startTrackedAnimation(
        Animated.timing(cornerRaysOpacity, {
          toValue: 1,
          duration: 1050,
          easing: M3_DECEL_SOFT,
          useNativeDriver,
        }),
      );
    }, 1200);

    // Staggered text entrance: mulai +120ms setelah logo meluncur (1320ms)
    const textTimer = setTimeout(() => {
      startTrackedAnimation(
        Animated.parallel([
          Animated.timing(brandOpacity, {
            toValue: 1,
            duration: 750,
            easing: M3_DECEL_SOFT,
            useNativeDriver,
          }),
          Animated.timing(brandTranslateY, {
            toValue: 0,
            duration: 850,
            easing: M3_EMPHASIZED_DECEL,
            useNativeDriver,
          }),
        ]),
      );
    }, 1320);

    // FASE 3: Transisi Mulus ke Onboarding (setelah 3600ms)
    const transitionTimer = setTimeout(() => {
      transitionToOnboarding();
    }, 3600);

    return () => {
      isMountedRef.current = false;
      clearTimeout(slideTimer);
      clearTimeout(textTimer);
      clearTimeout(transitionTimer);
      runningAnimationsRef.current.forEach((anim) => anim.stop());
      runningAnimationsRef.current = [];
    };
  }, [
    brandOpacity,
    brandTranslateY,
    cornerRaysOpacity,
    logoOpacity,
    logoScale,
    logoTranslateY,
    startTrackedAnimation,
    transitionToOnboarding,
  ]);

  const handleNextSlide = () => {
    if (currentSlide < 2) {
      slideContentAnim.setValue(0.15);
      setCurrentSlide((prev) => prev + 1);
      startTrackedAnimation(
        Animated.timing(slideContentAnim, {
          toValue: 1,
          duration: 250,
          useNativeDriver,
        }),
      );
    } else {
      handleCompleteOnboarding();
    }
  };

  const handleCompleteOnboarding = () => {
    if (onGetStarted) {
      onGetStarted();
    } else {
      router.push("/login");
    }
  };

  // Onboarding Slides Data (Scan -> Detect -> Stay Safe)
  const slides = [
    {
      key: "slide-1",
      title: "Scan Komposisi Makanan",
      subtitle:
        "Cukup arahkan kamera ke label kemasan makanan untuk memindai bahan alergen tersembunyi secara instan.",
    },
    {
      key: "slide-2",
      title: "Dapatkan Hasil Secara Instan",
      subtitle:
        "Kenali kandungan berisiko seperti susu, kacang, hingga telur dalam hitungan milidetik sebelum dikonsumsi.",
    },
    {
      key: "slide-3",
      title: "Konsumsi Tanpa Rasa Cemas",
      subtitle:
        "Belanja dan konsumsi makanan dengan tenang, bebas dari rasa khawatir akan kandungan alergen berbahaya.",
    },
  ];

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* =========================================================================
          PHASE 1: SPLASH SCREEN (Screens 1 & 2 Referensi)
          - Pertama tampil logo
          - Lalu muncul teks 'Safora' & 'Scan. Detect. Stay Safe.' + ornamen sudut
          ========================================================================= */}
      {!isSplashDone && (
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            styles.splashContainer,
            { opacity: splashFadeOut },
          ]}
        >
          <TouchableOpacity
            activeOpacity={1}
            onPress={transitionToOnboarding}
            style={[StyleSheet.absoluteFill, styles.splashTouchable]}
          >
            {/* Top-Left Decorative Subtle Sunburst/Faint Arc */}
            <Animated.View
              style={[styles.topLeftFanRays, { opacity: cornerRaysOpacity }]}
              pointerEvents="none"
            >
              <Image
                source={require("@/assets/images/splash-top-fan.webp")}
                style={styles.splashTopFanImage}
                contentFit="contain"
                cachePolicy="memory-disk"
              />
            </Animated.View>

            {/* Centered Logo & Branding */}
            <View style={styles.splashCenter}>
              <Animated.View
                style={[
                  styles.logoWrap,
                  {
                    opacity: logoOpacity,
                    transform: [
                      { translateY: logoTranslateY },
                      { scale: logoScale },
                    ],
                  },
                ]}
              >
                <Image
                  source={require("@/assets/images/safora-logo.webp")}
                  style={styles.splashLogoImage}
                  contentFit="contain"
                  cachePolicy="memory-disk"
                />
              </Animated.View>

              {/* Revealed Text: 'Safora' & 'Scan. Detect. Stay Safe.' */}
              <Animated.View
                style={[
                  styles.brandTextWrap,
                  {
                    opacity: brandOpacity,
                    transform: [{ translateY: brandTranslateY }],
                  },
                ]}
              >
                <Text style={styles.brandTitle}>Safora</Text>
                <Text style={styles.brandTagline}>Scan. Detect. Stay Safe.</Text>
              </Animated.View>
            </View>

            {/* Bottom-Right Radial Sunburst Fan (Exact Reference Shape with Safora Blue) */}
            <Animated.View
              style={[styles.bottomRightFanRays, { opacity: cornerRaysOpacity }]}
              pointerEvents="none"
            >
              <Image
                source={require("@/assets/images/splash-bottom-fan.webp")}
                style={styles.splashBottomFanImage}
                contentFit="contain"
                cachePolicy="memory-disk"
              />
            </Animated.View>
          </TouchableOpacity>
        </Animated.View>
      )}

      {/* =========================================================================
          PHASE 2: ONBOARDING CAROUSEL (Screens 3 to 5 Referensi)
          - Header: Skip / Lewati
          - Center: Illustration / Dynamic card + Title + Subtitle
          - Bottom: Pagination Dots + Tombol NEXT / GET STARTED
          ========================================================================= */}
      {isSplashDone && (
        <Animated.View style={[styles.onboardingRoot, { opacity: onboardingFadeIn }]}>
          <SafeAreaView style={styles.onboardingSafeArea} edges={["top", "bottom"]}>
            {/* Top Navigation: Skip */}
            <View style={styles.topNavRow}>
              <View style={styles.brandSmallRow}>
                <Image
                  source={require("@/assets/images/safora-logo.webp")}
                  style={styles.logoTiny}
                  contentFit="contain"
                  cachePolicy="memory-disk"
                />
                <Text style={styles.brandTinyText}>Safora</Text>
              </View>

              <TouchableOpacity
                onPress={handleCompleteOnboarding}
                style={styles.skipButton}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel="Lewati Onboarding"
              >
                <Text style={styles.skipText}>Lewati</Text>
              </TouchableOpacity>
            </View>

            {/* Slide Content Area */}
            <Animated.View
              style={[
                styles.slideContentContainer,
                { opacity: slideContentAnim },
              ]}
            >
              {/* Slide 1: Pindai Komposisi (Scan) */}
              {currentSlide === 0 && (
                <View style={styles.illustrationWrapper}>
                  <Image
                    source={require("@/assets/images/onboarding-slide1.webp")}
                    style={styles.onboardingImageWide}
                    contentFit="contain"
                    cachePolicy="memory-disk"
                  />
                </View>
              )}

              {/* Slide 2: Deteksi Multi-Alergen (Detect) */}
              {currentSlide === 1 && (
                <View style={styles.illustrationWrapper}>
                  <Image
                    source={require("@/assets/images/onboarding-slide2.webp")}
                    style={styles.onboardingImageSquare}
                    contentFit="contain"
                    cachePolicy="memory-disk"
                  />
                </View>
              )}

              {/* Slide 3: Konsumsi Aman Keluarga (Stay Safe) */}
              {currentSlide === 2 && (
                <View style={styles.illustrationWrapper}>
                  <Image
                    source={require("@/assets/images/onboarding-slide3.webp")}
                    style={styles.onboardingImageSquare}
                    contentFit="contain"
                    cachePolicy="memory-disk"
                  />
                </View>
              )}

              {/* Slide Text Description */}
              <View style={styles.textContainer}>
                <Text style={styles.slideTitle}>{slides[currentSlide].title}</Text>
                <Text style={styles.slideSubtitle}>{slides[currentSlide].subtitle}</Text>
              </View>
            </Animated.View>

            {/* Bottom Controls: Pagination Dots + Tombol NEXT */}
            <View style={styles.bottomControls}>
              {/* Pagination Dots */}
              <View style={styles.paginationDotsRow}>
                {slides.map((_, index) => (
                  <View
                    key={`dot-${index}`}
                    style={[
                      styles.dot,
                      currentSlide === index ? styles.dotActive : styles.dotInactive,
                    ]}
                  />
                ))}
              </View>

              {/* Action Button: 'Lanjut' or 'Mulai Sekarang' */}
              <TouchableOpacity
                style={styles.primaryActionButton}
                onPress={handleNextSlide}
                activeOpacity={0.88}
                accessibilityRole="button"
                accessibilityLabel={currentSlide === 2 ? "Mulai Sekarang" : "Lanjut"}
              >
                <Text style={styles.primaryActionText}>
                  {currentSlide === 2 ? "Mulai Sekarang" : "Lanjut"}
                </Text>
                <Feather
                  name={currentSlide === 2 ? "arrow-right" : "chevron-right"}
                  size={18}
                  color="#FFFFFF"
                  style={{ marginLeft: 6 }}
                />
              </TouchableOpacity>
            </View>
          </SafeAreaView>
        </Animated.View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },

  /* ---------------- SPLASH STYLES ---------------- */
  splashContainer: {
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 10,
  },
  splashTouchable: {
    alignItems: "center",
    justifyContent: "center",
  },
  splashCenter: {
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  logoWrap: {
    width: 140,
    height: 140,
    alignItems: "center",
    justifyContent: "center",
  },
  splashLogoImage: {
    width: 130,
    height: 130,
  },
  brandTextWrap: {
    position: "absolute",
    top: 116,
    alignItems: "center",
    width: 320,
  },
  brandTitle: {
    fontSize: 34,
    fontWeight: "800",
    color: "#0F172A",
    letterSpacing: -0.6,
    marginBottom: 6,
  },
  brandTagline: {
    fontSize: 15,
    color: "#475569",
    fontWeight: "500",
    letterSpacing: 0.2,
  },

  /* Decorative Corner Sunburst Rays (Screens 1 & 2 Referensi) */
  /* Decorative Corner Sunburst Rays (Exact Reference Shape with Safora Blue) */
  bottomRightFanRays: {
    position: "absolute",
    bottom: 0,
    right: 0,
    width: Math.min(SCREEN_WIDTH * 0.60, 270),
    height: Math.min(SCREEN_WIDTH * 0.60 * 1.133, 305),
  },
  splashBottomFanImage: {
    width: "100%",
    height: "100%",
  },
  topLeftFanRays: {
    position: "absolute",
    top: 0,
    left: 0,
    width: Math.min(SCREEN_WIDTH * 0.50, 220),
    height: Math.min(SCREEN_WIDTH * 0.50 * 0.667, 146),
  },
  splashTopFanImage: {
    width: "100%",
    height: "100%",
  },

  /* ---------------- ONBOARDING STYLES ---------------- */
  onboardingRoot: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  onboardingSafeArea: {
    flex: 1,
    justifyContent: "space-between",
  },
  topNavRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 24,
    paddingTop: 12,
  },
  brandSmallRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  logoTiny: {
    width: 26,
    height: 26,
  },
  brandTinyText: {
    fontSize: 16,
    fontWeight: "800",
    color: "#0F172A",
    letterSpacing: -0.3,
  },
  skipButton: {
    paddingVertical: 6,
    paddingHorizontal: 10,
  },
  skipText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#64748B",
  },

  slideContentContainer: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 24,
  },

  /* Slide Illustrations (No Container / Floating PNG) */
  illustrationWrapper: {
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 24,
    height: 275,
  },
  onboardingImageWide: {
    width: Math.min(SCREEN_WIDTH - 32, 360),
    height: 265,
  },
  onboardingImageSquare: {
    width: Math.min(SCREEN_WIDTH - 32, 290),
    height: 275,
  },

  /* Slide Typography */
  textContainer: {
    alignItems: "center",
    textAlign: "center",
  },
  slideTitle: {
    fontSize: 24,
    fontWeight: "800",
    color: "#0F172A",
    textAlign: "center",
    marginTop: 8,
    marginBottom: 10,
    letterSpacing: -0.4,
  },
  slideSubtitle: {
    fontSize: 14,
    lineHeight: 21,
    color: "#64748B",
    textAlign: "center",
    paddingHorizontal: 12,
  },

  /* Bottom Navigation */
  bottomControls: {
    paddingHorizontal: 24,
    paddingBottom: 20,
    gap: 20,
  },
  paginationDotsRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
  },
  dot: {
    height: 8,
    borderRadius: 4,
  },
  dotActive: {
    width: 26,
    backgroundColor: "#0284C7",
  },
  dotInactive: {
    width: 8,
    backgroundColor: "#CBD5E1",
  },

  primaryActionButton: {
    backgroundColor: "#0284C7",
    borderRadius: 14,
    paddingVertical: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#0284C7",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 3,
  },
  primaryActionText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },
});

export default WelcomeScreen;
