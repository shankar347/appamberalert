import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Image,
  SafeAreaView,
  Dimensions,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  interpolate,
  Extrapolate,
} from 'react-native-reanimated';
import Icon from 'react-native-vector-icons/FontAwesome';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import AntDesign from 'react-native-vector-icons/AntDesign';
import { DEPARTMENT_OPTIONS, YEAR_OPTIONS } from '../utils/statedata';
import { apiUrl } from '../utils/tools';
import { useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import useNotification from '../hooks/useNotification';
import Notification from '../components/Notification'; // Add this import

const { width, height } = Dimensions.get('window');

// AMBER Alert colors
const AMBER_PRIMARY = '#FF8F00';
const AMBER_DARK = '#C46F00';
const POLICE_BLUE = '#4A90E2';
const BACKGROUND_DARK = '#1A1A2E';
const TEXT_LIGHT = '#FFFFFF';
const TEXT_DARK = '#16213E';
const INPUT_BACKGROUND = 'rgba(255, 255, 255, 0.08)';
const INPUT_BORDER = 'rgba(255, 143, 0, 0.3)';

// Year options

// Department options based on year

const UserSignup = ({ navigation }) => {
  // Form state
  const [formData, setFormData] = useState({
    username: '',
    password: '',
    confirmPassword: '',
    mobile: '',
    email: '',
    year: '',
    department: '',
    address: '',
    city: '',
    pincode: '',
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [showYearDropdown, setShowYearDropdown] = useState(false);
  const [showDeptDropdown, setShowDeptDropdown] = useState(false);
  const [selectedYear, setSelectedYear] = useState(null);
  const [selectedDept, setSelectedDept] = useState(null);
  const [errors, setErrors] = useState({});

  // Animation values
  const formOpacity = useSharedValue(1);
  const yearDropdownHeight = useSharedValue(0);
  const deptDropdownHeight = useSharedValue(0);

  const { login } = useContext(AuthContext);

  // Animated styles
  const yearDropdownStyle = useAnimatedStyle(() => ({
    maxHeight: yearDropdownHeight.value,
    opacity: interpolate(
      yearDropdownHeight.value,
      [0, 200],
      [0, 1],
      Extrapolate.CLAMP,
    ),
  }));

  const deptDropdownStyle = useAnimatedStyle(() => ({
    maxHeight: deptDropdownHeight.value,
    opacity: interpolate(
      deptDropdownHeight.value,
      [0, 200],
      [0, 1],
      Extrapolate.CLAMP,
    ),
  }));

  // Toggle dropdowns with animation
  const toggleYearDropdown = () => {
    setShowYearDropdown(!showYearDropdown);
    yearDropdownHeight.value = withSpring(showYearDropdown ? 0 : 200, {
      damping: 15,
      stiffness: 150,
    });
  };

  const toggleDeptDropdown = () => {
    if (!formData.year) {
      Alert.alert('Select Year', 'Please select your year first');
      return;
    }
    setShowDeptDropdown(!showDeptDropdown);
    deptDropdownHeight.value = withSpring(showDeptDropdown ? 0 : 200, {
      damping: 15,
      stiffness: 150,
    });
  };

  // Handle year selection
  const handleYearSelect = year => {
    setSelectedYear(year);
    setFormData({ ...formData, year: year.value, department: '' });
    setSelectedDept(null);
    setShowYearDropdown(false);
    yearDropdownHeight.value = withSpring(0);
  };

  // Handle department selection
  const handleDeptSelect = dept => {
    setSelectedDept(dept);
    setFormData({ ...formData, department: dept.value });
    setShowDeptDropdown(false);
    deptDropdownHeight.value = withSpring(0);
  };

  // Validate form
  const validateForm = () => {
    const newErrors = {};

    if (!formData.username.trim()) {
      newErrors.username = 'Username is required';
    } else if (formData.username.length < 3) {
      newErrors.username = 'Username must be at least 3 characters';
    }

    if (!formData.password) {
      newErrors.password = 'Password is required';
    } else if (formData.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters';
    }

    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    if (!formData.mobile) {
      newErrors.mobile = 'Mobile number is required';
    } else if (!/^\d{10}$/.test(formData.mobile)) {
      newErrors.mobile = 'Enter valid 10-digit mobile number';
    }

    if (!formData.email) {
      newErrors.email = 'Email is required';
    } else if (!/^\S+@\S+\.\S+$/.test(formData.email)) {
      newErrors.email = 'Enter valid email address';
    }

    if (!formData.year) {
      newErrors.year = 'Please select your year';
    }

    if (!formData.department) {
      newErrors.department = 'Please select your department';
    }

    if (!formData.address.trim()) {
      newErrors.address = 'Address is required';
    }

    if (!formData.city.trim()) {
      newErrors.city = 'City is required';
    }

    if (!formData.pincode) {
      newErrors.pincode = 'Pincode is required';
    } else if (!/^\d{6}$/.test(formData.pincode)) {
      newErrors.pincode = 'Enter valid 6-digit pincode';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };
  const { notification, showNotification, hideNotification } =
    useNotification();
  // Handle signup

  const handleSignup = async () => {
    if (!validateForm()) {
      showNotification('error', 'Please fill all required fields correctly');
      return;
    }

    const form = new FormData();

    Object.keys(formData).forEach(key => {
      form.append(key, formData[key]);
    });

    form.append('role', 'user');

    try {
      showNotification('info', 'Creating your account...');

      const res = await fetch(`${apiUrl}/user/signup`, {
        method: 'POST',
        body: form,
      });

      const data = await res.json();

      if (!data.success) {
        showNotification('error', data.message || 'Error in signup');
        return;
      }

      // Save user globally
      // await login(data.data);
      navigation.navigate('Login');
      showNotification('success', 'User account created successfully!');
    } catch (err) {
      showNotification(
        'error',
        err.message || 'Network error. Please try again.',
      );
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

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Header with Back Button */}
          <View style={styles.header}>
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => navigation.goBack()}
            >
              <AntDesign name="arrowleft" size={24} color={TEXT_LIGHT} />
            </TouchableOpacity>
            <View style={styles.logoContainer}>
              <Image
                source={require('../assets/careerlogo.jpg')}
                style={styles.logo}
              />
              <View style={styles.alertBadge}>
                <Icon name="warning" size={10} color={TEXT_DARK} />
              </View>
            </View>
            <Text style={styles.headerTitle}>Guardian Registration</Text>
            <Text style={styles.headerSubtitle}>
              Join the AMBER Alert network
            </Text>
          </View>

          {/* Form */}
          <Animated.View
            style={[styles.formContainer, { opacity: formOpacity }]}
          >
            {/* Username Field */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>
                <Icon name="user" size={14} color={AMBER_PRIMARY} /> Username
              </Text>
              <View
                style={[
                  styles.inputWrapper,
                  errors.username && styles.inputError,
                ]}
              >
                <Icon
                  name="user-circle"
                  size={18}
                  color={AMBER_PRIMARY}
                  style={styles.inputIcon}
                />
                <TextInput
                  style={styles.input}
                  placeholder="Enter username"
                  placeholderTextColor="rgba(255, 255, 255, 0.5)"
                  value={formData.username}
                  onChangeText={text =>
                    setFormData({ ...formData, username: text })
                  }
                  autoCapitalize="none"
                />
              </View>
              {errors.username && (
                <Text style={styles.errorText}>{errors.username}</Text>
              )}
            </View>

            {/* Password Field */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>
                <Icon name="lock" size={14} color={AMBER_PRIMARY} /> Password
              </Text>
              <View
                style={[
                  styles.inputWrapper,
                  errors.password && styles.inputError,
                ]}
              >
                <Icon
                  name="lock"
                  size={18}
                  color={AMBER_PRIMARY}
                  style={styles.inputIcon}
                />
                <TextInput
                  style={styles.input}
                  placeholder="Enter password"
                  placeholderTextColor="rgba(255, 255, 255, 0.5)"
                  secureTextEntry={!showPassword}
                  value={formData.password}
                  onChangeText={text =>
                    setFormData({ ...formData, password: text })
                  }
                />
                <TouchableOpacity
                  onPress={() => setShowPassword(!showPassword)}
                >
                  <Icon
                    name={showPassword ? 'eye-slash' : 'eye'}
                    size={18}
                    color="rgba(255, 255, 255, 0.5)"
                  />
                </TouchableOpacity>
              </View>
              {errors.password && (
                <Text style={styles.errorText}>{errors.password}</Text>
              )}
            </View>

            {/* Confirm Password Field */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>
                <Icon name="lock" size={14} color={AMBER_PRIMARY} /> Confirm
                Password
              </Text>
              <View
                style={[
                  styles.inputWrapper,
                  errors.confirmPassword && styles.inputError,
                ]}
              >
                <Icon
                  name="lock"
                  size={18}
                  color={AMBER_PRIMARY}
                  style={styles.inputIcon}
                />
                <TextInput
                  style={styles.input}
                  placeholder="Confirm password"
                  placeholderTextColor="rgba(255, 255, 255, 0.5)"
                  secureTextEntry={!showConfirmPassword}
                  value={formData.confirmPassword}
                  onChangeText={text =>
                    setFormData({ ...formData, confirmPassword: text })
                  }
                />
                <TouchableOpacity
                  onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                >
                  <Icon
                    name={showConfirmPassword ? 'eye-slash' : 'eye'}
                    size={18}
                    color="rgba(255, 255, 255, 0.5)"
                  />
                </TouchableOpacity>
              </View>
              {errors.confirmPassword && (
                <Text style={styles.errorText}>{errors.confirmPassword}</Text>
              )}
            </View>

            {/* Mobile Number Field */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>
                <Icon name="phone" size={14} color={AMBER_PRIMARY} /> Mobile
                Number
              </Text>
              <View
                style={[
                  styles.inputWrapper,
                  errors.mobile && styles.inputError,
                ]}
              >
                <Icon
                  name="phone"
                  size={18}
                  color={AMBER_PRIMARY}
                  style={styles.inputIcon}
                />
                <TextInput
                  style={styles.input}
                  placeholder="Enter 10-digit mobile number"
                  placeholderTextColor="rgba(255, 255, 255, 0.5)"
                  keyboardType="phone-pad"
                  maxLength={10}
                  value={formData.mobile}
                  onChangeText={text =>
                    setFormData({ ...formData, mobile: text })
                  }
                />
              </View>
              {errors.mobile && (
                <Text style={styles.errorText}>{errors.mobile}</Text>
              )}
            </View>

            {/* Email Field */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>
                <Icon name="envelope" size={14} color={AMBER_PRIMARY} /> Email
              </Text>
              <View
                style={[styles.inputWrapper, errors.email && styles.inputError]}
              >
                <Icon
                  name="envelope"
                  size={18}
                  color={AMBER_PRIMARY}
                  style={styles.inputIcon}
                />
                <TextInput
                  style={styles.input}
                  placeholder="Enter email address"
                  placeholderTextColor="rgba(255, 255, 255, 0.5)"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  value={formData.email}
                  onChangeText={text =>
                    setFormData({ ...formData, email: text })
                  }
                />
              </View>
              {errors.email && (
                <Text style={styles.errorText}>{errors.email}</Text>
              )}
            </View>

            {/* Year Selection Dropdown */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>
                <MaterialCommunityIcons
                  name="map-marker-radius"
                  size={14}
                  color={AMBER_PRIMARY}
                />{' '}
                State
              </Text>
              <TouchableOpacity
                style={[
                  styles.dropdownButton,
                  errors.year && styles.inputError,
                ]}
                onPress={toggleYearDropdown}
              >
                <MaterialCommunityIcons
                  name="map-marker-radius"
                  size={18}
                  color={AMBER_PRIMARY}
                  style={styles.inputIcon}
                />
                <Text
                  style={[
                    styles.dropdownText,
                    !selectedYear && styles.placeholderText,
                  ]}
                >
                  {selectedYear ? selectedYear.label : 'Select your year'}
                </Text>
                <Icon
                  name={showYearDropdown ? 'chevron-up' : 'chevron-down'}
                  size={16}
                  color="rgba(255, 255, 255, 0.5)"
                />
              </TouchableOpacity>

              {/* Year Dropdown */}
              <Animated.View style={[styles.dropdownList, yearDropdownStyle]}>
                <ScrollView nestedScrollEnabled>
                  {YEAR_OPTIONS.map(year => (
                    <TouchableOpacity
                      key={year.id}
                      style={[
                        styles.dropdownItem,
                        selectedYear?.id === year.id &&
                          styles.dropdownItemSelected,
                      ]}
                      onPress={() => handleYearSelect(year)}
                    >
                      <Text
                        style={[
                          styles.dropdownItemText,
                          selectedYear?.id === year.id &&
                            styles.dropdownItemTextSelected,
                        ]}
                      >
                        {year.label}
                      </Text>
                      {selectedYear?.id === year.id && (
                        <Icon name="check" size={14} color={AMBER_PRIMARY} />
                      )}
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </Animated.View>
              {errors.year && (
                <Text style={styles.errorText}>{errors.year}</Text>
              )}
            </View>

            {/* Department Selection Dropdown */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>
                <MaterialCommunityIcons
                  name="office-building-marker-outline"
                  size={14}
                  color={AMBER_PRIMARY}
                />{' '}
                District
              </Text>
              <TouchableOpacity
                style={[
                  styles.dropdownButton,
                  errors.department && styles.inputError,
                ]}
                onPress={toggleDeptDropdown}
              >
                <MaterialCommunityIcons
                  name="office-building-marker-outline"
                  size={18}
                  color={AMBER_PRIMARY}
                  style={styles.inputIcon}
                />
                <Text
                  style={[
                    styles.dropdownText,
                    !selectedDept && styles.placeholderText,
                  ]}
                >
                  {selectedDept
                    ? selectedDept.label
                    : formData.year
                    ? 'Select district'
                    : 'Select state first'}
                </Text>
                <Icon
                  name={showDeptDropdown ? 'chevron-up' : 'chevron-down'}
                  size={16}
                  color="rgba(255, 255, 255, 0.5)"
                />
              </TouchableOpacity>

              {/* Department Dropdown */}
              <Animated.View style={[styles.dropdownList, deptDropdownStyle]}>
                <ScrollView nestedScrollEnabled>
                  {formData.year &&
                    DEPARTMENT_OPTIONS[formData.year]?.map(dept => (
                      <TouchableOpacity
                        key={dept.id}
                        style={[
                          styles.dropdownItem,
                          selectedDept?.id === dept.id &&
                            styles.dropdownItemSelected,
                        ]}
                        onPress={() => handleDeptSelect(dept)}
                      >
                        <Text
                          style={[
                            styles.dropdownItemText,
                            selectedDept?.id === dept.id &&
                              styles.dropdownItemTextSelected,
                          ]}
                        >
                          {dept.label}
                        </Text>
                        {selectedDept?.id === dept.id && (
                          <Icon name="check" size={14} color={AMBER_PRIMARY} />
                        )}
                      </TouchableOpacity>
                    ))}
                </ScrollView>
              </Animated.View>
              {errors.department && (
                <Text style={styles.errorText}>{errors.department}</Text>
              )}
            </View>

            {/* Address Field */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>
                <Icon name="home" size={14} color={AMBER_PRIMARY} /> Address
              </Text>
              <View
                style={[
                  styles.inputWrapper,
                  errors.address && styles.inputError,
                ]}
              >
                <Icon
                  name="home"
                  size={18}
                  color={AMBER_PRIMARY}
                  style={styles.addressIcon}
                />
                <TextInput
                  style={[styles.input, styles.textArea]}
                  placeholder="Enter your address"
                  placeholderTextColor="rgba(255, 255, 255, 0.5)"
                  multiline
                  numberOfLines={3}
                  value={formData.address}
                  onChangeText={text =>
                    setFormData({ ...formData, address: text })
                  }
                />
              </View>
              {errors.address && (
                <Text style={styles.errorText}>{errors.address}</Text>
              )}
            </View>

            {/* City Field */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>
                <Icon name="building" size={14} color={AMBER_PRIMARY} /> City
              </Text>
              <View
                style={[styles.inputWrapper, errors.city && styles.inputError]}
              >
                <Icon
                  name="building"
                  size={18}
                  color={AMBER_PRIMARY}
                  style={styles.inputIcon}
                />
                <TextInput
                  style={styles.input}
                  placeholder="Enter your city"
                  placeholderTextColor="rgba(255, 255, 255, 0.5)"
                  value={formData.city}
                  onChangeText={text =>
                    setFormData({ ...formData, city: text })
                  }
                />
              </View>
              {errors.city && (
                <Text style={styles.errorText}>{errors.city}</Text>
              )}
            </View>

            {/* Pincode Field */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>
                <Icon name="map-pin" size={14} color={AMBER_PRIMARY} /> Pincode
              </Text>
              <View
                style={[
                  styles.inputWrapper,
                  errors.pincode && styles.inputError,
                ]}
              >
                <Icon
                  name="map-pin"
                  size={18}
                  color={AMBER_PRIMARY}
                  style={styles.inputIcon}
                />
                <TextInput
                  style={styles.input}
                  placeholder="Enter 6-digit pincode"
                  placeholderTextColor="rgba(255, 255, 255, 0.5)"
                  keyboardType="numeric"
                  maxLength={6}
                  value={formData.pincode}
                  onChangeText={text =>
                    setFormData({ ...formData, pincode: text })
                  }
                />
              </View>
              {errors.pincode && (
                <Text style={styles.errorText}>{errors.pincode}</Text>
              )}
            </View>

            {/* Terms and Conditions */}
            <View style={styles.termsContainer}>
              <MaterialCommunityIcons
                name="shield-check"
                size={20}
                color={AMBER_PRIMARY}
              />
              <Text style={styles.termsText}>
                By registering, you agree to our{' '}
                <Text style={styles.termsLink}>Terms of Service</Text> and{' '}
                <Text style={styles.termsLink}>Privacy Policy</Text>
              </Text>
            </View>

            {/* Signup Button */}
            <TouchableOpacity
              style={styles.signupButton}
              onPress={handleSignup}
              activeOpacity={0.8}
            >
              <Text style={styles.signupButtonText}>Create Account</Text>
              <Icon name="arrow-right" size={16} color={TEXT_DARK} />
            </TouchableOpacity>

            {/* Login Link */}
            <View style={styles.loginContainer}>
              <Text style={styles.loginText}>Already have an account? </Text>
              <TouchableOpacity onPress={() => navigation.navigate('Login')}>
                <Text style={styles.loginLink}>Login</Text>
              </TouchableOpacity>
            </View>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Alert Siren Bar - Bottom */}
      <View style={styles.sirenBarBottom}>
        <View style={styles.sirenStripe} />
        <View style={[styles.sirenStripe, styles.sirenStripeMiddle]} />
        <View style={styles.sirenStripe} />
      </View>
      <Notification
        visible={notification.visible}
        type={notification.type}
        message={notification.message}
        onClose={hideNotification}
        duration={3000}
        position="top"
      />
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
    backgroundColor: 'rgba(255, 143, 0, 0.03)',
    top: -width * 0.3,
    right: -width * 0.2,
  },
  patternCircle2: {
    position: 'absolute',
    width: width * 1.1,
    height: width * 1.1,
    borderRadius: (width * 1.1) / 2,
    backgroundColor: 'rgba(74, 144, 226, 0.03)',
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
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 20,
  },
  header: {
    alignItems: 'center',
    paddingTop: 20,
    paddingBottom: 20,
    position: 'relative',
  },
  backButton: {
    position: 'absolute',
    left: 20,
    top: 20,
    zIndex: 10,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoContainer: {
    position: 'relative',
    marginBottom: 10,
  },
  logo: {
    width: 70,
    height: 70,
    borderRadius: 35,
    borderWidth: 2,
    borderColor: AMBER_PRIMARY,
  },
  alertBadge: {
    position: 'absolute',
    bottom: -3,
    right: -5,
    backgroundColor: AMBER_PRIMARY,
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: TEXT_LIGHT,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: TEXT_LIGHT,
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 12,
    color: TEXT_LIGHT,
    opacity: 0.7,
  },
  formContainer: {
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  inputGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    color: TEXT_LIGHT,
    marginBottom: 6,
    fontWeight: '600',
    flexDirection: 'row',
    alignItems: 'center',
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: INPUT_BACKGROUND,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: INPUT_BORDER,
    paddingHorizontal: 12,
    minHeight: 50,
  },
  inputError: {
    borderColor: '#FF4444',
    borderWidth: 1.5,
  },
  inputIcon: {
    marginRight: 10,
  },
  addressIcon: {
    marginRight: 10,
    marginTop: -35,
  },
  input: {
    flex: 1,
    color: TEXT_LIGHT,
    fontSize: 14,
    paddingVertical: 12,
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  errorText: {
    color: '#FF4444',
    fontSize: 12,
    marginTop: 4,
    marginLeft: 4,
  },
  dropdownButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: INPUT_BACKGROUND,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: INPUT_BORDER,
    paddingHorizontal: 12,
    minHeight: 50,
  },
  dropdownText: {
    flex: 1,
    color: TEXT_LIGHT,
    fontSize: 14,
  },
  placeholderText: {
    color: 'rgba(255, 255, 255, 0.5)',
  },
  dropdownList: {
    backgroundColor: 'rgba(30, 30, 50, 0.95)',
    borderRadius: 12,
    marginTop: 4,
    borderWidth: 1,
    borderColor: AMBER_PRIMARY,
    overflow: 'hidden',
  },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 143, 0, 0.2)',
  },
  dropdownItemSelected: {
    backgroundColor: 'rgba(255, 143, 0, 0.15)',
  },
  dropdownItemText: {
    color: TEXT_LIGHT,
    fontSize: 14,
  },
  dropdownItemTextSelected: {
    color: AMBER_PRIMARY,
    fontWeight: '600',
  },
  termsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginVertical: 20,
    paddingHorizontal: 10,
  },
  termsText: {
    flex: 1,
    color: TEXT_LIGHT,
    fontSize: 12,
    opacity: 0.8,
    lineHeight: 18,
  },
  termsLink: {
    color: AMBER_PRIMARY,
    fontWeight: '600',
  },
  signupButton: {
    backgroundColor: AMBER_PRIMARY,
    borderRadius: 12,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 16,
    shadowColor: AMBER_PRIMARY,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  signupButtonText: {
    fontSize: 18,
    fontWeight: '700',
    color: TEXT_DARK,
    letterSpacing: 1,
  },
  loginContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  loginText: {
    color: TEXT_LIGHT,
    opacity: 0.7,
    fontSize: 14,
  },
  loginLink: {
    color: AMBER_PRIMARY,
    fontSize: 14,
    fontWeight: '700',
  },
});

export default UserSignup;
