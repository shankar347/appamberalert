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
  Modal,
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
import { launchCamera, launchImageLibrary } from 'react-native-image-picker';
import { DEPARTMENT_OPTIONS, YEAR_OPTIONS } from '../utils/statedata';
import { useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import { apiUrl } from '../utils/tools';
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
const INPUT_BORDER = 'rgba(74, 144, 226, 0.3)';

// Designation options
const DESIGNATION_OPTIONS = [
  { id: 1, label: 'Police Constable', value: 'constable' },
  { id: 2, label: 'Head Constable', value: 'head_constable' },
  { id: 3, label: 'Assistant Sub-Inspector', value: 'asi' },
  { id: 4, label: 'Sub-Inspector', value: 'si' },
  { id: 5, label: 'Inspector', value: 'inspector' },
  { id: 6, label: 'Deputy Superintendent', value: 'dy_sp' },
  { id: 7, label: 'Superintendent of Police', value: 'sp' },
  { id: 8, label: 'Deputy Commissioner', value: 'dcp' },
  { id: 9, label: 'Commissioner', value: 'cp' },
];

// Police station name options
const POLICE_STATION_OPTIONS = [
  { id: 1, label: 'Central Police Station', value: 'central' },
  { id: 2, label: 'North Police Station', value: 'north' },
  { id: 3, label: 'South Police Station', value: 'south' },
  { id: 4, label: 'East Police Station', value: 'east' },
  { id: 5, label: 'West Police Station', value: 'west' },
  { id: 6, label: 'Cyber Crime Cell', value: 'cyber' },
  { id: 7, label: 'Traffic Police', value: 'traffic' },
  { id: 8, label: 'Women Police Station', value: 'women' },
  { id: 9, label: 'Crime Branch', value: 'crime_branch' },
];

const PoliceSignup = ({ navigation }) => {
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
    // Police specific fields
    badgeNumber: '',
    policeStation: '',
    designation: '',
    serviceYears: '',
    employeeId: '',
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [showYearDropdown, setShowYearDropdown] = useState(false);
  const [showDeptDropdown, setShowDeptDropdown] = useState(false);
  const [showStationDropdown, setShowStationDropdown] = useState(false);
  const [showDesignationDropdown, setShowDesignationDropdown] = useState(false);
  const [selectedYear, setSelectedYear] = useState(null);
  const [selectedDept, setSelectedDept] = useState(null);
  const [selectedStation, setSelectedStation] = useState(null);
  const [selectedDesignation, setSelectedDesignation] = useState(null);
  const [errors, setErrors] = useState({});

  // Camera/Image state - separate for each image type
  const [selfieImage, setSelfieImage] = useState(null);
  const [idProofImage, setIdProofImage] = useState(null);
  const [badgeImage, setBadgeImage] = useState(null);

  // Modal state
  const [showImageModal, setShowImageModal] = useState(false);
  const [selectedImageType, setSelectedImageType] = useState(null); // 'selfie', 'idProof', 'badge'

  // Animation values
  const formOpacity = useSharedValue(1);
  const yearDropdownHeight = useSharedValue(0);
  const deptDropdownHeight = useSharedValue(0);
  const stationDropdownHeight = useSharedValue(0);
  const designationDropdownHeight = useSharedValue(0);

  const { login } = useContext(AuthContext);
  const { notification, showNotification, hideNotification } =
    useNotification();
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

  const stationDropdownStyle = useAnimatedStyle(() => ({
    maxHeight: stationDropdownHeight.value,
    opacity: interpolate(
      stationDropdownHeight.value,
      [0, 200],
      [0, 1],
      Extrapolate.CLAMP,
    ),
  }));

  const designationDropdownStyle = useAnimatedStyle(() => ({
    maxHeight: designationDropdownHeight.value,
    opacity: interpolate(
      designationDropdownHeight.value,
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

  const toggleStationDropdown = () => {
    setShowStationDropdown(!showStationDropdown);
    stationDropdownHeight.value = withSpring(showStationDropdown ? 0 : 200, {
      damping: 15,
      stiffness: 150,
    });
  };

  const toggleDesignationDropdown = () => {
    setShowDesignationDropdown(!showDesignationDropdown);
    designationDropdownHeight.value = withSpring(
      showDesignationDropdown ? 0 : 200,
      {
        damping: 15,
        stiffness: 150,
      },
    );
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

  // Handle police station selection
  const handleStationSelect = station => {
    setSelectedStation(station);
    setFormData({ ...formData, policeStation: station.value });
    setShowStationDropdown(false);
    stationDropdownHeight.value = withSpring(0);
  };

  // Handle designation selection
  const handleDesignationSelect = designation => {
    setSelectedDesignation(designation);
    setFormData({ ...formData, designation: designation.value });
    setShowDesignationDropdown(false);
    designationDropdownHeight.value = withSpring(0);
  };

  // Camera functions for specific image types
  const openImagePicker = type => {
    setSelectedImageType(type);
    setShowImageModal(true);
  };

  const openCamera = () => {
    const options = {
      mediaType: 'photo',
      includeBase64: false,
      maxHeight: 2000,
      maxWidth: 2000,
      quality: 1,
      saveToPhotos: true,
    };

    launchCamera(options, response => {
      if (response.didCancel) {
        console.log('User cancelled camera');
      } else if (response.error) {
        console.log('Camera Error: ', response.error);
        Alert.alert('Error', 'Failed to capture image');
      } else if (response.assets && response.assets[0]) {
        const source = { uri: response.assets[0].uri };

        // Set image based on selected type
        if (selectedImageType === 'selfie') {
          setSelfieImage(source);
        } else if (selectedImageType === 'idProof') {
          setIdProofImage(source);
        } else if (selectedImageType === 'badge') {
          setBadgeImage(source);
        }
      }
      setShowImageModal(false);
      setSelectedImageType(null);
    });
  };

  const openGallery = () => {
    const options = {
      mediaType: 'photo',
      includeBase64: false,
      maxHeight: 2000,
      maxWidth: 2000,
      quality: 1,
    };

    launchImageLibrary(options, response => {
      if (response.didCancel) {
        console.log('User cancelled gallery');
      } else if (response.error) {
        console.log('Gallery Error: ', response.error);
        Alert.alert('Error', 'Failed to select image');
      } else if (response.assets && response.assets[0]) {
        const source = { uri: response.assets[0].uri };

        // Set image based on selected type
        if (selectedImageType === 'selfie') {
          setSelfieImage(source);
        } else if (selectedImageType === 'idProof') {
          setIdProofImage(source);
        } else if (selectedImageType === 'badge') {
          setBadgeImage(source);
        }
      }
      setShowImageModal(false);
      setSelectedImageType(null);
    });
  };

  // Validate form
  const validateForm = () => {
    const newErrors = {};

    // Basic fields validation
    if (!formData.username.trim()) {
      newErrors.username = 'Username is required';
    } else if (formData.username.length < 3) {
      newErrors.username = 'Username must be at least 3 characters';
    }

    if (!formData.password) {
      newErrors.password = 'Password is required';
    } else if (formData.password.length < 8) {
      newErrors.password =
        'Password must be at least 8 characters for police account';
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

    // Police specific validation
    if (!formData.badgeNumber) {
      newErrors.badgeNumber = 'Badge number is required';
    }

    if (!formData.policeStation) {
      newErrors.policeStation = 'Police station is required';
    }

    if (!formData.designation) {
      newErrors.designation = 'Designation is required';
    }

    if (!formData.serviceYears) {
      newErrors.serviceYears = 'Years of service is required';
    } else if (
      isNaN(formData.serviceYears) ||
      parseInt(formData.serviceYears) < 0
    ) {
      newErrors.serviceYears = 'Enter valid years of service';
    }

    if (!formData.employeeId) {
      newErrors.employeeId = 'Employee ID is required';
    }

    if (!formData.year) {
      newErrors.year = 'Please select your educational year';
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

    // Image validation
    if (!selfieImage) {
      newErrors.selfie = 'Selfie photo is required';
    }

    if (!idProofImage) {
      newErrors.idProof = 'ID proof is required';
    }

    if (!badgeImage) {
      newErrors.badge = 'Badge photo is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSignup = async () => {
    // Uncomment this when you want to enable validation
    if (!validateForm()) {
      showNotification('error', 'Please fill all required fields correctly');
      return;
    }

    const form = new FormData();

    Object.keys(formData).forEach(key => {
      form.append(key, formData[key]);
    });

    form.append('role', 'police');

    if (selfieImage) {
      form.append('selfie', {
        uri: selfieImage.uri,
        name: 'selfie.jpg',
        type: 'image/jpeg',
      });
    }

    if (idProofImage) {
      form.append('idProof', {
        uri: idProofImage.uri,
        name: 'idproof.jpg',
        type: 'image/jpeg',
      });
    }

    if (badgeImage) {
      form.append('badge', {
        uri: badgeImage.uri,
        name: 'badge.jpg',
        type: 'image/jpeg',
      });
    }

    try {
      // Show loading notification
      showNotification('info', 'Creating your account...');

      const res = await fetch(`${apiUrl}/user/signup`, {
        method: 'POST',
        body: form,
      });

      const data = await res.json();
      console.log(data);

      if (!data.success) {
        showNotification('error', data.message || 'Registration failed');
        return;
      }
      //  if (!data.success) {
      //    Alert.alert('Error', data.message);
      //    return;
      //  }

      // Save user globally

      // Show success notification
      showNotification('success', 'Police account created successfully!');
      navigation.navigate('Login');
      // Navigate after a short delay
      setTimeout(() => {
        // Navigate to appropriate screen
        // navigation.navigate('Home');
      }, 2000);
    } catch (err) {
      showNotification(
        'error',
        err.message || 'Network error. Please try again.',
      );
    }
  };

  // Camera selection modal
  const ImagePickerModal = ({
    visible,
    onClose,
    onSelectCamera,
    onSelectGallery,
  }) => (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <Text style={styles.modalTitle}>
            {selectedImageType === 'selfie'
              ? 'Take Selfie'
              : selectedImageType === 'idProof'
              ? 'Upload ID Proof'
              : 'Upload Badge Photo'}
          </Text>

          <TouchableOpacity style={styles.modalButton} onPress={onSelectCamera}>
            <MaterialCommunityIcons
              name="camera"
              size={24}
              color={POLICE_BLUE}
            />
            <Text style={styles.modalButtonText}>Take Photo</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.modalButton}
            onPress={onSelectGallery}
          >
            <MaterialCommunityIcons
              name="image"
              size={24}
              color={POLICE_BLUE}
            />
            <Text style={styles.modalButtonText}>Choose from Gallery</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.modalButton, styles.modalCancelButton]}
            onPress={() => {
              onClose();
              setSelectedImageType(null);
            }}
          >
            <Text style={styles.modalCancelText}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );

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
              <View
                style={[styles.alertBadge, { backgroundColor: POLICE_BLUE }]}
              >
                <Icon name="shield" size={10} color={TEXT_DARK} />
              </View>
            </View>
            <Text style={styles.headerTitle}>Police Registration</Text>
            <Text style={styles.headerSubtitle}>
              Law Enforcement Verification
            </Text>
          </View>

          {/* Form */}
          <Animated.View
            style={[styles.formContainer, { opacity: formOpacity }]}
          >
            {/* Camera/Selfie Section */}
            <View style={styles.cameraSection}>
              <Text style={styles.sectionTitle}>
                <MaterialCommunityIcons
                  name="camera"
                  size={16}
                  color={POLICE_BLUE}
                />{' '}
                Identity Verification
              </Text>

              <View style={styles.imageRow}>
                {/* Selfie Image */}
                <TouchableOpacity
                  style={[
                    styles.imageUploadBox,
                    errors.selfie && styles.imageError,
                  ]}
                  onPress={() => openImagePicker('selfie')}
                >
                  {selfieImage ? (
                    <>
                      <Image
                        source={selfieImage}
                        style={styles.uploadedImage}
                      />
                      <TouchableOpacity
                        style={styles.imageRemoveButton}
                        onPress={() => setSelfieImage(null)}
                      >
                        <AntDesign
                          name="closecircle"
                          size={20}
                          color="#FF4444"
                        />
                      </TouchableOpacity>
                    </>
                  ) : (
                    <>
                      <MaterialCommunityIcons
                        name="camera-plus"
                        size={30}
                        color={POLICE_BLUE}
                      />
                      <Text style={styles.imageUploadText}>Selfie Photo</Text>
                    </>
                  )}
                </TouchableOpacity>

                {/* ID Proof Image */}
                <TouchableOpacity
                  style={[
                    styles.imageUploadBox,
                    errors.idProof && styles.imageError,
                  ]}
                  onPress={() => openImagePicker('idProof')}
                >
                  {idProofImage ? (
                    <>
                      <Image
                        source={idProofImage}
                        style={styles.uploadedImage}
                      />
                      <TouchableOpacity
                        style={styles.imageRemoveButton}
                        onPress={() => setIdProofImage(null)}
                      >
                        <AntDesign
                          name="closecircle"
                          size={20}
                          color="#FF4444"
                        />
                      </TouchableOpacity>
                    </>
                  ) : (
                    <>
                      <MaterialCommunityIcons
                        name="card-account-details"
                        size={30}
                        color={POLICE_BLUE}
                      />
                      <Text style={styles.imageUploadText}>ID Proof</Text>
                    </>
                  )}
                </TouchableOpacity>

                {/* Badge Image */}
                <TouchableOpacity
                  style={[
                    styles.imageUploadBox,
                    errors.badge && styles.imageError,
                  ]}
                  onPress={() => openImagePicker('badge')}
                >
                  {badgeImage ? (
                    <>
                      <Image source={badgeImage} style={styles.uploadedImage} />
                      <TouchableOpacity
                        style={styles.imageRemoveButton}
                        onPress={() => setBadgeImage(null)}
                      >
                        <AntDesign
                          name="closecircle"
                          size={20}
                          color="#FF4444"
                        />
                      </TouchableOpacity>
                    </>
                  ) : (
                    <>
                      <MaterialCommunityIcons
                        name="badge-account"
                        size={30}
                        color={POLICE_BLUE}
                      />
                      <Text style={styles.imageUploadText}>Badge Photo</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
              {(errors.selfie || errors.idProof || errors.badge) && (
                <Text style={styles.imageErrorText}>
                  All three photos are required
                </Text>
              )}
            </View>

            {/* Police Specific Fields */}
            <View style={styles.policeSection}>
              <Text style={styles.sectionTitle}>
                <Icon name="shield" size={16} color={POLICE_BLUE} /> Police
                Details
              </Text>

              {/* Badge Number */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>
                  <MaterialCommunityIcons
                    name="badge-account"
                    size={14}
                    color={POLICE_BLUE}
                  />{' '}
                  Badge Number
                </Text>
                <View
                  style={[
                    styles.inputWrapper,
                    errors.badgeNumber && styles.inputError,
                  ]}
                >
                  <MaterialCommunityIcons
                    name="badge-account"
                    size={18}
                    color={POLICE_BLUE}
                    style={styles.inputIcon}
                  />
                  <TextInput
                    style={styles.input}
                    placeholder="Enter badge number"
                    placeholderTextColor="rgba(255, 255, 255, 0.5)"
                    value={formData.badgeNumber}
                    onChangeText={text =>
                      setFormData({ ...formData, badgeNumber: text })
                    }
                  />
                </View>
                {errors.badgeNumber && (
                  <Text style={styles.errorText}>{errors.badgeNumber}</Text>
                )}
              </View>

              {/* Police Station Dropdown */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>
                  <MaterialCommunityIcons
                    name="police-station"
                    size={14}
                    color={POLICE_BLUE}
                  />{' '}
                  Police Station
                </Text>
                <TouchableOpacity
                  style={[
                    styles.dropdownButton,
                    errors.policeStation && styles.inputError,
                  ]}
                  onPress={toggleStationDropdown}
                >
                  <MaterialCommunityIcons
                    name="police-station"
                    size={18}
                    color={POLICE_BLUE}
                    style={styles.inputIcon}
                  />
                  <Text
                    style={[
                      styles.dropdownText,
                      !selectedStation && styles.placeholderText,
                    ]}
                  >
                    {selectedStation
                      ? selectedStation.label
                      : 'Select police station'}
                  </Text>
                  <Icon
                    name={showStationDropdown ? 'chevron-up' : 'chevron-down'}
                    size={16}
                    color="rgba(255, 255, 255, 0.5)"
                  />
                </TouchableOpacity>

                <Animated.View
                  style={[styles.dropdownList, stationDropdownStyle]}
                >
                  <ScrollView nestedScrollEnabled>
                    {POLICE_STATION_OPTIONS.map(station => (
                      <TouchableOpacity
                        key={station.id}
                        style={[
                          styles.dropdownItem,
                          selectedStation?.id === station.id &&
                            styles.dropdownItemSelected,
                        ]}
                        onPress={() => handleStationSelect(station)}
                      >
                        <Text
                          style={[
                            styles.dropdownItemText,
                            selectedStation?.id === station.id &&
                              styles.dropdownItemTextSelected,
                          ]}
                        >
                          {station.label}
                        </Text>
                        {selectedStation?.id === station.id && (
                          <Icon name="check" size={14} color={POLICE_BLUE} />
                        )}
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </Animated.View>
                {errors.policeStation && (
                  <Text style={styles.errorText}>{errors.policeStation}</Text>
                )}
              </View>

              {/* Designation Dropdown */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>
                  <MaterialCommunityIcons
                    name="account-tie"
                    size={14}
                    color={POLICE_BLUE}
                  />{' '}
                  Designation
                </Text>
                <TouchableOpacity
                  style={[
                    styles.dropdownButton,
                    errors.designation && styles.inputError,
                  ]}
                  onPress={toggleDesignationDropdown}
                >
                  <MaterialCommunityIcons
                    name="account-tie"
                    size={18}
                    color={POLICE_BLUE}
                    style={styles.inputIcon}
                  />
                  <Text
                    style={[
                      styles.dropdownText,
                      !selectedDesignation && styles.placeholderText,
                    ]}
                  >
                    {selectedDesignation
                      ? selectedDesignation.label
                      : 'Select designation'}
                  </Text>
                  <Icon
                    name={
                      showDesignationDropdown ? 'chevron-up' : 'chevron-down'
                    }
                    size={16}
                    color="rgba(255, 255, 255, 0.5)"
                  />
                </TouchableOpacity>

                <Animated.View
                  style={[styles.dropdownList, designationDropdownStyle]}
                >
                  <ScrollView nestedScrollEnabled>
                    {DESIGNATION_OPTIONS.map(designation => (
                      <TouchableOpacity
                        key={designation.id}
                        style={[
                          styles.dropdownItem,
                          selectedDesignation?.id === designation.id &&
                            styles.dropdownItemSelected,
                        ]}
                        onPress={() => handleDesignationSelect(designation)}
                      >
                        <Text
                          style={[
                            styles.dropdownItemText,
                            selectedDesignation?.id === designation.id &&
                              styles.dropdownItemTextSelected,
                          ]}
                        >
                          {designation.label}
                        </Text>
                        {selectedDesignation?.id === designation.id && (
                          <Icon name="check" size={14} color={POLICE_BLUE} />
                        )}
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </Animated.View>
                {errors.designation && (
                  <Text style={styles.errorText}>{errors.designation}</Text>
                )}
              </View>

              {/* Years of Service */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>
                  <MaterialCommunityIcons
                    name="clock-outline"
                    size={14}
                    color={POLICE_BLUE}
                  />{' '}
                  Years of Service
                </Text>
                <View
                  style={[
                    styles.inputWrapper,
                    errors.serviceYears && styles.inputError,
                  ]}
                >
                  <MaterialCommunityIcons
                    name="clock-outline"
                    size={18}
                    color={POLICE_BLUE}
                    style={styles.inputIcon}
                  />
                  <TextInput
                    style={styles.input}
                    placeholder="Enter years of service"
                    placeholderTextColor="rgba(255, 255, 255, 0.5)"
                    keyboardType="numeric"
                    value={formData.serviceYears}
                    onChangeText={text =>
                      setFormData({ ...formData, serviceYears: text })
                    }
                  />
                </View>
                {errors.serviceYears && (
                  <Text style={styles.errorText}>{errors.serviceYears}</Text>
                )}
              </View>

              {/* Employee ID */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>
                  <MaterialCommunityIcons
                    name="card-account-details"
                    size={14}
                    color={POLICE_BLUE}
                  />{' '}
                  Employee ID
                </Text>
                <View
                  style={[
                    styles.inputWrapper,
                    errors.employeeId && styles.inputError,
                  ]}
                >
                  <MaterialCommunityIcons
                    name="card-account-details"
                    size={18}
                    color={POLICE_BLUE}
                    style={styles.inputIcon}
                  />
                  <TextInput
                    style={styles.input}
                    placeholder="Enter employee ID"
                    placeholderTextColor="rgba(255, 255, 255, 0.5)"
                    value={formData.employeeId}
                    onChangeText={text =>
                      setFormData({ ...formData, employeeId: text })
                    }
                  />
                </View>
                {errors.employeeId && (
                  <Text style={styles.errorText}>{errors.employeeId}</Text>
                )}
              </View>
            </View>

            {/* Common Fields from User Signup */}
            <View style={styles.commonSection}>
              <Text style={styles.sectionTitle}>
                <MaterialCommunityIcons
                  name="account"
                  size={16}
                  color={POLICE_BLUE}
                />{' '}
                Personal Information
              </Text>

              {/* Username Field */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>
                  <Icon name="user" size={14} color={POLICE_BLUE} /> Full Name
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
                    color={POLICE_BLUE}
                    style={styles.inputIcon}
                  />
                  <TextInput
                    style={styles.input}
                    placeholder="Enter full name"
                    placeholderTextColor="rgba(255, 255, 255, 0.5)"
                    value={formData.username}
                    onChangeText={text =>
                      setFormData({ ...formData, username: text })
                    }
                    autoCapitalize="words"
                  />
                </View>
                {errors.username && (
                  <Text style={styles.errorText}>{errors.username}</Text>
                )}
              </View>

              {/* Password Field */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>
                  <Icon name="lock" size={14} color={POLICE_BLUE} /> Password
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
                    color={POLICE_BLUE}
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
                  <Icon name="lock" size={14} color={POLICE_BLUE} /> Confirm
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
                    color={POLICE_BLUE}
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
                  <Icon name="phone" size={14} color={POLICE_BLUE} /> Mobile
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
                    color={POLICE_BLUE}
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
                  <Icon name="envelope" size={14} color={POLICE_BLUE} /> Email
                </Text>
                <View
                  style={[
                    styles.inputWrapper,
                    errors.email && styles.inputError,
                  ]}
                >
                  <Icon
                    name="envelope"
                    size={18}
                    color={POLICE_BLUE}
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
                    color={POLICE_BLUE}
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
                    name="school"
                    size={18}
                    color={POLICE_BLUE}
                    style={styles.inputIcon}
                  />
                  <Text
                    style={[
                      styles.dropdownText,
                      !selectedYear && styles.placeholderText,
                    ]}
                  >
                    {selectedYear ? selectedYear.label : 'Select state'}
                  </Text>
                  <Icon
                    name={showYearDropdown ? 'chevron-up' : 'chevron-down'}
                    size={16}
                    color="rgba(255, 255, 255, 0.5)"
                  />
                </TouchableOpacity>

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
                          <Icon name="check" size={14} color={POLICE_BLUE} />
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
                    color={POLICE_BLUE}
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
                    name="domain"
                    size={18}
                    color={POLICE_BLUE}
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
                      ? 'Select department'
                      : 'Select year first'}
                  </Text>
                  <Icon
                    name={showDeptDropdown ? 'chevron-up' : 'chevron-down'}
                    size={16}
                    color="rgba(255, 255, 255, 0.5)"
                  />
                </TouchableOpacity>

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
                            <Icon name="check" size={14} color={POLICE_BLUE} />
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
                  <Icon name="home" size={14} color={POLICE_BLUE} /> Residential
                  Address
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
                    color={POLICE_BLUE}
                    style={styles.addressIcon}
                  />
                  <TextInput
                    style={[styles.input, styles.textArea]}
                    placeholder="Enter your complete address"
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
                  <Icon name="building" size={14} color={POLICE_BLUE} /> City
                </Text>
                <View
                  style={[
                    styles.inputWrapper,
                    errors.city && styles.inputError,
                  ]}
                >
                  <Icon
                    name="building"
                    size={18}
                    color={POLICE_BLUE}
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
                  <Icon name="map-pin" size={14} color={POLICE_BLUE} /> Pincode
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
                    color={POLICE_BLUE}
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
            </View>

            {/* Terms and Conditions */}
            <View style={styles.termsContainer}>
              <MaterialCommunityIcons
                name="shield-check"
                size={20}
                color={POLICE_BLUE}
              />
              <Text style={styles.termsText}>
                By registering, you confirm that all provided information is
                accurate and you are an authorized law enforcement personnel.
                You agree to our{' '}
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
              <Text style={styles.signupButtonText}>
                Register as Police Officer
              </Text>
              <Icon name="arrow-right" size={16} color={TEXT_DARK} />
            </TouchableOpacity>

            {/* Login Link */}
            <View style={styles.loginContainer}>
              <Text style={styles.loginText}>
                Already have a police account?{' '}
              </Text>
              <TouchableOpacity
                onPress={() => navigation.navigate('Login', { role: 'police' })}
              >
                <Text style={styles.loginLink}>Login</Text>
              </TouchableOpacity>
            </View>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Image Picker Modal */}
      <ImagePickerModal
        visible={showImageModal}
        onClose={() => {
          setShowImageModal(false);
          setSelectedImageType(null);
        }}
        onSelectCamera={openCamera}
        onSelectGallery={openGallery}
      />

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
  addressIcon: {
    marginRight: 10,
    marginTop: -35,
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
    backgroundColor: 'rgba(74, 144, 226, 0.03)',
    top: -width * 0.3,
    right: -width * 0.2,
  },
  patternCircle2: {
    position: 'absolute',
    width: width * 1.1,
    height: width * 1.1,
    borderRadius: (width * 1.1) / 2,
    backgroundColor: 'rgba(255, 143, 0, 0.03)',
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
    backgroundColor: POLICE_BLUE,
    zIndex: 10,
  },
  sirenBarBottom: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 6,
    flexDirection: 'row',
    backgroundColor: POLICE_BLUE,
    zIndex: 10,
  },
  sirenStripe: {
    flex: 1,
    height: '100%',
    backgroundColor: POLICE_BLUE,
  },
  sirenStripeMiddle: {
    backgroundColor: AMBER_PRIMARY,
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
    borderColor: POLICE_BLUE,
  },
  alertBadge: {
    position: 'absolute',
    bottom: -3,
    right: -5,
    backgroundColor: POLICE_BLUE,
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
  cameraSection: {
    marginBottom: 20,
    backgroundColor: 'rgba(74, 144, 226, 0.05)',
    padding: 15,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(74, 144, 226, 0.2)',
  },
  policeSection: {
    marginBottom: 20,
    backgroundColor: 'rgba(74, 144, 226, 0.03)',
    padding: 15,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(74, 144, 226, 0.15)',
  },
  commonSection: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: POLICE_BLUE,
    marginBottom: 15,
  },
  imageRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  imageUploadBox: {
    flex: 1,
    aspectRatio: 0.9,
    backgroundColor: INPUT_BACKGROUND,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: INPUT_BORDER,
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 8,
    position: 'relative',
  },
  imageError: {
    borderColor: '#FF4444',
    borderWidth: 1.5,
  },
  uploadedImage: {
    width: '100%',
    height: '100%',
    borderRadius: 8,
  },
  imageRemoveButton: {
    position: 'absolute',
    top: -8,
    right: -8,
    backgroundColor: BACKGROUND_DARK,
    borderRadius: 12,
  },
  imageUploadText: {
    fontSize: 10,
    color: TEXT_LIGHT,
    textAlign: 'center',
    marginTop: 5,
    opacity: 0.7,
  },
  imageErrorText: {
    color: '#FF4444',
    fontSize: 12,
    marginTop: 8,
    textAlign: 'center',
  },
  inputGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    color: TEXT_LIGHT,
    marginBottom: 6,
    fontWeight: '600',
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
    borderColor: POLICE_BLUE,
    overflow: 'hidden',
  },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(74, 144, 226, 0.2)',
  },
  dropdownItemSelected: {
    backgroundColor: 'rgba(74, 144, 226, 0.15)',
  },
  dropdownItemText: {
    color: TEXT_LIGHT,
    fontSize: 14,
  },
  dropdownItemTextSelected: {
    color: POLICE_BLUE,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: BACKGROUND_DARK,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: POLICE_BLUE,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: TEXT_LIGHT,
    textAlign: 'center',
    marginBottom: 20,
  },
  modalButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(74, 144, 226, 0.1)',
    padding: 15,
    borderRadius: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: INPUT_BORDER,
  },
  modalButtonText: {
    fontSize: 16,
    color: TEXT_LIGHT,
    fontWeight: '500',
  },
  modalCancelButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  modalCancelText: {
    color: TEXT_LIGHT,
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
    flex: 1,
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
    color: POLICE_BLUE,
    fontWeight: '600',
  },
  signupButton: {
    backgroundColor: POLICE_BLUE,
    borderRadius: 12,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 16,
    shadowColor: POLICE_BLUE,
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
    color: POLICE_BLUE,
    fontSize: 14,
    fontWeight: '700',
  },
});

export default PoliceSignup;
