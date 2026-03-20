import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  SafeAreaView,
  Dimensions,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  interpolate,
  Extrapolate,
  runOnJS,
} from 'react-native-reanimated';
import Icon from 'react-native-vector-icons/FontAwesome';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import AntDesign from 'react-native-vector-icons/AntDesign';

const { width, height } = Dimensions.get('window');

// AMBER Alert colors
const AMBER_PRIMARY = '#FF8F00';
const AMBER_DARK = '#C46F00';
const POLICE_BLUE = '#4A90E2';
const BACKGROUND_DARK = '#1A1A2E';
const TEXT_LIGHT = '#FFFFFF';
const TEXT_DARK = '#16213E';
const TAB_CONTAINER_WIDTH = width * 0.55;
const TAB_WIDTH = (TAB_CONTAINER_WIDTH - 12) / 2;

const WelcomeScreen = ({ navigation }) => {
  const [selectedTab, setSelectedTab] = useState('public'); // 'public' or 'police'

  // Animation values
  const tabIndicatorPosition = useSharedValue(0);
  const publicScale = useSharedValue(1);
  const policeScale = useSharedValue(1);
  const contentOpacity = useSharedValue(1);

  // Helper function to update tab on JS thread
  const updateTab = tab => {
    setSelectedTab(tab);
  };

  const handleTabChange = tab => {
    if (tab === selectedTab) return;

    // Animate tab change
    contentOpacity.value = withTiming(0, { duration: 150 }, finished => {
      if (finished) {
        runOnJS(updateTab)(tab);
        contentOpacity.value = withTiming(1, { duration: 300 });
      }
    });

    // Move tab indicator with reduced width
    tabIndicatorPosition.value = withSpring(tab === 'public' ? 0 : 1, {
      damping: 15,
      stiffness: 150,
      mass: 0.8,
    });

    // Scale animations for tabs
    if (tab === 'public') {
      publicScale.value = withSpring(1.05, {}, () => {
        publicScale.value = withSpring(1);
      });
    } else {
      policeScale.value = withSpring(1.05, {}, () => {
        policeScale.value = withSpring(1);
      });
    }
  };

  // Animated styles
  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateX: tabIndicatorPosition.value * TAB_WIDTH,
      },
    ],
  }));

  const publicTabStyle = useAnimatedStyle(() => ({
    transform: [{ scale: publicScale.value }],
  }));

  const policeTabStyle = useAnimatedStyle(() => ({
    transform: [{ scale: policeScale.value }],
  }));

  const contentStyle = useAnimatedStyle(() => ({
    opacity: contentOpacity.value,
  }));

  const handleLoginPress = () => {
    setTimeout(() => {
      if (selectedTab === 'public') {
        navigation.navigate('Login', { role: 'public' });
      } else {
        navigation.navigate('Login', { role: 'police' });
      }
    }, 200);
  };

  const handleRegisterPress = () => {
    if (selectedTab === 'public') {
      navigation.navigate('Register');
    } else {
      navigation.navigate('PoliceRegister');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Background Pattern */}
      <View style={styles.backgroundPattern}>
        <View style={styles.patternCircle1} />
        <View style={styles.patternCircle2} />
      </View>

      {/* Alert Siren Bar - Top */}
      <View style={styles.sirenBar}>
        <View style={styles.sirenStripe} />
        <View style={[styles.sirenStripe, styles.sirenStripeMiddle]} />
        <View style={styles.sirenStripe} />
      </View>

      {/* Main Content */}
      <View style={styles.content}>
        {/* Logo Section with Alert Badge */}
        <View style={styles.logoSection}>
          <View style={styles.logoContainer}>
            <Image
              source={require('../assets/careerlogo.jpg')}
              style={styles.logo}
            />
            <View style={styles.alertBadge}>
              <Icon name="warning" size={12} color={TEXT_DARK} />
            </View>
          </View>
          <Text style={styles.appName}>AMBER ALERT</Text>
          <Text style={styles.tagline}>Child Safety Emergency Response</Text>
        </View>

        {/* Tab Selector - Redesigned with smaller indicator */}
        <View style={styles.tabContainer}>
          <View style={styles.tabBackground}>
            <Animated.View style={[styles.tabIndicator, indicatorStyle]} />

            <TouchableOpacity
              style={styles.tab}
              onPress={() => handleTabChange('public')}
              activeOpacity={0.7}
            >
              <Animated.View style={[styles.tabContent, publicTabStyle]}>
                <MaterialCommunityIcons
                  name="account-group"
                  size={20}
                  color={selectedTab === 'public' ? TEXT_DARK : TEXT_LIGHT}
                />
                <Text
                  style={[
                    styles.tabText,
                    selectedTab === 'public' && styles.tabTextActive,
                  ]}
                >
                  Public
                </Text>
              </Animated.View>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.tab}
              onPress={() => handleTabChange('police')}
              activeOpacity={0.7}
            >
              <Animated.View style={[styles.tabContent, policeTabStyle]}>
                <MaterialCommunityIcons
                  name="police-badge"
                  size={20}
                  color={selectedTab === 'police' ? TEXT_DARK : TEXT_LIGHT}
                />
                <Text
                  style={[
                    styles.tabText,
                    selectedTab === 'police' && styles.tabTextActive,
                  ]}
                >
                  Police
                </Text>
              </Animated.View>
            </TouchableOpacity>
          </View>
        </View>

        {/* Dynamic Content based on selected tab with icons */}
        <Animated.View style={[styles.dynamicContent, contentStyle]}>
          {selectedTab === 'public' ? (
            <>
              <View style={styles.welcomeHeader}>
                <MaterialCommunityIcons
                  name="shield-account"
                  size={40}
                  color={AMBER_PRIMARY}
                />
                <Text style={styles.welcomeTitle}>Welcome, Guardian</Text>
              </View>
              <Text style={styles.welcomeSubtitle}>
                Stay informed about AMBER Alerts in your area. Report sightings
                and help bring missing children home safely.
              </Text>

              {/* Public Features with Icons */}
              <View style={styles.featuresGrid}>
                <View style={styles.featureItem}>
                  <View
                    style={[
                      styles.featureIcon,
                      { backgroundColor: 'rgba(255, 143, 0, 0.15)' },
                    ]}
                  >
                    <Icon name="bell" size={24} color={AMBER_PRIMARY} />
                  </View>
                  <Text style={styles.featureText}>Real-time Alerts</Text>
                </View>
                <View style={styles.featureItem}>
                  <View
                    style={[
                      styles.featureIcon,
                      { backgroundColor: 'rgba(255, 143, 0, 0.15)' },
                    ]}
                  >
                    <Icon name="map-marker" size={24} color={AMBER_PRIMARY} />
                  </View>
                  <Text style={styles.featureText}>Report Sighting</Text>
                </View>
                <View style={styles.featureItem}>
                  <View
                    style={[
                      styles.featureIcon,
                      { backgroundColor: 'rgba(255, 143, 0, 0.15)' },
                    ]}
                  >
                    <Icon name="map" size={24} color={AMBER_PRIMARY} />
                  </View>
                  <Text style={styles.featureText}>Alert Map</Text>
                </View>
                <View style={styles.featureItem}>
                  <View
                    style={[
                      styles.featureIcon,
                      { backgroundColor: 'rgba(255, 143, 0, 0.15)' },
                    ]}
                  >
                    <Icon name="mobile" size={24} color={AMBER_PRIMARY} />
                  </View>
                  <Text style={styles.featureText}>Push Notifications</Text>
                </View>
              </View>
            </>
          ) : (
            <>
              <View style={styles.welcomeHeader}>
                <MaterialCommunityIcons
                  name="police-badge-outline"
                  size={40}
                  color={POLICE_BLUE}
                />
                <Text style={styles.welcomeTitle}>Welcome, Officer</Text>
              </View>
              <Text style={styles.welcomeSubtitle}>
                Access law enforcement tools to issue AMBER Alerts, coordinate
                responses, and track ongoing cases.
              </Text>

              {/* Police Features with Icons */}
              <View style={styles.featuresGrid}>
                <View style={styles.featureItem}>
                  <View
                    style={[
                      styles.featureIcon,
                      { backgroundColor: 'rgba(74, 144, 226, 0.15)' },
                    ]}
                  >
                    <MaterialCommunityIcons
                      name="alert"
                      size={24}
                      color={POLICE_BLUE}
                    />
                  </View>
                  <Text style={styles.featureText}>Issue Alert</Text>
                </View>
                <View style={styles.featureItem}>
                  <View
                    style={[
                      styles.featureIcon,
                      { backgroundColor: 'rgba(74, 144, 226, 0.15)' },
                    ]}
                  >
                    <MaterialCommunityIcons
                      name="folder-multiple"
                      size={24}
                      color={POLICE_BLUE}
                    />
                  </View>
                  <Text style={styles.featureText}>Case Management</Text>
                </View>
                <View style={styles.featureItem}>
                  <View
                    style={[
                      styles.featureIcon,
                      { backgroundColor: 'rgba(74, 144, 226, 0.15)' },
                    ]}
                  >
                    <Icon name="line-chart" size={24} color={POLICE_BLUE} />
                  </View>
                  <Text style={styles.featureText}>Analytics</Text>
                </View>
                <View style={styles.featureItem}>
                  <View
                    style={[
                      styles.featureIcon,
                      { backgroundColor: 'rgba(74, 144, 226, 0.15)' },
                    ]}
                  >
                    <Icon name="file-text" size={24} color={POLICE_BLUE} />
                  </View>
                  <Text style={styles.featureText}>Reports</Text>
                </View>
              </View>

              {/* Additional Police Tools */}
              <View style={styles.policeTools}>
                <View style={styles.toolChip}>
                  <MaterialCommunityIcons
                    name="radio-handheld"
                    size={16}
                    color={POLICE_BLUE}
                  />
                  <Text style={styles.toolText}>Dispatch</Text>
                </View>
                <View style={styles.toolChip}>
                  <MaterialCommunityIcons
                    name="cctv"
                    size={16}
                    color={POLICE_BLUE}
                  />
                  <Text style={styles.toolText}>Surveillance</Text>
                </View>
                <View style={styles.toolChip}>
                  <MaterialCommunityIcons
                    name="car"
                    size={16}
                    color={POLICE_BLUE}
                  />
                  <Text style={styles.toolText}>Patrol Units</Text>
                </View>
              </View>
            </>
          )}
        </Animated.View>

        {/* Action Buttons with Icons */}
        <View style={styles.buttonContainer}>
          <TouchableOpacity
            style={[
              styles.button,
              styles.loginButton,
              selectedTab === 'police' && styles.policeLoginButton,
            ]}
            onPress={handleLoginPress}
            activeOpacity={0.8}
          >
            <Icon
              name="sign-in"
              size={18}
              color={TEXT_DARK}
              style={styles.buttonIcon}
            />
            <Text style={styles.loginButtonText}>Login</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.button,
              styles.registerButton,
              selectedTab === 'police' && styles.policeRegisterButton,
            ]}
            onPress={handleRegisterPress}
            activeOpacity={0.8}
          >
            <AntDesign
              name="adduser"
              size={18}
              color={selectedTab === 'police' ? POLICE_BLUE : AMBER_PRIMARY}
              style={styles.buttonIcon}
            />
            <Text
              style={[
                styles.registerButtonText,
                selectedTab === 'police' && styles.policeRegisterButtonText,
              ]}
            >
              {selectedTab === 'public'
                ? 'Register as Guardian'
                : 'Join our Amber Team'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Emergency Contact with Icon */}
        <View style={styles.emergencyContact}>
          <MaterialCommunityIcons
            name="alert-decagram"
            size={16}
            color={AMBER_PRIMARY}
          />
          <Text style={styles.emergencyText}>In case of emergency</Text>
          <Text style={styles.emergencyNumber}>911 • 1-800-THE-LOST</Text>
        </View>
      </View>

      {/* Alert Siren Bar - Bottom */}
      <View style={styles.sirenBarBottom}>
        <View style={styles.sirenStripe} />
        <View style={[styles.sirenStripe, styles.sirenStripeMiddle]} />
        <View style={styles.sirenStripe} />
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BACKGROUND_DARK,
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
    backgroundColor: POLICE_BLUE,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 40,
    paddingBottom: 20,
  },
  logoSection: {
    alignItems: 'center',
    marginBottom: 20,
  },
  logoContainer: {
    position: 'relative',
    marginBottom: 10,
  },
  logo: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 3,
    borderColor: AMBER_PRIMARY,
  },
  alertBadge: {
    position: 'absolute',
    bottom: -5,
    right: -10,
    backgroundColor: AMBER_PRIMARY,
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: TEXT_LIGHT,
    justifyContent: 'center',
    alignItems: 'center',
  },
  appName: {
    fontSize: 28,
    fontWeight: '900',
    color: AMBER_PRIMARY,
    letterSpacing: 2,
    marginBottom: 4,
  },
  tagline: {
    fontSize: 12,
    color: TEXT_LIGHT,
    opacity: 0.8,
    letterSpacing: 0.5,
  },
  tabContainer: {
    alignItems: 'center',
    marginBottom: 25,
  },
  tabBackground: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 40,
    padding: 0,
    width: TAB_CONTAINER_WIDTH,
    overflow: 'hidden', // ✅ important
  },
  tabIndicator: {
    position: 'absolute',
    width: '50%',
    height: '100%',
    backgroundColor: AMBER_PRIMARY,
    borderRadius: 40,
  },
  tab: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    zIndex: 1,
  },
  tabContent: {
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    // gap: 6,
  },
  tabText: {
    color: TEXT_LIGHT,
    fontSize: 14,
    fontWeight: '600',
    opacity: 0.7,
  },
  tabTextActive: {
    color: TEXT_DARK,
    opacity: 1,
    fontWeight: '700',
  },
  dynamicContent: {
    alignItems: 'center',
    marginBottom: 15,
  },
  welcomeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 8,
  },
  welcomeTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: TEXT_LIGHT,
    textAlign: 'center',
  },
  welcomeSubtitle: {
    fontSize: 14,
    color: TEXT_LIGHT,
    opacity: 0.8,
    textAlign: 'center',
    marginBottom: 20,
    paddingHorizontal: 15,
    lineHeight: 20,
  },
  featuresGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 12,
    marginBottom: 15,
  },
  featureItem: {
    width: (width - 100) / 2,
    alignItems: 'center',
    marginBottom: 10,
  },
  featureIcon: {
    width: 55,
    height: 55,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  featureText: {
    fontSize: 12,
    color: TEXT_LIGHT,
    textAlign: 'center',
    opacity: 0.9,
    fontWeight: '500',
  },
  policeTools: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    marginTop: 5,
    marginBottom: 10,
  },
  toolChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(74, 144, 226, 0.1)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(74, 144, 226, 0.3)',
    gap: 4,
  },
  toolText: {
    fontSize: 11,
    color: TEXT_LIGHT,
    fontWeight: '500',
  },
  buttonContainer: {
    width: '100%',
    marginTop: 5,
  },
  button: {
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 12,
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 5,
  },
  buttonIcon: {
    marginRight: 4,
  },
  loginButton: {
    backgroundColor: AMBER_PRIMARY,
  },
  policeLoginButton: {
    backgroundColor: POLICE_BLUE,
  },
  loginButtonText: {
    fontSize: 18,
    fontWeight: '700',
    color: TEXT_DARK,
    letterSpacing: 1,
  },
  registerButton: {
    backgroundColor: 'transparent',
    borderWidth: 2,
    borderColor: AMBER_PRIMARY,
  },
  policeRegisterButton: {
    borderColor: POLICE_BLUE,
  },
  registerButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: AMBER_PRIMARY,
  },
  policeRegisterButtonText: {
    color: POLICE_BLUE,
  },
  emergencyContact: {
    position: 'absolute',
    bottom: 10,
    alignSelf: 'center',
    alignItems: 'center',
    flexDirection: 'row',
    gap: 6,
  },
  emergencyText: {
    fontSize: 11,
    color: TEXT_LIGHT,
    opacity: 0.6,
  },
  emergencyNumber: {
    fontSize: 11,
    color: AMBER_PRIMARY,
    fontWeight: '700',
    letterSpacing: 0.5,
    marginLeft: 4,
  },
});

export default WelcomeScreen;
