import React, { useState, useEffect } from 'react';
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
  Switch,
  Modal,
  ActivityIndicator,
  Alert,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  interpolate,
  Extrapolate,
} from 'react-native-reanimated';
import Icon from 'react-native-vector-icons/FontAwesome';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import AntDesign from 'react-native-vector-icons/AntDesign';
import { launchCamera, launchImageLibrary } from 'react-native-image-picker';
import { AuthContext } from '../context/AuthContext';
import { useContext } from 'react';
import { apiUrl } from '../utils/tools';
import useNotification from '../hooks/useNotification';
import Notification from '../components/Notification';
import messaging from '@react-native-firebase/messaging';
import { Platform as RNPlatform } from 'react-native';
import DeviceInfo from 'react-native-device-info';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  requestNotificationPermission,
  getFCMToken,
  checkNotificationPermission,
  deleteFCMToken,
} from '../config/firebase';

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

// Police station options
const POLICE_STATIONS = [
  { id: 1, label: 'Central Police Station', value: 'central' },
  { id: 2, label: 'North Police Station', value: 'north' },
  { id: 3, label: 'South Police Station', value: 'south' },
  { id: 4, label: 'East Police Station', value: 'east' },
  { id: 5, label: 'West Police Station', value: 'west' },
  { id: 6, label: 'Cyber Crime Cell', value: 'cyber' },
  { id: 7, label: 'Traffic Police', value: 'traffic' },
  { id: 8, label: 'Women Police Station', value: 'women' },
];

// Designation options for police
const DESIGNATION_OPTIONS = [
  { id: 1, label: 'Constable', value: 'constable' },
  { id: 2, label: 'Head Constable', value: 'head_constable' },
  { id: 3, label: 'Assistant Sub-Inspector', value: 'asi' },
  { id: 4, label: 'Sub-Inspector', value: 'si' },
  { id: 5, label: 'Inspector', value: 'inspector' },
  { id: 6, label: 'Deputy Superintendent', value: 'dy_sp' },
  { id: 7, label: 'Superintendent', value: 'sp' },
  { id: 8, label: 'Commissioner', value: 'commissioner' },
];

// Notification Preferences Key
const NOTIFICATION_PREFERENCES_KEY = 'notificationPreferences';

// ==================== MODAL COMPONENTS ====================

const PasswordChangeModal = ({
  visible,
  onClose,
  onSubmit,
  loading,
  passwordData,
  setPasswordData,
  passwordErrors,
}) => {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, styles.passwordModal]}>
          <View style={styles.passwordModalHeader}>
            <MaterialCommunityIcons
              name="lock-reset"
              size={40}
              color={AMBER_PRIMARY}
            />
            <Text style={styles.passwordModalTitle}>Change Password</Text>
          </View>

          {/* New Password Field */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>
              <Icon name="lock" size={14} color={AMBER_PRIMARY} /> New Password
            </Text>
            <View
              style={[
                styles.inputWrapper,
                passwordErrors.newPassword && styles.inputError,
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
                placeholder="Enter new password"
                placeholderTextColor="rgba(255, 255, 255, 0.5)"
                secureTextEntry
                value={passwordData.newPassword}
                onChangeText={text =>
                  setPasswordData({ ...passwordData, newPassword: text })
                }
                editable={!loading}
              />
            </View>
            {passwordErrors.newPassword && (
              <Text style={styles.errorText}>{passwordErrors.newPassword}</Text>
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
                passwordErrors.confirmPassword && styles.inputError,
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
                placeholder="Confirm new password"
                placeholderTextColor="rgba(255, 255, 255, 0.5)"
                secureTextEntry
                value={passwordData.confirmPassword}
                onChangeText={text =>
                  setPasswordData({ ...passwordData, confirmPassword: text })
                }
                editable={!loading}
              />
            </View>
            {passwordErrors.confirmPassword && (
              <Text style={styles.errorText}>
                {passwordErrors.confirmPassword}
              </Text>
            )}
          </View>

          {/* Action Buttons */}
          <View style={styles.passwordModalButtons}>
            <TouchableOpacity
              style={[styles.passwordModalButton, styles.passwordModalCancel]}
              onPress={onClose}
              disabled={loading}
            >
              <Text style={styles.passwordModalCancelText}>Cancel</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.passwordModalButton, styles.passwordModalConfirm]}
              onPress={onSubmit}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator size="small" color={TEXT_DARK} />
              ) : (
                <Text style={styles.passwordModalConfirmText}>Change</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const ImagePickerModal = ({ visible, onClose, onCamera, onGallery, title }) => (
  <Modal
    visible={visible}
    transparent
    animationType="slide"
    onRequestClose={onClose}
  >
    <View style={styles.modalOverlay}>
      <View style={styles.modalContent}>
        <Text style={styles.modalTitle}>{title}</Text>

        <TouchableOpacity style={styles.modalButton} onPress={onCamera}>
          <MaterialCommunityIcons
            name="camera"
            size={24}
            color={AMBER_PRIMARY}
          />
          <Text style={styles.modalButtonText}>Take Photo</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.modalButton} onPress={onGallery}>
          <MaterialCommunityIcons
            name="image"
            size={24}
            color={AMBER_PRIMARY}
          />
          <Text style={styles.modalButtonText}>Choose from Gallery</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.modalButton, styles.modalCancelButton]}
          onPress={onClose}
        >
          <Text style={styles.modalCancelText}>Cancel</Text>
        </TouchableOpacity>
      </View>
    </View>
  </Modal>
);

const LogoutModal = ({ visible, onClose, onConfirm }) => (
  <Modal
    visible={visible}
    transparent
    animationType="fade"
    onRequestClose={onClose}
  >
    <View style={styles.modalOverlay}>
      <View style={[styles.modalContent, styles.logoutModal]}>
        <MaterialCommunityIcons
          name="alert-circle"
          size={60}
          color={AMBER_PRIMARY}
          style={styles.logoutIcon}
        />
        <Text style={styles.logoutTitle}>Logout</Text>
        <Text style={styles.logoutMessage}>
          Are you sure you want to logout?
        </Text>

        <View style={styles.logoutButtons}>
          <TouchableOpacity
            style={[styles.logoutButton, styles.logoutCancelButton]}
            onPress={onClose}
          >
            <Text style={styles.logoutCancelText}>Cancel</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.logoutButton, styles.logoutConfirmButton]}
            onPress={onConfirm}
          >
            <Text style={styles.logoutConfirmText}>Logout</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  </Modal>
);

// ==================== MAIN COMPONENT ====================

const Profile = ({ navigation }) => {
  // State for edit mode
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);

  const { user, logout, login } = useContext(AuthContext);
  const { notification, showNotification, hideNotification } =
    useNotification();

  // Password change state
  const [passwordData, setPasswordData] = useState({
    newPassword: '',
    confirmPassword: '',
  });
  const [passwordErrors, setPasswordErrors] = useState({});

  // Form state
  const [profileData, setProfileData] = useState({
    name: '',
    email: '',
    phoneno: '',
    address: '',
    city: '',
    pincode: '',
    employeeId: '',
    badgeNumber: '',
    designation: '',
    policeStation: '',
    serviceYears: '',
    role: user?.role || 'user',
  });

  const [originalData, setOriginalData] = useState({});

  // Image states
  const [profileImage, setProfileImage] = useState(null);
  const [badgeImage, setBadgeImage] = useState(null);
  const [idProofImage, setIdProofImage] = useState(null);
  const [selfieImage, setSelfieImage] = useState(null);

  // UI state
  const [showPoliceStationDropdown, setShowPoliceStationDropdown] =
    useState(false);
  const [showDesignationDropdown, setShowDesignationDropdown] = useState(false);
  const [selectedPoliceStation, setSelectedPoliceStation] = useState(null);
  const [selectedDesignation, setSelectedDesignation] = useState(null);
  const [errors, setErrors] = useState({});

  // Notification state
  const [notifications, setNotifications] = useState(false); // App preference
  const [systemPermission, setSystemPermission] = useState(false); // System permission
  const [fcmToken, setFcmToken] = useState(null);
  const [notificationLoading, setNotificationLoading] = useState(false);

  const [darkMode, setDarkMode] = useState(false);
  const [showImagePickerModal, setShowImagePickerModal] = useState(false);
  const [imagePickerFor, setImagePickerFor] = useState('profile');

  // Animation values
  const policeStationDropdownHeight = useSharedValue(0);
  const designationDropdownHeight = useSharedValue(0);

  // Animated styles
  const policeStationDropdownStyle = useAnimatedStyle(() => ({
    maxHeight: policeStationDropdownHeight.value,
    opacity: interpolate(
      policeStationDropdownHeight.value,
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

  // Helper function to get auth token
  const getToken = async () => {
    try {
      const raw = await AsyncStorage.getItem('user');
      console.log(raw, 'raw', JSON.parse(raw));
      return raw ? JSON.parse(raw).token : null;
    } catch {
      return null;
    }
  };

  // Function to save FCM token to backend
  const saveFCMTokenToBackend = async token => {
    try {
      if (!user?._id) {
        console.log('No user ID available');
        return false;
      }

      const authToken = await getToken();

      // Get device information
      const deviceId = await DeviceInfo.getUniqueId();
      const deviceType = RNPlatform.OS === 'ios' ? 'ios' : 'android';
      const deviceInfo = {
        model: await DeviceInfo.getModel(),
        manufacturer: await DeviceInfo.getManufacturer(),
        systemVersion: await DeviceInfo.getSystemVersion(),
        appVersion: await DeviceInfo.getVersion(),
        brand: await DeviceInfo.getBrand(),
      };

      // Prepare payload
      const payload = {
        userId: user._id,
        token: token,
        deviceType: deviceType,
        deviceId: deviceId,
        deviceInfo: deviceInfo,
      };

      console.log('Saving FCM token to backend');

      // Call the API
      const response = await fetch(`${apiUrl}/notification/fcm-token`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${authToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (data.success) {
        console.log('FCM token saved successfully');

        // Save preferences to AsyncStorage
        await AsyncStorage.setItem(
          NOTIFICATION_PREFERENCES_KEY,
          JSON.stringify({
            enabled: true,
            token: token,
            userId: user._id,
          }),
        );

        // Save token to AsyncStorage
        await AsyncStorage.setItem('fcmToken', token);
        await AsyncStorage.setItem('notification_registered', 'true');

        return true;
      } else {
        console.log('Failed to save FCM token:', data.message);
        return false;
      }
    } catch (error) {
      console.error('Error saving FCM token to backend:', error);
      return false;
    }
  };

  // Function to remove FCM token from backend
  const removeFCMTokenFromBackend = async () => {
    try {
      if (!user?._id || !fcmToken) {
        return false;
      }
      const authToken = await getToken();
      const deviceId = await DeviceInfo.getUniqueId();

      const response = await fetch(`${apiUrl}/notification/fcm-token`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${authToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userId: user._id,
          token: fcmToken,
          deviceId: deviceId,
        }),
      });

      const data = await response.json();

      if (data.success) {
        console.log('FCM token removed successfully from backend');

        // Clear ALL notification-related data from AsyncStorage
        await AsyncStorage.removeItem('notification_registered');
        await AsyncStorage.removeItem('fcmToken');
        await AsyncStorage.removeItem(NOTIFICATION_PREFERENCES_KEY);
        await AsyncStorage.removeItem('notification_permission_asked');
        await AsyncStorage.removeItem('deviceId');

        // Clear the token from state
        setFcmToken(null);

        // Update notification state to false
        setNotifications(false);

        // Also try to delete the token from Firebase
        try {
          await deleteFCMToken();
        } catch (deleteError) {
          console.log('Error deleting Firebase token:', deleteError);
        }

        return true;
      } else {
        console.log('Failed to remove FCM token:', data.message);
        return false;
      }
    } catch (error) {
      console.error('Error removing FCM token from backend:', error);
      return false;
    }
  };

  // Check notification status on mount and when user changes
  useEffect(() => {
    checkNotificationStatus();
  }, [user]);

  // Check notification permission and load saved preferences
  const checkNotificationStatus = async () => {
    try {
      // Check system permission (read-only)
      const hasSystemPermission = await checkNotificationPermission();
      setSystemPermission(hasSystemPermission);

      // Check app-level notification preference from AsyncStorage
      const storedToken = await AsyncStorage.getItem('fcmToken');
      const registered = await AsyncStorage.getItem('notification_registered');
      const savedPrefs = await AsyncStorage.getItem(
        NOTIFICATION_PREFERENCES_KEY,
      );

      console.log('Notification Status Check:', {
        systemPermission: hasSystemPermission,
        storedToken: storedToken ? 'exists' : 'none',
        registered,
        savedPrefs: savedPrefs ? 'exists' : 'none',
      });

      // Set token if it exists
      if (storedToken) {
        setFcmToken(storedToken);
      } else {
        setFcmToken(null);
      }

      // Set app preference based on saved data
      if (savedPrefs && registered === 'true' && storedToken) {
        const prefs = JSON.parse(savedPrefs);
        if (prefs.userId === user?._id) {
          setNotifications(true);
        } else {
          setNotifications(false);
        }
      } else {
        setNotifications(false);
      }
    } catch (error) {
      console.error('Error checking notification status:', error);
      setNotifications(false);
      setFcmToken(null);
    }
  };

  // Initialize user data
  useEffect(() => {
    if (user) {
      const userData = {
        name: user.name || '',
        email: user.email || '',
        phoneno: user.phoneno || '',
        address: user.address || '',
        city: user.city || '',
        pincode: user.pincode || '',
        employeeId: user.employeeId || '',
        badgeNumber: user.badgeNumber || '',
        designation: user.designation || '',
        policeStation: user.policeStation || '',
        serviceYears: user.serviceYears?.toString() || '',
        role: user.role || 'user',
      };

      setProfileData(userData);
      setOriginalData(userData);

      // Set images if available
      if (user.selfieImage) {
        setProfileImage({ uri: user.selfieImage });
        setSelfieImage({ uri: user.selfieImage });
      }
      if (user.badgeImage) {
        setBadgeImage({ uri: user.badgeImage });
      }
      if (user.idProofImage) {
        setIdProofImage({ uri: user.idProofImage });
      }

      // Set selected dropdown values
      if (user.policeStation) {
        setSelectedPoliceStation(
          POLICE_STATIONS.find(ps => ps.value === user.policeStation) || null,
        );
      }
      if (user.designation) {
        setSelectedDesignation(
          DESIGNATION_OPTIONS.find(d => d.value === user.designation) || null,
        );
      }
    }
  }, [user]);

  // Handle notification toggle
  const handleNotificationToggle = async value => {
    setNotificationLoading(true);

    try {
      if (value) {
        // User wants to enable notifications

        // Check if we already have system permission
        if (!systemPermission) {
          // Request system permission
          const granted = await requestNotificationPermission();

          if (!granted) {
            showNotification(
              'error',
              'System notification permission denied. Please enable in device settings.',
            );
            setNotificationLoading(false);
            return;
          }
          setSystemPermission(true);
        }

        // Get FCM token
        let token = fcmToken;
        if (!token) {
          token = await getFCMToken();
        }

        if (!token) {
          showNotification('error', 'Failed to get notification token');
          setNotificationLoading(false);
          return;
        }

        // Save token to backend
        const saved = await saveFCMTokenToBackend(token);

        if (saved) {
          setFcmToken(token);
          setNotifications(true);
          showNotification('success', 'Notifications enabled successfully');
        } else {
          showNotification('error', 'Failed to enable notifications');
          setNotifications(false);
        }
      } else {
        // User wants to disable notifications
        Alert.alert(
          'Disable Notifications',
          'Are you sure you want to disable notifications? You will no longer receive AMBER alerts.',
          [
            {
              text: 'Cancel',
              style: 'cancel',
              onPress: () => {
                setNotificationLoading(false);
              },
            },
            {
              text: 'Disable',
              style: 'destructive',
              onPress: async () => {
                // Remove token from backend
                const removed = await removeFCMTokenFromBackend();

                if (removed) {
                  setNotifications(false); // Update app preference
                  setFcmToken(null); // Clear token from state
                  showNotification('info', 'Notifications disabled');

                  // Note: System permission remains true at OS level
                  // This is correct - we can't change OS permission
                } else {
                  showNotification('error', 'Failed to disable notifications');
                }
                setNotificationLoading(false);
              },
            },
          ],
        );
        return;
      }
    } catch (error) {
      console.error('Error toggling notifications:', error);
      showNotification('error', 'Failed to update notification settings');
      setNotifications(value ? false : true);
    } finally {
      setNotificationLoading(false);
    }
  };

  // Toggle dropdowns with animation
  const togglePoliceStationDropdown = () => {
    if (!isEditing) return;
    setShowPoliceStationDropdown(!showPoliceStationDropdown);
    policeStationDropdownHeight.value = withSpring(
      showPoliceStationDropdown ? 0 : 200,
      {
        damping: 15,
        stiffness: 150,
      },
    );
  };

  const toggleDesignationDropdown = () => {
    if (!isEditing) return;
    setShowDesignationDropdown(!showDesignationDropdown);
    designationDropdownHeight.value = withSpring(
      showDesignationDropdown ? 0 : 200,
      {
        damping: 15,
        stiffness: 150,
      },
    );
  };

  // Handle dropdown selections
  const handlePoliceStationSelect = station => {
    setSelectedPoliceStation(station);
    setProfileData({ ...profileData, policeStation: station.value });
    setShowPoliceStationDropdown(false);
    policeStationDropdownHeight.value = withSpring(0);
  };

  const handleDesignationSelect = designation => {
    setSelectedDesignation(designation);
    setProfileData({ ...profileData, designation: designation.value });
    setShowDesignationDropdown(false);
    designationDropdownHeight.value = withSpring(0);
  };

  // Image picker functions
  const openImagePicker = type => {
    setImagePickerFor(type);
    setShowImagePickerModal(true);
  };

  const openCamera = () => {
    const options = {
      mediaType: 'photo',
      includeBase64: false,
      maxHeight: 1000,
      maxWidth: 1000,
      quality: 0.8,
    };

    launchCamera(options, response => {
      if (response.didCancel) {
        console.log('User cancelled camera');
      } else if (response.error) {
        showNotification('error', 'Failed to capture image');
      } else if (response.assets && response.assets[0]) {
        handleImageSelection(response.assets[0]);
      }
      setShowImagePickerModal(false);
    });
  };

  const openGallery = () => {
    const options = {
      mediaType: 'photo',
      includeBase64: false,
      maxHeight: 1000,
      maxWidth: 1000,
      quality: 0.8,
    };

    launchImageLibrary(options, response => {
      if (response.didCancel) {
        console.log('User cancelled gallery');
      } else if (response.error) {
        showNotification('error', 'Failed to select image');
      } else if (response.assets && response.assets[0]) {
        handleImageSelection(response.assets[0]);
      }
      setShowImagePickerModal(false);
    });
  };

  const handleImageSelection = asset => {
    const imageObject = {
      uri: asset.uri,
      type: asset.type,
      name: asset.fileName || 'image.jpg',
    };

    switch (imagePickerFor) {
      case 'profile':
      case 'selfie':
        setProfileImage(imageObject);
        setSelfieImage(imageObject);
        break;
      case 'badge':
        setBadgeImage(imageObject);
        break;
      case 'idproof':
        setIdProofImage(imageObject);
        break;
    }
  };

  // Validate form
  const validateForm = () => {
    const newErrors = {};

    if (!profileData.name?.trim()) {
      newErrors.name = 'Name is required';
    }

    if (!profileData.phoneno) {
      newErrors.phoneno = 'Phone number is required';
    } else if (
      profileData.role === 'user' &&
      !/^\d{10}$/.test(profileData.phoneno)
    ) {
      newErrors.phoneno = 'Enter valid 10-digit mobile number';
    }

    if (!profileData.email) {
      newErrors.email = 'Email is required';
    } else if (!/^\S+@\S+\.\S+$/.test(profileData.email)) {
      newErrors.email = 'Enter valid email address';
    }

    if (!profileData.address?.trim()) {
      newErrors.address = 'Address is required';
    }

    if (!profileData.city?.trim()) {
      newErrors.city = 'City is required';
    }

    if (!profileData.pincode) {
      newErrors.pincode = 'Pincode is required';
    } else if (!/^\d{6}$/.test(profileData.pincode)) {
      newErrors.pincode = 'Enter valid 6-digit pincode';
    }

    // Police-specific validations
    if (profileData.role === 'police') {
      if (!profileData.employeeId?.trim()) {
        newErrors.employeeId = 'Employee ID is required';
      }
      if (!profileData.badgeNumber?.trim()) {
        newErrors.badgeNumber = 'Badge number is required';
      }
      if (!profileData.designation) {
        newErrors.designation = 'Designation is required';
      }
      if (!profileData.policeStation) {
        newErrors.policeStation = 'Police station is required';
      }
      if (!profileData.serviceYears) {
        newErrors.serviceYears = 'Years of service is required';
      } else if (
        isNaN(profileData.serviceYears) ||
        profileData.serviceYears < 0
      ) {
        newErrors.serviceYears = 'Enter valid years of service';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Validate password form
  const validatePasswordForm = () => {
    const newErrors = {};

    if (!passwordData.newPassword) {
      newErrors.newPassword = 'New password is required';
    } else if (passwordData.newPassword.length < 6) {
      newErrors.newPassword = 'Password must be at least 6 characters';
    }

    if (!passwordData.confirmPassword) {
      newErrors.confirmPassword = 'Please confirm your password';
    } else if (passwordData.newPassword !== passwordData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    setPasswordErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Reset password form
  const resetPasswordForm = () => {
    setPasswordData({ newPassword: '', confirmPassword: '' });
    setPasswordErrors({});
  };

  // Handle profile update
  const handleUpdateProfile = async () => {
    if (!validateForm()) {
      showNotification('error', 'Please fix the errors in the form');
      return;
    }

    setLoading(true);
    showNotification('info', 'Updating profile...');

    const form = new FormData();

    // Append all text fields
    Object.keys(profileData).forEach(key => {
      if (profileData[key]) {
        form.append(key, profileData[key].toString());
      }
    });

    // Append images if changed
    if (
      selfieImage &&
      selfieImage.uri &&
      selfieImage.uri !== user?.selfieImage
    ) {
      form.append('selfie', {
        uri: selfieImage.uri,
        name: 'selfie.jpg',
        type: 'image/jpeg',
      });
    }

    if (
      idProofImage &&
      idProofImage.uri &&
      idProofImage.uri !== user?.idProofImage
    ) {
      form.append('idProof', {
        uri: idProofImage.uri,
        name: 'idproof.jpg',
        type: 'image/jpeg',
      });
    }

    if (badgeImage && badgeImage.uri && badgeImage.uri !== user?.badgeImage) {
      form.append('badge', {
        uri: badgeImage.uri,
        name: 'badge.jpg',
        type: 'image/jpeg',
      });
    }
    const token = await getToken();
    console.log(token, 'token');
    try {
      const res = await fetch(`${apiUrl}/user/${user._id}`, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data',
        },
        method: 'PUT',
        body: form,
      });

      const data = await res.json();

      if (!data.success) {
        showNotification('error', data.message || 'Failed to update profile');
        setLoading(false);
        return;
      }

      // Update user in context
      await login(data.data);

      showNotification('success', 'Profile updated successfully');
      setOriginalData(profileData);
      setIsEditing(false);
    } catch (err) {
      showNotification(
        'error',
        err.message || 'Network error. Please try again.',
      );
    } finally {
      setLoading(false);
    }
  };

  // Handle password change
  const handleChangePassword = async () => {
    if (!validatePasswordForm()) {
      showNotification('error', 'Please check your password entries');
      return;
    }

    setPasswordLoading(true);
    showNotification('info', 'Changing password...');
    const payload = {
      password: passwordData.newPassword,
    };
    try {
      const res = await fetch(`${apiUrl}/user/${user._id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!data.success) {
        showNotification('error', data.message || 'Failed to change password');
        setPasswordLoading(false);
        return;
      }

      showNotification('success', 'Password changed successfully');

      // Reset and close modal
      resetPasswordForm();
      setShowPasswordModal(false);
    } catch (err) {
      showNotification(
        'error',
        err.message || 'Network error. Please try again.',
      );
    } finally {
      setPasswordLoading(false);
    }
  };

  // Handle edit/save
  const handleEditPress = () => {
    if (isEditing) {
      handleUpdateProfile();
    } else {
      setIsEditing(true);
    }
  };

  const handleCancelPress = () => {
    // Revert to original data
    setProfileData(originalData);
    setSelectedPoliceStation(
      POLICE_STATIONS.find(ps => ps.value === originalData.policeStation) ||
        null,
    );
    setSelectedDesignation(
      DESIGNATION_OPTIONS.find(d => d.value === originalData.designation) ||
        null,
    );

    // Revert images
    if (user?.selfieImage) {
      setProfileImage({ uri: user.selfieImage });
      setSelfieImage({ uri: user.selfieImage });
    }
    if (user?.badgeImage) {
      setBadgeImage({ uri: user.badgeImage });
    }
    if (user?.idProofImage) {
      setIdProofImage({ uri: user.idProofImage });
    }

    setErrors({});
    setIsEditing(false);
  };

  const handleLogout = async () => {
    setShowLogoutModal(false);
    setLoading(true);
    showNotification('info', 'Logging out...');

    try {
      // Remove token from backend if notifications were enabled
      if (notifications && fcmToken) {
        await removeFCMTokenFromBackend();
      }

      // Clear all notification state
      setNotifications(false);
      setFcmToken(null);
      setSystemPermission(false);

      await logout();
      navigation.reset({
        index: 0,
        routes: [{ name: 'Welcome' }],
      });
    } catch (error) {
      showNotification('error', 'Failed to logout');
    } finally {
      setLoading(false);
    }
  };

  // Handle password modal close
  const handlePasswordModalClose = () => {
    setShowPasswordModal(false);
    resetPasswordForm();
  };

  // Stats Card Component
  const StatsCard = ({ icon, label, value }) => (
    <View style={styles.statsCard}>
      <MaterialCommunityIcons name={icon} size={24} color={AMBER_PRIMARY} />
      <Text style={styles.statsValue}>{value}</Text>
      <Text style={styles.statsLabel}>{label}</Text>
    </View>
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
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => navigation.goBack()}
            >
              <AntDesign name="arrowleft" size={24} color={TEXT_LIGHT} />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>My Profile</Text>
            <View style={styles.headerActions}>
              {isEditing ? (
                <>
                  <TouchableOpacity
                    style={styles.headerButton}
                    onPress={handleCancelPress}
                  >
                    <MaterialCommunityIcons
                      name="close"
                      size={24}
                      color="#FF4444"
                    />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.headerButton}
                    onPress={handleEditPress}
                    disabled={loading}
                  >
                    {loading ? (
                      <ActivityIndicator size="small" color={AMBER_PRIMARY} />
                    ) : (
                      <MaterialCommunityIcons
                        name="check"
                        size={24}
                        color="#4CAF50"
                      />
                    )}
                  </TouchableOpacity>
                </>
              ) : (
                <TouchableOpacity
                  style={styles.headerButton}
                  onPress={handleEditPress}
                >
                  <MaterialCommunityIcons
                    name="pencil"
                    size={24}
                    color={AMBER_PRIMARY}
                  />
                </TouchableOpacity>
              )}
            </View>
          </View>

          {/* Profile Image Section */}
          <View style={styles.profileImageSection}>
            <TouchableOpacity
              style={styles.profileImageContainer}
              onPress={() => isEditing && openImagePicker('profile')}
              disabled={!isEditing}
            >
              {profileImage ? (
                <Image source={profileImage} style={styles.profileImage} />
              ) : (
                <View style={styles.profileImagePlaceholder}>
                  <Icon name="user" size={50} color={AMBER_PRIMARY} />
                </View>
              )}
              {isEditing && (
                <View style={styles.editImageBadge}>
                  <MaterialCommunityIcons
                    name="camera"
                    size={16}
                    color={TEXT_DARK}
                  />
                </View>
              )}
            </TouchableOpacity>
            <Text style={styles.memberSinceText}>
              {profileData.role === 'police' ? 'Police Officer' : 'Member'}
            </Text>
          </View>

          {/* Stats Cards */}
          <View style={styles.statsContainer}>
            {/* {user.role === 'police' && (
              <StatsCard icon="eye" label="Reports" value="0" />
            )} */}
            {user.role !== 'police' && (
              <StatsCard
                icon="bell"
                label="Notifications"
                value={notifications ? 'On' : 'Off'}
              />
            )}
          </View>

          {/* Profile Form */}
          <Animated.View style={styles.formContainer}>
            {/* Common Fields for both user and police */}

            {/* Name Field */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>
                <Icon name="user" size={14} color={AMBER_PRIMARY} /> Full Name
              </Text>
              <View
                style={[
                  styles.inputWrapper,
                  errors.name && styles.inputError,
                  !isEditing && styles.inputDisabled,
                ]}
              >
                <Icon
                  name="user-circle"
                  size={18}
                  color={AMBER_PRIMARY}
                  style={styles.inputIcon}
                />
                <TextInput
                  style={[styles.input, !isEditing && styles.inputTextDisabled]}
                  placeholder="Enter full name"
                  placeholderTextColor="rgba(255, 255, 255, 0.5)"
                  value={profileData.name}
                  onChangeText={text =>
                    setProfileData({ ...profileData, name: text })
                  }
                  autoCapitalize="words"
                  editable={isEditing}
                />
              </View>
              {errors.name && (
                <Text style={styles.errorText}>{errors.name}</Text>
              )}
            </View>

            {/* Phone Number Field */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>
                <Icon name="phone" size={14} color={AMBER_PRIMARY} /> Phone
                Number
              </Text>
              <View
                style={[
                  styles.inputWrapper,
                  errors.phoneno && styles.inputError,
                  !isEditing && styles.inputDisabled,
                ]}
              >
                <Icon
                  name="phone"
                  size={18}
                  color={AMBER_PRIMARY}
                  style={styles.inputIcon}
                />
                <TextInput
                  style={[styles.input, !isEditing && styles.inputTextDisabled]}
                  placeholder="Enter phone number"
                  placeholderTextColor="rgba(255, 255, 255, 0.5)"
                  keyboardType="phone-pad"
                  maxLength={10}
                  value={profileData.phoneno}
                  onChangeText={text =>
                    setProfileData({ ...profileData, phoneno: text })
                  }
                  editable={isEditing}
                />
              </View>
              {errors.phoneno && (
                <Text style={styles.errorText}>{errors.phoneno}</Text>
              )}
            </View>

            {/* Email Field */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>
                <Icon name="envelope" size={14} color={AMBER_PRIMARY} /> Email
              </Text>
              <View
                style={[
                  styles.inputWrapper,
                  errors.email && styles.inputError,
                  !isEditing && styles.inputDisabled,
                ]}
              >
                <Icon
                  name="envelope"
                  size={18}
                  color={AMBER_PRIMARY}
                  style={styles.inputIcon}
                />
                <TextInput
                  style={[styles.input, !isEditing && styles.inputTextDisabled]}
                  placeholder="Enter email address"
                  placeholderTextColor="rgba(255, 255, 255, 0.5)"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  value={profileData.email}
                  onChangeText={text =>
                    setProfileData({ ...profileData, email: text })
                  }
                  editable={isEditing}
                />
              </View>
              {errors.email && (
                <Text style={styles.errorText}>{errors.email}</Text>
              )}
            </View>

            {/* Police-specific fields */}
            {profileData.role === 'police' && (
              <>
                {/* Employee ID Field */}
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>
                    <MaterialCommunityIcons
                      name="badge-account"
                      size={14}
                      color={AMBER_PRIMARY}
                    />{' '}
                    Employee ID
                  </Text>
                  <View
                    style={[
                      styles.inputWrapper,
                      errors.employeeId && styles.inputError,
                      !isEditing && styles.inputDisabled,
                    ]}
                  >
                    <MaterialCommunityIcons
                      name="badge-account"
                      size={18}
                      color={AMBER_PRIMARY}
                      style={styles.inputIcon}
                    />
                    <TextInput
                      style={[
                        styles.input,
                        !isEditing && styles.inputTextDisabled,
                      ]}
                      placeholder="Enter employee ID"
                      placeholderTextColor="rgba(255, 255, 255, 0.5)"
                      value={profileData.employeeId}
                      onChangeText={text =>
                        setProfileData({ ...profileData, employeeId: text })
                      }
                      editable={isEditing}
                    />
                  </View>
                  {errors.employeeId && (
                    <Text style={styles.errorText}>{errors.employeeId}</Text>
                  )}
                </View>

                {/* Badge Number Field */}
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>
                    <MaterialCommunityIcons
                      name="shield-star"
                      size={14}
                      color={AMBER_PRIMARY}
                    />{' '}
                    Badge Number
                  </Text>
                  <View
                    style={[
                      styles.inputWrapper,
                      errors.badgeNumber && styles.inputError,
                      !isEditing && styles.inputDisabled,
                    ]}
                  >
                    <MaterialCommunityIcons
                      name="shield-star"
                      size={18}
                      color={AMBER_PRIMARY}
                      style={styles.inputIcon}
                    />
                    <TextInput
                      style={[
                        styles.input,
                        !isEditing && styles.inputTextDisabled,
                      ]}
                      placeholder="Enter badge number"
                      placeholderTextColor="rgba(255, 255, 255, 0.5)"
                      value={profileData.badgeNumber}
                      onChangeText={text =>
                        setProfileData({ ...profileData, badgeNumber: text })
                      }
                      editable={isEditing}
                    />
                  </View>
                  {errors.badgeNumber && (
                    <Text style={styles.errorText}>{errors.badgeNumber}</Text>
                  )}
                </View>

                {/* Designation Dropdown */}
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>
                    <MaterialCommunityIcons
                      name="police-badge"
                      size={14}
                      color={AMBER_PRIMARY}
                    />{' '}
                    Designation
                  </Text>
                  <TouchableOpacity
                    style={[
                      styles.dropdownButton,
                      errors.designation && styles.inputError,
                      !isEditing && styles.inputDisabled,
                    ]}
                    onPress={toggleDesignationDropdown}
                    disabled={!isEditing}
                  >
                    <MaterialCommunityIcons
                      name="police-badge"
                      size={18}
                      color={AMBER_PRIMARY}
                      style={styles.inputIcon}
                    />
                    <Text
                      style={[
                        styles.dropdownText,
                        !selectedDesignation && styles.placeholderText,
                        !isEditing && styles.inputTextDisabled,
                      ]}
                    >
                      {selectedDesignation
                        ? selectedDesignation.label
                        : 'Select designation'}
                    </Text>
                    {isEditing && (
                      <Icon
                        name={
                          showDesignationDropdown
                            ? 'chevron-up'
                            : 'chevron-down'
                        }
                        size={16}
                        color="rgba(255, 255, 255, 0.5)"
                      />
                    )}
                  </TouchableOpacity>

                  {/* Designation Dropdown */}
                  {isEditing && (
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
                              <Icon
                                name="check"
                                size={14}
                                color={AMBER_PRIMARY}
                              />
                            )}
                          </TouchableOpacity>
                        ))}
                      </ScrollView>
                    </Animated.View>
                  )}
                  {errors.designation && (
                    <Text style={styles.errorText}>{errors.designation}</Text>
                  )}
                </View>

                {/* Police Station Dropdown */}
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>
                    <MaterialCommunityIcons
                      name="police-station"
                      size={14}
                      color={AMBER_PRIMARY}
                    />{' '}
                    Police Station
                  </Text>
                  <TouchableOpacity
                    style={[
                      styles.dropdownButton,
                      errors.policeStation && styles.inputError,
                      !isEditing && styles.inputDisabled,
                    ]}
                    onPress={togglePoliceStationDropdown}
                    disabled={!isEditing}
                  >
                    <MaterialCommunityIcons
                      name="police-station"
                      size={18}
                      color={AMBER_PRIMARY}
                      style={styles.inputIcon}
                    />
                    <Text
                      style={[
                        styles.dropdownText,
                        !selectedPoliceStation && styles.placeholderText,
                        !isEditing && styles.inputTextDisabled,
                      ]}
                    >
                      {selectedPoliceStation
                        ? selectedPoliceStation.label
                        : 'Select police station'}
                    </Text>
                    {isEditing && (
                      <Icon
                        name={
                          showPoliceStationDropdown
                            ? 'chevron-up'
                            : 'chevron-down'
                        }
                        size={16}
                        color="rgba(255, 255, 255, 0.5)"
                      />
                    )}
                  </TouchableOpacity>

                  {/* Police Station Dropdown */}
                  {isEditing && (
                    <Animated.View
                      style={[styles.dropdownList, policeStationDropdownStyle]}
                    >
                      <ScrollView nestedScrollEnabled>
                        {POLICE_STATIONS.map(station => (
                          <TouchableOpacity
                            key={station.id}
                            style={[
                              styles.dropdownItem,
                              selectedPoliceStation?.id === station.id &&
                                styles.dropdownItemSelected,
                            ]}
                            onPress={() => handlePoliceStationSelect(station)}
                          >
                            <Text
                              style={[
                                styles.dropdownItemText,
                                selectedPoliceStation?.id === station.id &&
                                  styles.dropdownItemTextSelected,
                              ]}
                            >
                              {station.label}
                            </Text>
                            {selectedPoliceStation?.id === station.id && (
                              <Icon
                                name="check"
                                size={14}
                                color={AMBER_PRIMARY}
                              />
                            )}
                          </TouchableOpacity>
                        ))}
                      </ScrollView>
                    </Animated.View>
                  )}
                  {errors.policeStation && (
                    <Text style={styles.errorText}>{errors.policeStation}</Text>
                  )}
                </View>

                {/* Years of Service Field */}
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>
                    <MaterialCommunityIcons
                      name="clock-outline"
                      size={14}
                      color={AMBER_PRIMARY}
                    />{' '}
                    Years of Service
                  </Text>
                  <View
                    style={[
                      styles.inputWrapper,
                      errors.serviceYears && styles.inputError,
                      !isEditing && styles.inputDisabled,
                    ]}
                  >
                    <MaterialCommunityIcons
                      name="clock-outline"
                      size={18}
                      color={AMBER_PRIMARY}
                      style={styles.inputIcon}
                    />
                    <TextInput
                      style={[
                        styles.input,
                        !isEditing && styles.inputTextDisabled,
                      ]}
                      placeholder="Enter years of service"
                      placeholderTextColor="rgba(255, 255, 255, 0.5)"
                      keyboardType="numeric"
                      value={profileData.serviceYears}
                      onChangeText={text =>
                        setProfileData({ ...profileData, serviceYears: text })
                      }
                      editable={isEditing}
                    />
                  </View>
                  {errors.serviceYears && (
                    <Text style={styles.errorText}>{errors.serviceYears}</Text>
                  )}
                </View>

                {/* Police Images Section */}
                <View style={styles.imagesSection}>
                  <Text style={styles.sectionTitle}>
                    <MaterialCommunityIcons
                      name="image-multiple"
                      size={16}
                      color={AMBER_PRIMARY}
                    />{' '}
                    Police Documents
                  </Text>

                  {/* Badge Image */}
                  <View style={styles.imageRow}>
                    <Text style={styles.imageLabel}>Badge Image</Text>
                    <TouchableOpacity
                      style={styles.imageUploadContainer}
                      onPress={() => isEditing && openImagePicker('badge')}
                      disabled={!isEditing}
                    >
                      {badgeImage ? (
                        <Image
                          source={badgeImage}
                          style={styles.uploadedImage}
                        />
                      ) : (
                        <View style={styles.imagePlaceholder}>
                          <MaterialCommunityIcons
                            name="shield-star"
                            size={30}
                            color={AMBER_PRIMARY}
                          />
                          <Text style={styles.imagePlaceholderText}>
                            {isEditing
                              ? 'Tap to upload badge'
                              : 'No badge image'}
                          </Text>
                        </View>
                      )}
                    </TouchableOpacity>
                  </View>

                  {/* ID Proof Image */}
                  <View style={styles.imageRow}>
                    <Text style={styles.imageLabel}>ID Proof</Text>
                    <TouchableOpacity
                      style={styles.imageUploadContainer}
                      onPress={() => isEditing && openImagePicker('idproof')}
                      disabled={!isEditing}
                    >
                      {idProofImage ? (
                        <Image
                          source={idProofImage}
                          style={styles.uploadedImage}
                        />
                      ) : (
                        <View style={styles.imagePlaceholder}>
                          <MaterialCommunityIcons
                            name="card-account-details"
                            size={30}
                            color={AMBER_PRIMARY}
                          />
                          <Text style={styles.imagePlaceholderText}>
                            {isEditing
                              ? 'Tap to upload ID proof'
                              : 'No ID proof'}
                          </Text>
                        </View>
                      )}
                    </TouchableOpacity>
                  </View>
                </View>
              </>
            )}

            {/* Address Field */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>
                <Icon name="home" size={14} color={AMBER_PRIMARY} /> Address
              </Text>
              <View
                style={[
                  styles.inputWrapper,
                  styles.addressWrapper,
                  errors.address && styles.inputError,
                  !isEditing && styles.inputDisabled,
                ]}
              >
                <Icon
                  name="home"
                  size={18}
                  color={AMBER_PRIMARY}
                  style={styles.addressIcon}
                />
                <TextInput
                  style={[
                    styles.input,
                    styles.textArea,
                    !isEditing && styles.inputTextDisabled,
                  ]}
                  placeholder="Enter your address"
                  placeholderTextColor="rgba(255, 255, 255, 0.5)"
                  multiline
                  numberOfLines={3}
                  value={profileData.address}
                  onChangeText={text =>
                    setProfileData({ ...profileData, address: text })
                  }
                  editable={isEditing}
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
                style={[
                  styles.inputWrapper,
                  errors.city && styles.inputError,
                  !isEditing && styles.inputDisabled,
                ]}
              >
                <Icon
                  name="building"
                  size={18}
                  color={AMBER_PRIMARY}
                  style={styles.inputIcon}
                />
                <TextInput
                  style={[styles.input, !isEditing && styles.inputTextDisabled]}
                  placeholder="Enter your city"
                  placeholderTextColor="rgba(255, 255, 255, 0.5)"
                  value={profileData.city}
                  onChangeText={text =>
                    setProfileData({ ...profileData, city: text })
                  }
                  editable={isEditing}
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
                  !isEditing && styles.inputDisabled,
                ]}
              >
                <Icon
                  name="map-pin"
                  size={18}
                  color={AMBER_PRIMARY}
                  style={styles.inputIcon}
                />
                <TextInput
                  style={[styles.input, !isEditing && styles.inputTextDisabled]}
                  placeholder="Enter 6-digit pincode"
                  placeholderTextColor="rgba(255, 255, 255, 0.5)"
                  keyboardType="numeric"
                  maxLength={6}
                  value={profileData.pincode}
                  onChangeText={text =>
                    setProfileData({ ...profileData, pincode: text })
                  }
                  editable={isEditing}
                />
              </View>
              {errors.pincode && (
                <Text style={styles.errorText}>{errors.pincode}</Text>
              )}
            </View>

            {/* Settings Section */}
            {user.role !== 'police' && (
              <View style={styles.settingsSection}>
                <Text style={styles.settingsTitle}>
                  <MaterialCommunityIcons
                    name="cog"
                    size={16}
                    color={AMBER_PRIMARY}
                  />{' '}
                  Settings
                </Text>

                <View style={styles.settingItem}>
                  <View style={styles.settingInfo}>
                    <MaterialCommunityIcons
                      name="bell"
                      size={20}
                      color={AMBER_PRIMARY}
                    />
                    <Text style={styles.settingText}>Push Notifications</Text>
                  </View>
                  {notificationLoading ? (
                    <ActivityIndicator size="small" color={AMBER_PRIMARY} />
                  ) : (
                    <Switch
                      value={notifications}
                      onValueChange={handleNotificationToggle}
                      trackColor={{ false: '#767577', true: AMBER_PRIMARY }}
                      thumbColor={notifications ? TEXT_DARK : '#f4f3f4'}
                      disabled={notificationLoading}
                    />
                  )}
                </View>

                {/* Show system permission status */}
                {!systemPermission && !notificationLoading && (
                  <Text style={styles.permissionNote}>
                    Note: System notification permission is required. You can
                    enable it in device settings.
                  </Text>
                )}

                {/* Show when app preference is off but system permission is on */}
                {!notifications && systemPermission && !notificationLoading && (
                  <Text style={styles.permissionNote}>
                    Notifications are disabled. Toggle the switch to enable
                    them.
                  </Text>
                )}

                {/* Show FCM token for debugging (optional) */}
              </View>
            )}

            {/* Action Buttons */}
            {!isEditing && (
              <>
                <TouchableOpacity
                  style={styles.passwordButton}
                  onPress={() => setShowPasswordModal(true)}
                >
                  <Icon name="lock" size={18} color={AMBER_PRIMARY} />
                  <Text style={styles.passwordButtonText}>Change Password</Text>
                  <Icon name="chevron-right" size={16} color={AMBER_PRIMARY} />
                </TouchableOpacity>

                {user.role === 'police' && (
                  <TouchableOpacity
                    style={styles.reportsButton}
                    onPress={() => navigation.navigate('Reports')}
                  >
                    <MaterialCommunityIcons
                      name="file-document"
                      size={18}
                      color={AMBER_PRIMARY}
                    />
                    <Text style={styles.reportsButtonText}>
                      View My Reports
                    </Text>
                    <Icon
                      name="chevron-right"
                      size={16}
                      color={AMBER_PRIMARY}
                    />
                  </TouchableOpacity>
                )}

                <TouchableOpacity
                  style={styles.logoutButton}
                  onPress={() => setShowLogoutModal(true)}
                >
                  <MaterialCommunityIcons
                    name="logout"
                    size={18}
                    color="#FF4444"
                  />
                  <Text style={styles.logoutButtonText}>Logout</Text>
                </TouchableOpacity>
              </>
            )}
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Modals */}
      <ImagePickerModal
        visible={showImagePickerModal}
        onClose={() => setShowImagePickerModal(false)}
        onCamera={openCamera}
        onGallery={openGallery}
        title={
          imagePickerFor === 'profile'
            ? 'Profile Photo'
            : imagePickerFor === 'badge'
            ? 'Badge Image'
            : imagePickerFor === 'idproof'
            ? 'ID Proof Image'
            : 'Select Image'
        }
      />

      <PasswordChangeModal
        visible={showPasswordModal}
        onClose={handlePasswordModalClose}
        onSubmit={handleChangePassword}
        loading={passwordLoading}
        passwordData={passwordData}
        setPasswordData={setPasswordData}
        passwordErrors={passwordErrors}
      />

      <LogoutModal
        visible={showLogoutModal}
        onClose={() => setShowLogoutModal(false)}
        onConfirm={handleLogout}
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: TEXT_LIGHT,
  },
  headerActions: {
    flexDirection: 'row',
    gap: 10,
  },
  headerButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  profileImageSection: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  profileImageContainer: {
    position: 'relative',
    marginBottom: 10,
  },
  profileImage: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 3,
    borderColor: AMBER_PRIMARY,
  },
  profileImagePlaceholder: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: INPUT_BACKGROUND,
    borderWidth: 3,
    borderColor: AMBER_PRIMARY,
    justifyContent: 'center',
    alignItems: 'center',
  },
  editImageBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: AMBER_PRIMARY,
    width: 30,
    height: 30,
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: TEXT_LIGHT,
  },
  memberSinceText: {
    color: TEXT_LIGHT,
    fontSize: 14,
    opacity: 0.9,
    fontWeight: '500',
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  statsCard: {
    flex: 1,
    backgroundColor: 'rgba(255, 143, 0, 0.1)',
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
    marginHorizontal: 5,
    borderWidth: 1,
    borderColor: 'rgba(255, 143, 0, 0.3)',
  },
  statsValue: {
    color: TEXT_LIGHT,
    fontSize: 18,
    fontWeight: '700',
    marginTop: 5,
  },
  statsLabel: {
    color: TEXT_LIGHT,
    fontSize: 11,
    opacity: 0.7,
    textAlign: 'center',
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
  addressWrapper: {
    alignItems: 'flex-start',
  },
  inputDisabled: {
    opacity: 0.7,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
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
    marginTop: 12,
  },
  input: {
    flex: 1,
    color: TEXT_LIGHT,
    fontSize: 14,
    paddingVertical: 12,
  },
  inputTextDisabled: {
    color: 'rgba(255, 255, 255, 0.5)',
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
    paddingTop: 12,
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
    zIndex: 1000,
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
  imagesSection: {
    marginBottom: 20,
    backgroundColor: 'rgba(255, 143, 0, 0.05)',
    padding: 15,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 143, 0, 0.2)',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: AMBER_PRIMARY,
    marginBottom: 15,
  },
  imageRow: {
    marginBottom: 15,
  },
  imageLabel: {
    fontSize: 14,
    color: TEXT_LIGHT,
    marginBottom: 8,
    fontWeight: '500',
  },
  imageUploadContainer: {
    width: '100%',
    height: 120,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: INPUT_BORDER,
    borderStyle: 'dashed',
    overflow: 'hidden',
  },
  uploadedImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  imagePlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: INPUT_BACKGROUND,
  },
  imagePlaceholderText: {
    color: TEXT_LIGHT,
    fontSize: 12,
    marginTop: 8,
    opacity: 0.7,
  },
  settingsSection: {
    marginTop: 20,
    marginBottom: 20,
    backgroundColor: 'rgba(255, 143, 0, 0.05)',
    padding: 15,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 143, 0, 0.2)',
  },
  settingsTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: AMBER_PRIMARY,
    marginBottom: 15,
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 143, 0, 0.1)',
  },
  settingInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  settingText: {
    color: TEXT_LIGHT,
    fontSize: 14,
  },
  permissionNote: {
    color: 'rgba(255, 255, 255, 0.6)',
    fontSize: 12,
    marginTop: 5,
    fontStyle: 'italic',
  },
  debugText: {
    color: 'rgba(255, 255, 255, 0.3)',
    fontSize: 10,
    marginTop: 5,
  },
  passwordButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 143, 0, 0.1)',
    padding: 15,
    borderRadius: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 143, 0, 0.3)',
  },
  passwordButtonText: {
    flex: 1,
    color: TEXT_LIGHT,
    fontSize: 14,
    marginLeft: 10,
  },
  reportsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(74, 144, 226, 0.1)',
    padding: 15,
    borderRadius: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: 'rgba(74, 144, 226, 0.3)',
  },
  reportsButtonText: {
    flex: 1,
    color: TEXT_LIGHT,
    fontSize: 14,
    marginLeft: 10,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: 'rgba(255, 68, 68, 0.1)',
    padding: 15,
    borderRadius: 12,
    marginTop: 20,
    marginBottom: 30,
    borderWidth: 1,
    borderColor: '#FF4444',
  },
  logoutButtonText: {
    color: '#FF4444',
    fontSize: 16,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: BACKGROUND_DARK,
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: AMBER_PRIMARY,
    width: '80%',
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
    backgroundColor: 'rgba(255, 143, 0, 0.1)',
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
  // Password Modal Styles
  passwordModal: {
    width: '90%',
    padding: 25,
  },
  passwordModalHeader: {
    alignItems: 'center',
    marginBottom: 25,
  },
  passwordModalTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: TEXT_LIGHT,
    marginTop: 10,
  },
  passwordModalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 20,
    gap: 10,
  },
  passwordModalButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  passwordModalCancel: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  passwordModalConfirm: {
    backgroundColor: AMBER_PRIMARY,
  },
  passwordModalCancelText: {
    color: TEXT_LIGHT,
    fontSize: 16,
    fontWeight: '600',
  },
  passwordModalConfirmText: {
    color: TEXT_DARK,
    fontSize: 16,
    fontWeight: '700',
  },
  // Logout Modal Styles
  logoutModal: {
    alignItems: 'center',
    paddingTop: 30,
    width: '85%',
  },
  logoutIcon: {
    marginBottom: 15,
  },
  logoutTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: TEXT_LIGHT,
    marginBottom: 10,
  },
  logoutMessage: {
    fontSize: 16,
    color: TEXT_LIGHT,
    opacity: 0.8,
    textAlign: 'center',
    marginBottom: 25,
  },
  logoutButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    gap: 10,
  },
  logoutButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  logoutCancelButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  logoutConfirmButton: {
    backgroundColor: '#FF4444',
  },
  logoutCancelText: {
    color: TEXT_LIGHT,
    fontSize: 16,
    fontWeight: '600',
  },
  logoutConfirmText: {
    color: TEXT_LIGHT,
    fontSize: 16,
    fontWeight: '600',
  },
});

export default Profile;
