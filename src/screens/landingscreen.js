import React, { useEffect } from 'react';
import { View, StyleSheet, Dimensions, Text, Image } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
  Easing,
  withRepeat,
  withSequence,
  interpolate,
  Extrapolate,
} from 'react-native-reanimated';
import Icon from 'react-native-vector-icons/FontAwesome';
import Feather from 'react-native-vector-icons/Feather';
import MaterialIcons from 'react-native-vector-icons/MaterialCommunityIcons';

const { width, height } = Dimensions.get('window');

// AMBER Alert specific colors with new #FF8F00
const AMBER_PRIMARY = '#FF8F00'; // Updated amber/orange color
const AMBER_DARK = '#C46F00'; // Darker shade for accents
const AMBER_BLUE = '#4A90E2'; // Police blue
const BACKGROUND_COLOR = '#1A1A2E'; // Dark background for contrast
const TEXT_LIGHT = '#FFFFFF';
const TEXT_DARK = '#16213E';

export default function SplashScreen({ navigation }) {
  // Animation values for sliding effect
  const slideLeft = useSharedValue(-width);
  const slideRight = useSharedValue(width);
  const slideTop = useSharedValue(-height);
  const slideBottom = useSharedValue(height);

  // Main elements animations
  const logoScale = useSharedValue(0);
  const logoOpacity = useSharedValue(0);
  const titleOpacity = useSharedValue(0);
  const titleY = useSharedValue(20);
  const subtitleOpacity = useSharedValue(0);
  const subtitleY = useSharedValue(20);
  const progressWidth = useSharedValue(0);
  const progressOpacity = useSharedValue(0);
  const alertPulse = useSharedValue(1);
  const badgeScale = useSharedValue(0);
  const badgeRotate = useSharedValue(0);

  useEffect(() => {
    // Sliding animations for panels
    slideLeft.value = withDelay(
      200,
      withTiming(0, {
        duration: 800,
        easing: Easing.out(Easing.exp),
      }),
    );

    slideRight.value = withDelay(
      200,
      withTiming(0, {
        duration: 800,
        easing: Easing.out(Easing.exp),
      }),
    );

    slideTop.value = withDelay(
      400,
      withTiming(0, {
        duration: 600,
        easing: Easing.out(Easing.exp),
      }),
    );

    slideBottom.value = withDelay(
      400,
      withTiming(0, {
        duration: 600,
        easing: Easing.out(Easing.exp),
      }),
    );

    // Pulse animation for alert badge
    alertPulse.value = withRepeat(
      withSequence(
        withTiming(1.2, { duration: 800, easing: Easing.ease }),
        withTiming(1, { duration: 800, easing: Easing.ease }),
      ),
      -1, // Infinite repeat
      true,
    );

    // Badge animation
    badgeScale.value = withDelay(
      1000,
      withTiming(1, { duration: 800, easing: Easing.elastic(1) }),
    );
    badgeRotate.value = withDelay(1000, withTiming(1, { duration: 800 }));

    // Center logo animation
    logoScale.value = withDelay(
      1200,
      withTiming(1, {
        duration: 800,
        easing: Easing.elastic(1),
      }),
    );
    logoOpacity.value = withDelay(1200, withTiming(1, { duration: 600 }));

    // Title animation
    titleOpacity.value = withDelay(1600, withTiming(1, { duration: 600 }));
    titleY.value = withDelay(1600, withTiming(0, { duration: 600 }));

    // Subtitle animation
    subtitleOpacity.value = withDelay(1900, withTiming(1, { duration: 600 }));
    subtitleY.value = withDelay(1900, withTiming(0, { duration: 600 }));

    // Progress bar animation
    progressOpacity.value = withDelay(2200, withTiming(1, { duration: 300 }));
    progressWidth.value = withDelay(
      2200,
      withTiming(width * 0.7, {
        duration: 1500,
      }),
    );

    // Navigate based on auth status
    setTimeout(() => {
      // TODO: Check if user is logged in and role
      const checkAuthAndNavigate = async () => {
        // Example logic:
        // const userToken = await AsyncStorage.getItem('userToken');
        // const userRole = await AsyncStorage.getItem('userRole');
        // if (userToken) {
        //   if (userRole === 'police') {
        //     navigation.replace('PoliceDashboard');
        //   } else {
        //     navigation.replace('Home');
        //   }
        // } else {
        //   navigation.replace('RoleSelection');
        // }
        // Temporary: Navigate to role selection
        navigation.replace('Welcome');
      };

      checkAuthAndNavigate();
    }, 3500);
  }, []);

  // Animated styles for sliding panels
  const leftPanelStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: slideLeft.value }],
  }));

  const rightPanelStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: slideRight.value }],
  }));

  const topPanelStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: slideTop.value }],
  }));

  const bottomPanelStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: slideBottom.value }],
  }));

  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: alertPulse.value }],
  }));

  const badgeRotateStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: badgeScale.value },
      { rotate: `${badgeRotate.value * 360}deg` },
    ],
  }));

  return (
    <View style={styles.container}>
      {/* Background Pattern */}
      <View style={styles.backgroundPattern}>
        <View style={styles.patternCircle1} />
        <View style={styles.patternCircle2} />
      </View>

      {/* Sliding Left Panel - Police Badge */}
      <Animated.View
        style={[styles.slidingPanel, styles.leftPanel, leftPanelStyle]}
      >
        <Icon name="location-arrow" size={40} color={AMBER_PRIMARY} />
        <Text style={styles.panelText}>Map</Text>
      </Animated.View>

      {/* Sliding Right Panel - Alert Bell */}
      <Animated.View
        style={[styles.slidingPanel, styles.rightPanel, rightPanelStyle]}
      >
        <Icon name="bell" size={40} color={AMBER_PRIMARY} />
        <Text style={styles.panelText}>ALERT</Text>
      </Animated.View>

      {/* Sliding Top Panel - Emergency */}
      <Animated.View
        style={[styles.slidingPanel, styles.topPanel, topPanelStyle]}
      >
        <Icon name="warning" size={30} color={AMBER_PRIMARY} />
        <Text style={styles.panelText}>EMERGENCY</Text>
      </Animated.View>

      {/* Sliding Bottom Panel - Response */}
      <Animated.View
        style={[styles.slidingPanel, styles.bottomPanel, bottomPanelStyle]}
      >
        <MaterialIcons name="alarm-light" size={30} color={AMBER_PRIMARY} />
        <Text style={styles.panelText}>RESPONSE</Text>
      </Animated.View>

      {/* Alert Siren Bar - Top */}
      <Animated.View style={[styles.sirenBar, pulseStyle]}>
        <View style={styles.sirenStripe} />
        <View style={[styles.sirenStripe, styles.sirenStripeMiddle]} />
        <View style={styles.sirenStripe} />
      </Animated.View>

      {/* Alert Siren Bar - Bottom */}
      <Animated.View style={[styles.sirenBarBottom, pulseStyle]}>
        <View style={styles.sirenStripe} />
        <View style={[styles.sirenStripe, styles.sirenStripeMiddle]} />
        <View style={styles.sirenStripe} />
      </Animated.View>

      {/* Main Logo - Centered */}
      <Animated.Image
        source={require('../assets/careerlogo.jpg')}
        style={[
          styles.logo,
          {
            opacity: logoOpacity,
            transform: [{ scale: logoScale }],
          },
        ]}
      />

      {/* AMBER Alert Text Overlay */}
      <Animated.View style={[styles.alertTextContainer, pulseStyle]}>
        <Text style={styles.alertAmber}>AMBER</Text>
        <Text style={styles.alertAlert}>ALERT</Text>
      </Animated.View>

      {/* Progress Bar */}
      <Animated.View
        style={[styles.progressContainer, { opacity: progressOpacity }]}
      >
        <View style={styles.progressBackground}>
          <Animated.View
            style={[styles.progressFill, { width: progressWidth }]}
          />
        </View>
        <Text style={styles.progressText}>Initializing alert system...</Text>
      </Animated.View>

      {/* Feature Icons */}
      <Animated.View style={[styles.iconContainer, { opacity: logoOpacity }]}>
        <View style={styles.iconBubble}>
          <Icon name="map-marker" size={22} color={AMBER_PRIMARY} />
        </View>
        <View style={styles.iconBubble}>
          <Icon name="bell" size={22} color={AMBER_PRIMARY} />
        </View>
        <View style={styles.iconBubble}>
          <Icon name="camera" size={22} color={AMBER_PRIMARY} />
        </View>
        <View style={styles.iconBubble}>
          <Icon name="phone" size={22} color={AMBER_PRIMARY} />
        </View>
      </Animated.View>

      {/* Emergency Tagline */}
      <Animated.View
        style={[styles.taglineContainer, { opacity: subtitleOpacity }]}
      >
        <Text style={styles.emergencyNumber}> 911 • 1-800-THE-LOST</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BACKGROUND_COLOR,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  backgroundPattern: {
    position: 'absolute',
    width: width,
    height: height,
  },
  patternCircle1: {
    position: 'absolute',
    width: width * 1.2,
    height: width * 1.2,
    borderRadius: (width * 1.2) / 2,
    backgroundColor: 'rgba(255, 143, 0, 0.05)',
    top: -width * 0.3,
    right: -width * 0.2,
  },
  patternCircle2: {
    position: 'absolute',
    width: width * 1.1,
    height: width * 1.1,
    borderRadius: (width * 1.1) / 2,
    backgroundColor: 'rgba(74, 144, 226, 0.05)',
    bottom: -width * 0.3,
    left: -width * 0.2,
  },
  slidingPanel: {
    position: 'absolute',
    backgroundColor: 'rgba(255, 143, 0, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255, 143, 0, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 10,
    zIndex: 5,
  },
  leftPanel: {
    left: 20,
    top: '40%',
    borderRadius: 12,
    paddingVertical: 15,
    paddingHorizontal: 12,
  },
  rightPanel: {
    right: 20,
    top: '40%',
    borderRadius: 12,
    paddingVertical: 15,
    paddingHorizontal: 12,
  },
  topPanel: {
    top: 50,
    left: '34%',
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 15,
    flexDirection: 'row',
    gap: 8,
  },
  bottomPanel: {
    bottom: 100,
    left: '35%',
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 15,
    flexDirection: 'row',
    gap: 8,
  },
  panelText: {
    color: TEXT_LIGHT,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 4,
    letterSpacing: 0.5,
  },
  sirenBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 6,
    flexDirection: 'row',
    backgroundColor: AMBER_PRIMARY,
    zIndex: 10,
  },
  sirenBarBottom: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 6,
    flexDirection: 'row',
    backgroundColor: AMBER_PRIMARY,
    zIndex: 10,
  },
  sirenStripe: {
    flex: 1,
    height: '100%',
    backgroundColor: AMBER_PRIMARY,
  },
  sirenStripeMiddle: {
    backgroundColor: AMBER_BLUE,
  },
  logo: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: '#FFFFFF',
    borderWidth: 4,
    borderColor: AMBER_PRIMARY,
    zIndex: 15,
    shadowColor: AMBER_PRIMARY,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 10,
    elevation: 10,
  },
  alertTextContainer: {
    position: 'absolute',
    top: height * 0.25,
    alignItems: 'center',
    zIndex: 16,
  },
  alertAmber: {
    fontSize: 42,
    fontWeight: '900',
    color: AMBER_PRIMARY,
    letterSpacing: 4,
    textShadowColor: 'rgba(255, 143, 0, 0.5)',
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 8,
  },
  alertAlert: {
    fontSize: 28,
    fontWeight: '700',
    color: TEXT_LIGHT,
    letterSpacing: 2,
    marginTop: -8,
  },
  titleContainer: {
    position: 'absolute',
    top: height * 0.55,
    alignItems: 'center',
    zIndex: 16,
  },
  title: {
    fontSize: 18,
    color: TEXT_LIGHT,
    letterSpacing: 1,
    opacity: 0.9,
  },
  titleBold: {
    fontSize: 24,
    fontWeight: '800',
    color: AMBER_PRIMARY,
    letterSpacing: 0.5,
    marginTop: 4,
    textTransform: 'uppercase',
  },
  subtitleContainer: {
    position: 'absolute',
    top: height * 0.62,
    alignItems: 'center',
    paddingHorizontal: 40,
    zIndex: 16,
  },
  subtitle: {
    fontSize: 12,
    color: TEXT_LIGHT,
    textAlign: 'center',
    lineHeight: 18,
    opacity: 0.8,
    fontWeight: '500',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  progressContainer: {
    position: 'absolute',
    bottom: height * 0.2,
    alignItems: 'center',
    width: '100%',
    paddingHorizontal: 40,
    zIndex: 16,
  },
  progressBackground: {
    width: '100%',
    height: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 143, 0, 0.3)',
  },
  progressFill: {
    height: '100%',
    backgroundColor: AMBER_PRIMARY,
    borderRadius: 4,
  },
  progressText: {
    fontSize: 13,
    color: TEXT_LIGHT,
    fontWeight: '600',
    textAlign: 'center',
    opacity: 0.9,
  },
  iconContainer: {
    position: 'absolute',
    bottom: height * 0.35,
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: width * 0.8,
    zIndex: 16,
  },
  iconBubble: {
    width: 45,
    height: 45,
    borderRadius: 22.5,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 143, 0, 0.3)',
  },
  taglineContainer: {
    position: 'absolute',
    bottom: height * 0.08,
    alignItems: 'center',
    zIndex: 16,
  },
  tagline: {
    fontSize: 13,
    color: TEXT_LIGHT,
    fontWeight: '600',
    letterSpacing: 0.5,
    opacity: 0.9,
    marginBottom: 4,
  },
  emergencyNumber: {
    fontSize: 11,
    color: AMBER_PRIMARY,
    fontWeight: '700',
    letterSpacing: 0.5,
    marginTop: 4,
  },
});
