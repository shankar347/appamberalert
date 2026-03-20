import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Text,
  View,
  StyleSheet,
  TouchableOpacity,
  Image,
  Dimensions,
  ScrollView,
  TextInput,
  Modal,
  FlatList,
  StatusBar,
  ActivityIndicator,
  RefreshControl,
  Animated,
  KeyboardAvoidingView,
  Platform,
  Alert,
  PermissionsAndroid,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/FontAwesome';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import AntDesign from 'react-native-vector-icons/AntDesign';
import { launchCamera, launchImageLibrary } from 'react-native-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiUrl } from '../utils/tools';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import Geolocation from 'react-native-geolocation-service';

const { width, height } = Dimensions.get('window');

const AMBER_PRIMARY = '#FF8F00';
const POLICE_BLUE = '#4A90E2';
const BACKGROUND_DARK = '#1A1A2E';
const TEXT_LIGHT = '#FFFFFF';
const TEXT_DARK = '#16213E';
const CARD_BACKGROUND = 'rgba(255, 255, 255, 0.05)';
const INPUT_BACKGROUND = 'rgba(255, 255, 255, 0.08)';
const INPUT_BORDER = 'rgba(74, 144, 226, 0.3)';
const SUCCESS_GREEN = '#4CAF50';
const ERROR_RED = '#FF4444';
const WARNING_YELLOW = '#FFC107';

const API_BASE_URL = `${apiUrl}/police`;
const CREATE_ALERT_URL = `${API_BASE_URL}/alerts`;
const GET_MY_ALERTS_URL = `${API_BASE_URL}/my-alerts`;
const DASHBOARD_STATS_URL = `${API_BASE_URL}/dashboard/stats`;
const RESOLVE_ALERT_URL = id => `${API_BASE_URL}/alerts/${id}/resolve`;
const GET_TIPS_URL = id => `${API_BASE_URL}/alerts/${id}/tips`;
const UPDATE_TIP_STATUS_URL = tipId => `${API_BASE_URL}/tips/${tipId}/status`;

// ─── Helpers ──────────────────────────────────────────────────────────────────
const getToken = async () => {
  try {
    const raw = await AsyncStorage.getItem('user');
    return raw ? JSON.parse(raw).token : null;
  } catch {
    return null;
  }
};

const formatDateTime = dateStr => {
  if (!dateStr) return 'N/A';
  const d = new Date(dateStr);
  return (
    d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }) +
    '  ' +
    d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
  );
};

const buildImageUrl = uri => {
  if (!uri) return null;
  if (uri.startsWith('http')) return uri;
  const cleaned = uri.replace(/\\/g, '/');
  return `${apiUrl}/${cleaned}`;
};

const TIP_STATUS_CONFIG = {
  new: { bg: 'rgba(255,143,0,0.15)', text: AMBER_PRIMARY, label: 'New' },
  reviewed: {
    bg: 'rgba(74,144,226,0.15)',
    text: POLICE_BLUE,
    label: 'Reviewed',
  },
  actioned: {
    bg: 'rgba(76,175,80,0.15)',
    text: SUCCESS_GREEN,
    label: 'Actioned',
  },
  dismissed: {
    bg: 'rgba(255,68,68,0.15)',
    text: ERROR_RED,
    label: 'Dismissed',
  },
};

// ─── Notification ─────────────────────────────────────────────────────────────
const Notification = ({
  message,
  type,
  visible,
  onHide,
  onConfirm,
  showActions,
}) => {
  const translateY = useRef(new Animated.Value(-100)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const timerRef = useRef(null);

  useEffect(() => {
    if (visible && !showActions) {
      if (timerRef.current) clearTimeout(timerRef.current);
      Animated.parallel([
        Animated.spring(translateY, {
          toValue: 0,
          useNativeDriver: true,
          tension: 50,
          friction: 8,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();
      timerRef.current = setTimeout(hide, 3000);
    } else if (visible && showActions) {
      Animated.parallel([
        Animated.spring(translateY, {
          toValue: 0,
          useNativeDriver: true,
          tension: 50,
          friction: 8,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();
    }
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [visible, showActions]);

  const hide = () => {
    Animated.parallel([
      Animated.timing(translateY, {
        toValue: -100,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start(() => onHide());
  };

  const bg = () =>
    ({ success: SUCCESS_GREEN, error: ERROR_RED, warning: WARNING_YELLOW }[
      type
    ] ?? POLICE_BLUE);
  const icon = () =>
    ({ success: 'check-circle', error: 'alert-circle', warning: 'alert' }[
      type
    ] ?? 'information');
  const dark = type === 'warning';

  if (!visible) return null;
  return (
    <Animated.View
      style={[
        styles.notificationContainer,
        { backgroundColor: bg(), transform: [{ translateY }], opacity },
        showActions && { top: Platform.OS === 'ios' ? 100 : 70 },
      ]}
    >
      <MaterialCommunityIcons
        name={icon()}
        size={24}
        color={dark ? TEXT_DARK : TEXT_LIGHT}
      />
      <View style={styles.notificationContent}>
        <Text style={[styles.notificationText, dark && { color: TEXT_DARK }]}>
          {message}
        </Text>
        {showActions && onConfirm && (
          <View style={styles.notificationActions}>
            <TouchableOpacity
              style={[
                styles.notificationActionButton,
                styles.notificationCancelButton,
              ]}
              onPress={hide}
            >
              <Text style={styles.notificationActionText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.notificationActionButton,
                styles.notificationConfirmButton,
              ]}
              onPress={() => {
                onConfirm();
                hide();
              }}
            >
              <Text style={styles.notificationConfirmText}>Confirm</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
      {!showActions && (
        <TouchableOpacity onPress={hide} style={styles.notificationClose}>
          <AntDesign
            name="close"
            size={20}
            color={dark ? TEXT_DARK : TEXT_LIGHT}
          />
        </TouchableOpacity>
      )}
    </Animated.View>
  );
};

// ─── ImagePickerModal ─────────────────────────────────────────────────────────
const ImagePickerModal = ({
  visible,
  selectedImageType,
  onClose,
  onCamera,
  onGallery,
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
          {selectedImageType === 'child'
            ? 'Upload Child Photo'
            : 'Upload Additional Images'}
        </Text>
        <TouchableOpacity style={styles.modalButton} onPress={onGallery}>
          <MaterialCommunityIcons name="image" size={24} color={POLICE_BLUE} />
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

// ─── MapPickerModal ───────────────────────────────────────────────────────────
const MapPickerModal = ({
  visible,
  onClose,
  onDone,
  selectedLocation,
  setSelectedLocation,
}) => {
  const [mapLoading, setMapLoading] = useState(true);
  const [mapRegion, setMapRegion] = useState(null);
  const [locationError, setLocationError] = useState(null);

  useEffect(() => {
    if (visible) {
      setMapLoading(true);
      setLocationError(null);
      setMapRegion(null);
      requestLocationPermission();
    }
  }, [visible]);

  const requestLocationPermission = async () => {
    try {
      if (Platform.OS === 'ios') {
        const auth = await Geolocation.requestAuthorization('whenInUse');
        auth === 'granted'
          ? getUserLocation()
          : fallback('Location permission denied');
      } else {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
          {
            title: 'Location Permission',
            message: 'AMBER Alert needs your location',
            buttonNeutral: 'Ask Me Later',
            buttonNegative: 'Cancel',
            buttonPositive: 'OK',
          },
        );
        granted === PermissionsAndroid.RESULTS.GRANTED
          ? getUserLocation()
          : fallback('Location permission denied');
      }
    } catch (err) {
      fallback(err.message);
    }
  };

  const fallback = msg => {
    setLocationError(msg);
    setMapLoading(false);
    useDefaultLocation();
  };

  const getUserLocation = () => {
    Geolocation.getCurrentPosition(
      position => {
        const { latitude, longitude } = position.coords;
        setMapRegion({
          latitude,
          longitude,
          latitudeDelta: 0.0922,
          longitudeDelta: 0.0421,
        });
        setSelectedLocation({ latitude, longitude });
        setMapLoading(false);
      },
      error => {
        const msgs = {
          1: 'Location permission denied',
          2: 'Location unavailable (GPS offline)',
          3: 'Location request timed out',
        };
        fallback(msgs[error.code] || error.message);
      },
      {
        enableHighAccuracy: true,
        timeout: 30000,
        maximumAge: 0,
        forceRequestLocation: true,
        forceLocationManager: true,
        showLocationDialog: true,
      },
    );
  };

  const useDefaultLocation = () =>
    setMapRegion({
      latitude: 40.7128,
      longitude: -74.006,
      latitudeDelta: 0.0922,
      longitudeDelta: 0.0421,
    });

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.mapModalContainer}>
        <View style={styles.mapModalHeader}>
          <TouchableOpacity onPress={onClose}>
            <AntDesign name="close" size={24} color={TEXT_LIGHT} />
          </TouchableOpacity>
          <Text style={styles.mapModalTitle}>Select Location</Text>
          <TouchableOpacity onPress={onDone}>
            <Text style={styles.mapModalDone}>Done</Text>
          </TouchableOpacity>
        </View>
        {mapLoading && (
          <View style={styles.mapLoadingContainer}>
            <ActivityIndicator size="large" color={AMBER_PRIMARY} />
            <Text style={styles.mapLoadingText}>Getting your location...</Text>
            {locationError && (
              <View style={styles.mapErrorBox}>
                <Text style={styles.mapErrorBoxText}>{locationError}</Text>
                <TouchableOpacity
                  style={styles.mapRetryButton}
                  onPress={() => {
                    setMapLoading(true);
                    requestLocationPermission();
                  }}
                >
                  <Text style={styles.mapRetryText}>Retry</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}
        {!mapLoading && mapRegion && (
          <>
            {locationError && (
              <View style={styles.mapErrorBanner}>
                <Icon name="exclamation-circle" size={16} color={ERROR_RED} />
                <Text style={styles.mapErrorBannerText}>
                  Using default location. {locationError}
                </Text>
                <TouchableOpacity
                  onPress={() => {
                    setMapLoading(true);
                    requestLocationPermission();
                  }}
                >
                  <Text style={styles.mapRetryInline}>Retry</Text>
                </TouchableOpacity>
              </View>
            )}
            <MapView
              provider={PROVIDER_GOOGLE}
              style={styles.map}
              region={mapRegion}
              onRegionChangeComplete={setMapRegion}
              showsUserLocation
              showsMyLocationButton
              showsCompass
              onPress={e => setSelectedLocation(e.nativeEvent.coordinate)}
            >
              {selectedLocation && (
                <Marker
                  coordinate={selectedLocation}
                  pinColor={AMBER_PRIMARY}
                  title="Selected Location"
                  description="Tap Done to confirm"
                />
              )}
            </MapView>
            {selectedLocation ? (
              <View style={styles.selectedLocationInfo}>
                <Text style={styles.selectedLocationText}>
                  📍 {selectedLocation.latitude.toFixed(6)},{' '}
                  {selectedLocation.longitude.toFixed(6)}
                </Text>
              </View>
            ) : (
              <View style={styles.mapInstructionBanner}>
                <Text style={styles.mapInstructionText}>
                  Tap on the map to mark the location
                </Text>
              </View>
            )}
          </>
        )}
      </SafeAreaView>
    </Modal>
  );
};

// ─── CreateAlertModal ─────────────────────────────────────────────────────────
const CreateAlertModal = ({
  visible,
  onClose,
  alertForm,
  updateFormField,
  formErrors,
  childPhoto,
  setChildPhoto,
  setFormErrors,
  additionalImages,
  setAdditionalImages,
  selectedLocation,
  openImagePicker,
  openMapPicker,
  handleCreateAlert,
  uploading,
  genderOptions,
  priorityOptions,
}) => {
  const scrollViewRef = useRef(null);
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.modalContainer}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={{ flex: 1 }}
          keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
        >
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={onClose}>
              <AntDesign name="close" size={24} color={TEXT_LIGHT} />
            </TouchableOpacity>
            <Text style={styles.modalHeaderTitle}>Issue AMBER Alert</Text>
            <View style={{ width: 24 }} />
          </View>
          <ScrollView
            ref={scrollViewRef}
            style={styles.modalBody}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.scrollContent}
          >
            {/* Child Photo */}
            <View style={styles.modalSection}>
              <Text style={styles.modalSectionTitle}>
                <MaterialCommunityIcons
                  name="camera"
                  size={16}
                  color={AMBER_PRIMARY}
                />
                {' Child Photo *'}
              </Text>
              <TouchableOpacity
                style={[
                  styles.photoUploadBox,
                  formErrors.childPhoto && styles.inputError,
                ]}
                onPress={() => openImagePicker('child')}
                activeOpacity={0.7}
              >
                {childPhoto ? (
                  <>
                    <Image
                      source={{ uri: childPhoto.uri }}
                      style={styles.uploadedPhoto}
                    />
                    <TouchableOpacity
                      style={styles.removePhotoButton}
                      onPress={e => {
                        e.stopPropagation();
                        setChildPhoto(null);
                        if (formErrors.childPhoto)
                          setFormErrors(p => ({ ...p, childPhoto: null }));
                      }}
                    >
                      <AntDesign
                        name="closecircle"
                        size={24}
                        color={ERROR_RED}
                      />
                    </TouchableOpacity>
                  </>
                ) : (
                  <View style={styles.photoUploadPlaceholder}>
                    <MaterialCommunityIcons
                      name="camera-plus"
                      size={40}
                      color={AMBER_PRIMARY}
                    />
                    <Text style={styles.photoUploadText}>
                      Tap to upload child photo
                    </Text>
                  </View>
                )}
              </TouchableOpacity>
              {formErrors.childPhoto && (
                <Text style={styles.errorText}>{formErrors.childPhoto}</Text>
              )}
            </View>
            {/* Child Information */}
            <View style={styles.modalSection}>
              <Text style={styles.modalSectionTitle}>
                <Icon name="info-circle" size={16} color={AMBER_PRIMARY} />{' '}
                Child Information
              </Text>
              <View style={styles.formRow}>
                <View style={[styles.formInput, { flex: 2, marginRight: 8 }]}>
                  <Text style={styles.inputLabel}>Full Name *</Text>
                  <TextInput
                    style={[
                      styles.textInput,
                      formErrors.childName && styles.inputError,
                    ]}
                    placeholder="Enter child's full name"
                    placeholderTextColor="rgba(255,255,255,0.5)"
                    value={alertForm.childName}
                    onChangeText={v => updateFormField('childName', v)}
                  />
                  {formErrors.childName && (
                    <Text style={styles.errorText}>{formErrors.childName}</Text>
                  )}
                </View>
                <View style={[styles.formInput, { flex: 1 }]}>
                  <Text style={styles.inputLabel}>Age *</Text>
                  <TextInput
                    style={[
                      styles.textInput,
                      formErrors.age && styles.inputError,
                    ]}
                    placeholder="Age"
                    placeholderTextColor="rgba(255,255,255,0.5)"
                    keyboardType="numeric"
                    value={alertForm.age}
                    onChangeText={v => updateFormField('age', v)}
                  />
                  {formErrors.age && (
                    <Text style={styles.errorText}>{formErrors.age}</Text>
                  )}
                </View>
              </View>
              <View style={styles.formInput}>
                <Text style={styles.inputLabel}>Gender</Text>
                <View style={styles.genderContainer}>
                  {genderOptions.map(g => (
                    <TouchableOpacity
                      key={g}
                      style={[
                        styles.genderButton,
                        alertForm.gender === g && styles.genderButtonSelected,
                      ]}
                      onPress={() => updateFormField('gender', g)}
                    >
                      <Text
                        style={[
                          styles.genderButtonText,
                          alertForm.gender === g &&
                            styles.genderButtonTextSelected,
                        ]}
                      >
                        {g}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
              <View style={styles.formInput}>
                <Text style={styles.inputLabel}>Priority</Text>
                <View style={styles.priorityContainer}>
                  {priorityOptions.map(p => (
                    <TouchableOpacity
                      key={p}
                      style={[
                        styles.priorityButton,
                        alertForm.priority === p &&
                          styles.priorityButtonSelected,
                      ]}
                      onPress={() => updateFormField('priority', p)}
                    >
                      <Text
                        style={[
                          styles.priorityButtonText,
                          alertForm.priority === p &&
                            styles.priorityButtonTextSelected,
                        ]}
                      >
                        {p.toUpperCase()}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            </View>
            {/* Last Seen */}
            <View style={styles.modalSection}>
              <Text style={styles.modalSectionTitle}>
                <Icon name="clock-o" size={16} color={AMBER_PRIMARY} /> Last
                Seen Information
              </Text>
              <View style={styles.formRow}>
                <View style={[styles.formInput, { flex: 1, marginRight: 8 }]}>
                  <Text style={styles.inputLabel}>Date</Text>
                  <TextInput
                    style={styles.textInput}
                    placeholder="YYYY-MM-DD"
                    placeholderTextColor="rgba(255,255,255,0.5)"
                    value={alertForm.lastSeenDate}
                    onChangeText={v => updateFormField('lastSeenDate', v)}
                  />
                </View>
                <View style={[styles.formInput, { flex: 1 }]}>
                  <Text style={styles.inputLabel}>Time</Text>
                  <TextInput
                    style={styles.textInput}
                    placeholder="HH:MM"
                    placeholderTextColor="rgba(255,255,255,0.5)"
                    value={alertForm.lastSeenTime}
                    onChangeText={v => updateFormField('lastSeenTime', v)}
                  />
                </View>
              </View>
              <View style={styles.formInput}>
                <Text style={styles.inputLabel}>Location *</Text>
                <View style={styles.locationInputContainer}>
                  <TextInput
                    style={[
                      styles.textInput,
                      styles.locationInput,
                      formErrors.lastSeenLocation && styles.inputError,
                    ]}
                    placeholder="Enter location or select from map"
                    placeholderTextColor="rgba(255,255,255,0.5)"
                    value={alertForm.lastSeenLocation}
                    onChangeText={v => updateFormField('lastSeenLocation', v)}
                  />
                  <TouchableOpacity
                    style={styles.mapButton}
                    onPress={openMapPicker}
                  >
                    <MaterialCommunityIcons
                      name="map-marker"
                      size={24}
                      color={AMBER_PRIMARY}
                    />
                  </TouchableOpacity>
                </View>
                {formErrors.lastSeenLocation && (
                  <Text style={styles.errorText}>
                    {formErrors.lastSeenLocation}
                  </Text>
                )}
                {selectedLocation && alertForm.lastSeenLocation ? (
                  <Text style={styles.coordinatesText}>
                    Coordinates: {selectedLocation.latitude.toFixed(6)},{' '}
                    {selectedLocation.longitude.toFixed(6)}
                  </Text>
                ) : null}
              </View>
            </View>
            {/* Physical Description */}
            <View style={styles.modalSection}>
              <Text style={styles.modalSectionTitle}>
                <Icon name="user" size={16} color={AMBER_PRIMARY} /> Physical
                Description
              </Text>
              <View style={styles.formInput}>
                <Text style={styles.inputLabel}>Description *</Text>
                <TextInput
                  style={[
                    styles.textInput,
                    styles.textArea,
                    formErrors.description && styles.inputError,
                  ]}
                  placeholder="Describe the child and circumstances"
                  placeholderTextColor="rgba(255,255,255,0.5)"
                  multiline
                  numberOfLines={3}
                  value={alertForm.description}
                  onChangeText={v => updateFormField('description', v)}
                />
                {formErrors.description && (
                  <Text style={styles.errorText}>{formErrors.description}</Text>
                )}
              </View>
              <View style={styles.formInput}>
                <Text style={styles.inputLabel}>Clothing</Text>
                <TextInput
                  style={styles.textInput}
                  placeholder="Describe what the child was wearing"
                  placeholderTextColor="rgba(255,255,255,0.5)"
                  value={alertForm.clothing}
                  onChangeText={v => updateFormField('clothing', v)}
                />
              </View>
              <View style={styles.formInput}>
                <Text style={styles.inputLabel}>Distinguishing Features</Text>
                <TextInput
                  style={[styles.textInput, styles.textArea]}
                  placeholder="e.g., scars, birthmarks, glasses"
                  placeholderTextColor="rgba(255,255,255,0.5)"
                  multiline
                  numberOfLines={2}
                  value={alertForm.distinguishingFeatures}
                  onChangeText={v =>
                    updateFormField('distinguishingFeatures', v)
                  }
                />
              </View>
            </View>
            {/* Additional Images */}
            <View style={styles.modalSection}>
              <Text style={styles.modalSectionTitle}>
                <MaterialCommunityIcons
                  name="image-multiple"
                  size={16}
                  color={AMBER_PRIMARY}
                />
                {' Additional Images'}
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.additionalImagesContainer}
              >
                <TouchableOpacity
                  style={styles.addImageButton}
                  onPress={() => openImagePicker('additional')}
                >
                  <AntDesign name="plus" size={30} color={AMBER_PRIMARY} />
                  <Text style={styles.addImageText}>Add</Text>
                </TouchableOpacity>
                {additionalImages.map((img, i) => (
                  <View key={i} style={styles.additionalImageWrapper}>
                    <Image
                      source={{ uri: img.uri }}
                      style={styles.additionalImage}
                    />
                    <TouchableOpacity
                      style={styles.removeAdditionalImage}
                      onPress={() => {
                        const n = [...additionalImages];
                        n.splice(i, 1);
                        setAdditionalImages(n);
                      }}
                    >
                      <AntDesign
                        name="closecircle"
                        size={20}
                        color={ERROR_RED}
                      />
                    </TouchableOpacity>
                  </View>
                ))}
              </ScrollView>
            </View>
            {/* Contact Information */}
            <View style={styles.modalSection}>
              <Text style={styles.modalSectionTitle}>
                <Icon name="phone" size={16} color={AMBER_PRIMARY} /> Contact
                Information
              </Text>
              <View style={styles.formInput}>
                <Text style={styles.inputLabel}>Contact Number *</Text>
                <TextInput
                  style={[
                    styles.textInput,
                    formErrors.contactInfo && styles.inputError,
                  ]}
                  placeholder="Emergency contact number"
                  placeholderTextColor="rgba(255,255,255,0.5)"
                  keyboardType="phone-pad"
                  value={alertForm.contactInfo}
                  onChangeText={v => updateFormField('contactInfo', v)}
                />
                {formErrors.contactInfo && (
                  <Text style={styles.errorText}>{formErrors.contactInfo}</Text>
                )}
              </View>
              <View style={styles.formInput}>
                <Text style={styles.inputLabel}>Additional Information</Text>
                <TextInput
                  style={[styles.textInput, styles.textArea]}
                  placeholder="Any other relevant information"
                  placeholderTextColor="rgba(255,255,255,0.5)"
                  multiline
                  numberOfLines={3}
                  value={alertForm.additionalInfo}
                  onChangeText={v => updateFormField('additionalInfo', v)}
                />
              </View>
            </View>
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalActionButton, styles.cancelButton]}
                onPress={onClose}
                disabled={uploading}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.modalActionButton,
                  styles.createButton,
                  uploading && styles.disabledButton,
                ]}
                onPress={handleCreateAlert}
                disabled={uploading}
              >
                {uploading ? (
                  <ActivityIndicator color={TEXT_DARK} />
                ) : (
                  <Text style={styles.createButtonText}>Issue Alert</Text>
                )}
              </TouchableOpacity>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
};

// ─── TipMapModal ──────────────────────────────────────────────────────────────
// Resolves seenLocation in 3 ways (priority order):
//   1. tip.locationCoordinates  (GeoJSON { coordinates: [lng, lat] })
//   2. "lat, lng" numeric string  e.g. "12.97026, 80.15136"
//   3. Full address string  → geocoded via Nominatim (free, no API key)
const TipMapModal = ({ visible, onClose, tip }) => {
  const [coordinate, setCoordinate] = useState(null);
  const [geocoding, setGeocoding] = useState(false);
  const [geocodeError, setGeocodeError] = useState(null);

  // Parse "lat, lng" or "lat,lng"
  const parseLatLng = str => {
    if (!str) return null;
    const match = str.match(
      /^[-+]?([1-8]?\d(\.\d+)?|90(\.0+)?)\s*,\s*[-+]?(180(\.0+)?|((1[0-7]\d)|([1-9]?\d))(\.\d+)?)$/,
    );
    if (match) {
      const parts = str.split(',');
      const lat = parseFloat(parts[0].trim());
      const lng = parseFloat(parts[1].trim());
      if (!isNaN(lat) && !isNaN(lng)) return { latitude: lat, longitude: lng };
    }
    return null;
  };

  const geocodeAddress = async address => {
    setGeocoding(true);
    setGeocodeError(null);
    try {
      const encoded = encodeURIComponent(address);
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?q=${encoded}&format=json&limit=1`,
        { headers: { 'User-Agent': 'AmberAlertApp/1.0' } },
      );
      const data = await res.json();
      if (data && data.length > 0) {
        setCoordinate({
          latitude: parseFloat(data[0].lat),
          longitude: parseFloat(data[0].lon),
        });
      } else {
        setGeocodeError('Could not find this location on the map.');
      }
    } catch {
      setGeocodeError('Network error while looking up location.');
    } finally {
      setGeocoding(false);
    }
  };

  useEffect(() => {
    if (!visible || !tip) return;
    setCoordinate(null);
    setGeocodeError(null);
    setGeocoding(false);

    // 1. GeoJSON coordinates
    const geoCoords = tip.locationCoordinates?.coordinates;
    if (geoCoords && geoCoords.length === 2) {
      setCoordinate({ latitude: geoCoords[1], longitude: geoCoords[0] });
      return;
    }

    // 2. "lat, lng" string
    if (tip.seenLocation) {
      const parsed = parseLatLng(tip.seenLocation.trim());
      if (parsed) {
        setCoordinate(parsed);
        return;
      }

      // 3. Full address → geocode
      geocodeAddress(tip.seenLocation);
    }
  }, [visible, tip]);

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.mapModalContainer}>
        <View style={styles.mapModalHeader}>
          <TouchableOpacity onPress={onClose}>
            <AntDesign name="close" size={24} color={TEXT_LIGHT} />
          </TouchableOpacity>
          <Text style={styles.mapModalTitle}>Sighting Location</Text>
          <View style={{ width: 40 }} />
        </View>

        {/* Geocoding spinner */}
        {geocoding && (
          <View style={styles.mapLoadingContainer}>
            <ActivityIndicator size="large" color={AMBER_PRIMARY} />
            <Text style={styles.mapLoadingText}>Looking up location…</Text>
            <Text
              style={[
                styles.mapLoadingText,
                {
                  color: 'rgba(255,255,255,0.45)',
                  fontSize: 12,
                  marginTop: 6,
                  textAlign: 'center',
                  paddingHorizontal: 30,
                },
              ]}
            >
              {tip?.seenLocation}
            </Text>
          </View>
        )}

        {/* Geocode failed */}
        {!geocoding && geocodeError && (
          <View style={styles.mapLoadingContainer}>
            <MaterialCommunityIcons
              name="map-marker-off"
              size={48}
              color="rgba(255,68,68,0.5)"
            />
            <Text
              style={[
                styles.mapLoadingText,
                { color: ERROR_RED, marginTop: 12 },
              ]}
            >
              {geocodeError}
            </Text>
            {tip?.seenLocation ? (
              <Text
                style={[
                  styles.mapLoadingText,
                  {
                    color: AMBER_PRIMARY,
                    marginTop: 8,
                    textAlign: 'center',
                    paddingHorizontal: 30,
                  },
                ]}
              >
                {tip.seenLocation}
              </Text>
            ) : null}
            <TouchableOpacity
              style={[styles.mapRetryButton, { marginTop: 16 }]}
              onPress={() =>
                tip?.seenLocation && geocodeAddress(tip.seenLocation)
              }
            >
              <Text style={styles.mapRetryText}>Retry</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Map ready */}
        {!geocoding && !geocodeError && coordinate && (
          <>
            <MapView
              provider={PROVIDER_GOOGLE}
              style={styles.map}
              initialRegion={{
                ...coordinate,
                latitudeDelta: 0.03,
                longitudeDelta: 0.03,
              }}
              showsUserLocation
              showsMyLocationButton
            >
              <Marker
                coordinate={coordinate}
                pinColor={AMBER_PRIMARY}
                title="Sighting Location"
                description={tip?.seenLocation || ''}
              />
            </MapView>
            {/* <View style={styles.selectedLocationInfo}>
              <Text style={styles.selectedLocationText} numberOfLines={2}>
                📍{' '}
                {tip?.seenLocation ||
                  `${coordinate.latitude.toFixed(
                    5,
                  )}, ${coordinate.longitude.toFixed(5)}`}
              </Text>
            </View> */}
          </>
        )}

        {/* No seenLocation at all */}
        {!geocoding && !geocodeError && !coordinate && !tip?.seenLocation && (
          <View style={styles.mapLoadingContainer}>
            <MaterialCommunityIcons
              name="map-marker-off"
              size={48}
              color="rgba(255,255,255,0.3)"
            />
            <Text style={[styles.mapLoadingText, { marginTop: 12 }]}>
              No location provided for this tip.
            </Text>
          </View>
        )}
      </SafeAreaView>
    </Modal>
  );
};

// ─── TipStatusModal ───────────────────────────────────────────────────────────
const TipStatusModal = ({ visible, onClose, tip, onUpdate }) => {
  const [notes, setNotes] = useState('');
  const [updating, setUpdating] = useState(false);

  const statuses = [
    {
      key: 'reviewed',
      label: 'Mark Reviewed',
      icon: 'eye-check',
      color: POLICE_BLUE,
    },
    {
      key: 'actioned',
      label: 'Mark Actioned',
      icon: 'check-circle',
      color: SUCCESS_GREEN,
    },
    {
      key: 'dismissed',
      label: 'Mark Dismissed',
      icon: 'close-circle',
      color: ERROR_RED,
    },
  ];

  const handleUpdate = async status => {
    setUpdating(true);
    try {
      const token = await getToken();
      const res = await fetch(UPDATE_TIP_STATUS_URL(tip._id), {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status, notes }),
      });
      const json = await res.json();
      if (json.success) {
        onUpdate(json.data);
        onClose();
      } else {
        Alert.alert('Failed', json.message || 'Could not update status');
      }
    } catch {
      Alert.alert('Error', 'Network error. Please try again.');
    } finally {
      setUpdating(false);
    }
  };

  if (!tip) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.confirmModalOverlay}>
        <View style={styles.confirmModalContent}>
          <View style={styles.confirmModalHeader}>
            <MaterialCommunityIcons
              name="clipboard-edit-outline"
              size={36}
              color={AMBER_PRIMARY}
            />
            <Text style={styles.confirmModalTitle}>Update Tip Status</Text>
          </View>

          <View style={styles.tipStatusModalInfo}>
            <Text style={styles.tipStatusModalLabel}>Reporter</Text>
            <Text style={styles.tipStatusModalValue}>
              {tip.reportedBy?.name || 'Unknown'}
            </Text>
          </View>
          <View style={styles.tipStatusModalInfo}>
            <Text style={styles.tipStatusModalLabel}>Seen At</Text>
            <Text style={styles.tipStatusModalValue}>
              {tip.seenLocation || 'N/A'}
            </Text>
          </View>

          <TextInput
            style={[styles.textInput, styles.textArea, { marginBottom: 16 }]}
            placeholder="Add notes (optional)..."
            placeholderTextColor="rgba(255,255,255,0.4)"
            value={notes}
            onChangeText={setNotes}
            multiline
          />

          {statuses.map(s => (
            <TouchableOpacity
              key={s.key}
              style={[styles.confirmOption, { opacity: updating ? 0.5 : 1 }]}
              onPress={() => handleUpdate(s.key)}
              disabled={updating || tip.status === s.key}
            >
              <View
                style={[styles.confirmOptionIcon, { backgroundColor: s.color }]}
              >
                {updating ? (
                  <ActivityIndicator size="small" color={TEXT_LIGHT} />
                ) : (
                  <MaterialCommunityIcons
                    name={s.icon}
                    size={20}
                    color={TEXT_DARK}
                  />
                )}
              </View>
              <Text style={styles.confirmOptionText}>{s.label}</Text>
              {tip.status === s.key && (
                <Text style={[styles.currentStatusTag, { color: s.color }]}>
                  Current
                </Text>
              )}
            </TouchableOpacity>
          ))}

          <TouchableOpacity
            style={styles.confirmCancelButton}
            onPress={onClose}
          >
            <Text style={styles.confirmCancelText}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

// ─── TipCard ──────────────────────────────────────────────────────────────────
const TipCard = ({ tip, onViewMap, onChangeStatus, onViewImage }) => {
  const cfg = TIP_STATUS_CONFIG[tip.status] || TIP_STATUS_CONFIG.new;

  return (
    <View style={styles.tipCard}>
      {/* Header */}
      <View style={styles.tipCardHeader}>
        <View style={{ flex: 1 }}>
          <Text style={styles.tipCardReporter}>
            <Icon name="user" size={12} color={AMBER_PRIMARY} />{' '}
            {tip.reportedBy?.name || 'Anonymous'}
          </Text>
          {tip.reportedBy?.phoneno ? (
            <Text style={styles.tipCardPhone}>
              <Icon name="phone" size={11} color="rgba(255,255,255,0.45)" />{' '}
              {tip.reportedBy.phoneno}
            </Text>
          ) : null}
        </View>
        <View style={[styles.tipStatusBadge, { backgroundColor: cfg.bg }]}>
          <Text style={[styles.tipStatusText, { color: cfg.text }]}>
            {cfg.label}
          </Text>
        </View>
      </View>

      {/* Seen Location */}
      {tip.seenLocation ? (
        <View style={styles.tipDetailRow}>
          <View style={styles.tipDetailIconWrap}>
            <Icon name="map-marker" size={14} color={AMBER_PRIMARY} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.tipDetailLabel}>Seen Location</Text>
            <Text style={styles.tipDetailValue}>{tip.seenLocation}</Text>
          </View>
        </View>
      ) : null}

      {/* Seen Time */}
      {tip.seenTime ? (
        <View style={styles.tipDetailRow}>
          <View style={styles.tipDetailIconWrap}>
            <Icon name="clock-o" size={14} color={AMBER_PRIMARY} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.tipDetailLabel}>Seen Time</Text>
            <Text style={styles.tipDetailValue}>
              {formatDateTime(tip.seenTime)}
            </Text>
          </View>
        </View>
      ) : null}

      {/* Description */}
      {tip.description ? (
        <View style={styles.tipDetailRow}>
          <View style={styles.tipDetailIconWrap}>
            <Icon name="file-text-o" size={13} color="rgba(255,255,255,0.45)" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.tipDetailLabel}>Description</Text>
            <Text style={styles.tipDetailValue} numberOfLines={4}>
              {tip.description}
            </Text>
          </View>
        </View>
      ) : null}

      {/* Contact Number */}
      {tip.contactNumber ? (
        <View style={styles.tipDetailRow}>
          <View style={styles.tipDetailIconWrap}>
            <Icon name="phone" size={14} color={SUCCESS_GREEN} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.tipDetailLabel}>Contact Number</Text>
            <Text style={[styles.tipDetailValue, { color: SUCCESS_GREEN }]}>
              {tip.contactNumber}
            </Text>
          </View>
        </View>
      ) : null}

      {/* Reported At */}
      <View style={styles.tipDetailRow}>
        <View style={styles.tipDetailIconWrap}>
          <Icon name="calendar" size={13} color="rgba(255,255,255,0.35)" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.tipDetailLabel}>Reported At</Text>
          <Text style={[styles.tipDetailValue, { opacity: 0.6 }]}>
            {formatDateTime(tip.createdAt)}
          </Text>
        </View>
      </View>

      {/* Images */}
      {tip.images && tip.images.length > 0 ? (
        <View style={{ marginTop: 8 }}>
          <Text style={styles.tipDetailLabel}>
            Photos ({tip.images.length})
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ marginTop: 6 }}
          >
            {tip.images.map((img, idx) => {
              const url = buildImageUrl(img.uri);
              return url ? (
                <TouchableOpacity key={idx} onPress={() => onViewImage(url)}>
                  <Image
                    source={{ uri: url }}
                    style={styles.tipThumb}
                    onError={() => {}}
                  />
                </TouchableOpacity>
              ) : null;
            })}
          </ScrollView>
        </View>
      ) : null}

      {/* Action Buttons */}
      <View style={styles.tipActionRow}>
        <TouchableOpacity
          style={styles.tipActionBtn}
          onPress={() => onViewMap(tip)}
        >
          <MaterialCommunityIcons
            name="map-marker-outline"
            size={15}
            color={POLICE_BLUE}
          />
          <Text style={[styles.tipActionBtnText, { color: POLICE_BLUE }]}>
            View Map
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.tipActionBtn,
            { borderColor: cfg.text + '60', backgroundColor: cfg.bg },
          ]}
          onPress={() => onChangeStatus(tip)}
        >
          <MaterialCommunityIcons
            name="clipboard-edit-outline"
            size={15}
            color={cfg.text}
          />
          <Text style={[styles.tipActionBtnText, { color: cfg.text }]}>
            Change Status
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

// ─── PoliceAlertDetails ───────────────────────────────────────────────────────
const PoliceAlertDetails = ({ route, navigation }) => {
  const { alertId } = route.params;
  const [alert, setAlert] = useState(null);
  const [loading, setLoading] = useState(true);
  const [resolving, setResolving] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const [imageModalVisible, setImageModalVisible] = useState(false);
  const [showResolveConfirmation, setShowResolveConfirmation] = useState(false);
  const [resolveType, setResolveType] = useState(null);

  // Tips state
  const [tips, setTips] = useState([]);
  const [tipsLoading, setTipsLoading] = useState(false);
  const [tipsError, setTipsError] = useState(null);
  const [showTipsPanel, setShowTipsPanel] = useState(false);
  const [tipMapVisible, setTipMapVisible] = useState(false);
  const [activeTipMap, setActiveTipMap] = useState(null);
  const [tipStatusVisible, setTipStatusVisible] = useState(false);
  const [activeTipStatus, setActiveTipStatus] = useState(null);

  const isMounted = useRef(true);

  useEffect(() => {
    isMounted.current = true;
    fetchAlertDetails();
    return () => {
      isMounted.current = false;
    };
  }, [alertId]);

  const fetchAlertDetails = async () => {
    try {
      setLoading(true);
      const token = await getToken();
      if (!token) {
        navigation.navigate('Login');
        return;
      }
      const res = await fetch(`${API_BASE_URL}/alerts/${alertId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      const result = await res.json();
      if (result.success && isMounted.current) setAlert(result.data);
    } catch {
      Alert.alert('Error', 'Failed to fetch alert details');
    } finally {
      if (isMounted.current) setLoading(false);
    }
  };

  const fetchTips = async () => {
    setTipsLoading(true);
    setTipsError(null);
    try {
      const token = await getToken();
      const res = await fetch(GET_TIPS_URL(alertId), {
        headers: { Authorization: `Bearer ${token}` },
      });
      const result = await res.json();
      if (result.success) {
        setTips(result.data || []);
      } else {
        setTipsError(result.message || 'Failed to load tips');
      }
    } catch {
      setTipsError('Network error. Could not load tips.');
    } finally {
      setTipsLoading(false);
    }
  };

  const handleToggleTips = () => {
    if (!showTipsPanel) {
      setShowTipsPanel(true);
      fetchTips();
    } else {
      setShowTipsPanel(false);
    }
  };

  const handleTipUpdated = updatedTip => {
    setTips(prev => prev.map(t => (t._id === updatedTip._id ? updatedTip : t)));
  };

  const handleResolve = () => setShowResolveConfirmation(true);

  const executeResolve = async () => {
    try {
      setResolving(true);
      setShowResolveConfirmation(false);
      const token = await getToken();
      if (!token) {
        navigation.navigate('Login');
        return;
      }
      const typeMap = {
        found_safe: 'found_safe',
        false_alarm: 'false_alarm',
        other: 'other',
      };
      const notesMap = {
        found_safe: 'Child found safe',
        false_alarm: 'Alert was a false alarm',
        other: 'Resolved with other disposition',
      };
      const res = await fetch(RESOLVE_ALERT_URL(alertId), {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          type: typeMap[resolveType] || 'found_safe',
          notes: notesMap[resolveType] || '',
        }),
      });
      const result = await res.json();
      if (result.success && isMounted.current) {
        setAlert(result.data);
        Alert.alert('Success', 'Alert resolved successfully');
      } else {
        Alert.alert('Error', result.message || 'Failed to resolve alert');
      }
    } catch {
      Alert.alert('Error', 'Network error. Please try again.');
    } finally {
      if (isMounted.current) {
        setResolving(false);
        setResolveType(null);
      }
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={AMBER_PRIMARY} />
          <Text style={styles.loadingText}>Loading alert details...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!alert) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.emptyContainer}>
          <MaterialCommunityIcons
            name="alert-circle-outline"
            size={50}
            color="rgba(255,255,255,0.3)"
          />
          <Text style={styles.emptyText}>Alert not found</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <>
      <StatusBar barStyle="light-content" backgroundColor={BACKGROUND_DARK} />
      <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
        <View style={styles.detailsHeader}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <AntDesign name="arrowleft" size={24} color={TEXT_LIGHT} />
          </TouchableOpacity>
          <Text style={styles.detailsHeaderTitle}>Alert Details</Text>
          <View style={{ width: 24 }} />
        </View>
        <View style={styles.sirenBar}>
          <View style={styles.sirenStripe} />
          <View style={[styles.sirenStripe, styles.sirenStripeMiddle]} />
          <View style={styles.sirenStripe} />
        </View>

        <ScrollView
          style={styles.detailsContainer}
          showsVerticalScrollIndicator={false}
        >
          {/* Case ID */}
          <View style={styles.detailsCaseHeader}>
            <View style={styles.detailsBadge}>
              <MaterialCommunityIcons
                name="alert"
                size={14}
                color={TEXT_DARK}
              />
              <Text style={styles.detailsBadgeText}>AMBER ALERT</Text>
            </View>
            <Text style={styles.detailsCaseId}>{alert.caseId}</Text>
          </View>

          {/* Status Banner */}
          <View
            style={[
              styles.statusBanner,
              alert.status === 'active'
                ? styles.statusActive
                : styles.statusResolved,
            ]}
          >
            <MaterialCommunityIcons
              name={
                alert.status === 'active' ? 'alert-decagram' : 'check-circle'
              }
              size={20}
              color={TEXT_DARK}
            />
            <Text style={styles.statusBannerText}>
              {alert.status === 'active' ? 'ACTIVE ALERT' : 'RESOLVED'}
            </Text>
          </View>

          {/* Child Photo */}
          <TouchableOpacity
            style={styles.detailsPhotoSection}
            onPress={() => {
              setSelectedImage(alert.childPhoto);
              setImageModalVisible(true);
            }}
          >
            <Image
              source={{ uri: alert.childPhoto }}
              style={styles.detailsMainPhoto}
              resizeMode="cover"
            />
            <View style={styles.detailsPhotoOverlay}>
              <MaterialCommunityIcons
                name="magnify-plus"
                size={30}
                color={TEXT_LIGHT}
              />
            </View>
          </TouchableOpacity>

          {/* Child Information */}
          <View style={styles.detailsCard}>
            <Text style={styles.detailsCardTitle}>
              <Icon name="info-circle" size={18} color={AMBER_PRIMARY} /> Child
              Information
            </Text>
            <View style={styles.detailsInfoRow}>
              <Text style={styles.detailsLabel}>Name:</Text>
              <Text style={styles.detailsValue}>{alert.childName}</Text>
            </View>
            <View style={styles.detailsInfoRow}>
              <Text style={styles.detailsLabel}>Age:</Text>
              <Text style={styles.detailsValue}>{alert.age} years</Text>
            </View>
            <View style={styles.detailsInfoRow}>
              <Text style={styles.detailsLabel}>Gender:</Text>
              <Text style={styles.detailsValue}>{alert.gender}</Text>
            </View>
            <View style={styles.detailsInfoRow}>
              <Text style={styles.detailsLabel}>Priority:</Text>
              <View
                style={[
                  styles.priorityChip,
                  alert.priority === 'critical' && styles.priorityCritical,
                  alert.priority === 'high' && styles.priorityHigh,
                  alert.priority === 'medium' && styles.priorityMedium,
                  alert.priority === 'low' && styles.priorityLow,
                ]}
              >
                <Text style={styles.priorityChipText}>
                  {alert.priority?.toUpperCase()}
                </Text>
              </View>
            </View>
          </View>

          {/* Last Seen */}
          <View style={styles.detailsCard}>
            <Text style={styles.detailsCardTitle}>
              <Icon name="clock-o" size={18} color={AMBER_PRIMARY} /> Last Seen
            </Text>
            <View style={styles.detailsInfoRow}>
              <Text style={styles.detailsLabel}>Date:</Text>
              <Text style={styles.detailsValue}>
                {new Date(alert.lastSeenDate).toLocaleDateString()}
              </Text>
            </View>
            {alert.lastSeenTime && (
              <View style={styles.detailsInfoRow}>
                <Text style={styles.detailsLabel}>Time:</Text>
                <Text style={styles.detailsValue}>{alert.lastSeenTime}</Text>
              </View>
            )}
            <View style={styles.detailsInfoRow}>
              <Text style={styles.detailsLabel}>Location:</Text>
              <Text style={[styles.detailsValue, styles.detailsLocation]}>
                {alert.lastSeenLocation}
              </Text>
            </View>
          </View>

          {/* Physical Description */}
          <View style={styles.detailsCard}>
            <Text style={styles.detailsCardTitle}>
              <Icon name="user" size={18} color={AMBER_PRIMARY} /> Physical
              Description
            </Text>
            <View style={styles.detailsInfoRow}>
              <Text style={styles.detailsLabel}>Description:</Text>
              <Text style={styles.detailsValue}>{alert.description}</Text>
            </View>
            {alert.clothing && (
              <View style={styles.detailsInfoRow}>
                <Text style={styles.detailsLabel}>Clothing:</Text>
                <Text style={styles.detailsValue}>{alert.clothing}</Text>
              </View>
            )}
            {alert.distinguishingFeatures && (
              <View style={styles.detailsInfoRow}>
                <Text style={styles.detailsLabel}>Features:</Text>
                <Text style={styles.detailsValue}>
                  {alert.distinguishingFeatures}
                </Text>
              </View>
            )}
          </View>

          {/* Additional Images */}
          {alert.additionalImages && alert.additionalImages.length > 0 && (
            <View style={styles.detailsCard}>
              <Text style={styles.detailsCardTitle}>
                <MaterialCommunityIcons
                  name="image-multiple"
                  size={18}
                  color={AMBER_PRIMARY}
                />
                {' Additional Images'}
              </Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {alert.additionalImages.map((img, index) => (
                  <TouchableOpacity
                    key={index}
                    onPress={() => {
                      setSelectedImage(img);
                      setImageModalVisible(true);
                    }}
                    style={styles.detailsAdditionalImageWrapper}
                  >
                    <Image
                      source={{ uri: img }}
                      style={styles.detailsAdditionalImage}
                    />
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}

          {/* Contact */}
          <View style={styles.detailsCard}>
            <Text style={styles.detailsCardTitle}>
              <Icon name="phone" size={18} color={AMBER_PRIMARY} /> Contact
              Information
            </Text>
            <View style={styles.detailsInfoRow}>
              <Text style={styles.detailsLabel}>Contact:</Text>
              <Text style={styles.detailsValue}>{alert.contactInfo}</Text>
            </View>
            {alert.additionalInfo && (
              <View style={styles.detailsInfoRow}>
                <Text style={styles.detailsLabel}>Additional:</Text>
                <Text style={styles.detailsValue}>{alert.additionalInfo}</Text>
              </View>
            )}
          </View>

          {/* Issued By */}
          <View style={styles.detailsCard}>
            <Text style={styles.detailsCardTitle}>
              <MaterialCommunityIcons
                name="police-badge"
                size={18}
                color={AMBER_PRIMARY}
              />
              {' Issued By'}
            </Text>
            <View style={styles.detailsInfoRow}>
              <Text style={styles.detailsLabel}>Issued:</Text>
              <Text style={styles.detailsValue}>
                {new Date(alert.createdAt).toLocaleString()}
              </Text>
            </View>
          </View>

          {/* Resolution Info */}
          {alert.status === 'resolved' && alert.resolvedBy && (
            <View style={[styles.detailsCard, styles.resolvedCard]}>
              <Text style={styles.detailsCardTitle}>
                <MaterialCommunityIcons
                  name="check-circle"
                  size={18}
                  color={SUCCESS_GREEN}
                />
                {' Resolution Details'}
              </Text>
              <View style={styles.detailsInfoRow}>
                <Text style={styles.detailsLabel}>Type:</Text>
                <Text style={styles.detailsValue}>{alert.resolvedBy.type}</Text>
              </View>
              {alert.resolvedBy.notes && (
                <View style={styles.detailsInfoRow}>
                  <Text style={styles.detailsLabel}>Notes:</Text>
                  <Text style={styles.detailsValue}>
                    {alert.resolvedBy.notes}
                  </Text>
                </View>
              )}
              <View style={styles.detailsInfoRow}>
                <Text style={styles.detailsLabel}>Resolved:</Text>
                <Text style={styles.detailsValue}>
                  {new Date(alert.updatedAt).toLocaleString()}
                </Text>
              </View>
            </View>
          )}

          {/* ── Show Tips Button ── */}
          <TouchableOpacity
            style={styles.showTipsBtn}
            onPress={handleToggleTips}
          >
            <MaterialCommunityIcons
              name={showTipsPanel ? 'eye-off-outline' : 'eye-check-outline'}
              size={22}
              color={TEXT_DARK}
            />
            <Text style={styles.showTipsBtnText}>
              {showTipsPanel ? 'Hide Sighting Tips' : 'Show Sighting Tips'}
            </Text>
            {tips.length > 0 && (
              <View style={styles.tipCountBadge}>
                <Text style={styles.tipCountBadgeText}>{tips.length}</Text>
              </View>
            )}
          </TouchableOpacity>

          {/* ── Tips Panel ── */}
          {showTipsPanel && (
            <View style={styles.tipsPanel}>
              <View style={styles.tipsPanelHeader}>
                <Text style={styles.tipsPanelTitle}>Sighting Tips</Text>
                <TouchableOpacity
                  onPress={fetchTips}
                  disabled={tipsLoading}
                  style={{ padding: 4 }}
                >
                  <MaterialCommunityIcons
                    name="refresh"
                    size={20}
                    color={
                      tipsLoading ? 'rgba(255,255,255,0.3)' : AMBER_PRIMARY
                    }
                  />
                </TouchableOpacity>
              </View>

              {tipsLoading ? (
                <View style={styles.tipsLoadingBox}>
                  <ActivityIndicator size="large" color={AMBER_PRIMARY} />
                  <Text style={styles.tipsLoadingText}>Loading tips…</Text>
                </View>
              ) : tipsError ? (
                <View style={styles.tipsErrorBox}>
                  <MaterialCommunityIcons
                    name="alert-circle-outline"
                    size={36}
                    color="rgba(255,68,68,0.6)"
                  />
                  <Text style={styles.tipsErrorText}>{tipsError}</Text>
                  <TouchableOpacity
                    style={styles.tipsRetryBtn}
                    onPress={fetchTips}
                  >
                    <Text style={styles.tipsRetryBtnText}>Retry</Text>
                  </TouchableOpacity>
                </View>
              ) : tips.length === 0 ? (
                <View style={styles.tipsErrorBox}>
                  <MaterialCommunityIcons
                    name="eye-off-outline"
                    size={40}
                    color="rgba(255,255,255,0.2)"
                  />
                  <Text style={styles.tipsEmptyText}>
                    No sighting tips received yet.
                  </Text>
                </View>
              ) : (
                <>
                  <Text style={styles.tipsCountLabel}>
                    {tips.length} tip{tips.length !== 1 ? 's' : ''} received
                  </Text>
                  {tips.map(tip => (
                    <TipCard
                      key={tip._id}
                      tip={tip}
                      onViewMap={t => {
                        setActiveTipMap(t);
                        setTipMapVisible(true);
                      }}
                      onChangeStatus={t => {
                        setActiveTipStatus(t);
                        setTipStatusVisible(true);
                      }}
                      onViewImage={url => {
                        setSelectedImage(url);
                        setImageModalVisible(true);
                      }}
                    />
                  ))}
                </>
              )}
            </View>
          )}

          {/* Resolve Button */}
          {alert.status === 'active' && (
            <TouchableOpacity
              style={[
                styles.resolveAlertButton,
                resolving && styles.disabledButton,
              ]}
              onPress={handleResolve}
              disabled={resolving}
            >
              {resolving ? (
                <ActivityIndicator color={TEXT_DARK} />
              ) : (
                <>
                  <MaterialCommunityIcons
                    name="check-circle"
                    size={24}
                    color={TEXT_DARK}
                  />
                  <Text style={styles.resolveAlertButtonText}>
                    Mark as Resolved
                  </Text>
                </>
              )}
            </TouchableOpacity>
          )}

          <View style={{ height: 40 }} />
        </ScrollView>

        {/* Resolve Confirmation Modal */}
        <Modal
          visible={showResolveConfirmation}
          transparent
          animationType="fade"
          onRequestClose={() => setShowResolveConfirmation(false)}
        >
          <View style={styles.confirmModalOverlay}>
            <View style={styles.confirmModalContent}>
              <View style={styles.confirmModalHeader}>
                <MaterialCommunityIcons
                  name="alert-decagram"
                  size={40}
                  color={AMBER_PRIMARY}
                />
                <Text style={styles.confirmModalTitle}>Resolve Alert</Text>
              </View>
              <Text style={styles.confirmModalText}>
                How would you like to resolve this alert?
              </Text>
              {[
                {
                  key: 'found_safe',
                  label: 'Found Safe',
                  icon: 'check-circle',
                  bg: SUCCESS_GREEN,
                  ic: TEXT_DARK,
                },
                {
                  key: 'false_alarm',
                  label: 'False Alarm',
                  icon: 'alert',
                  bg: WARNING_YELLOW,
                  ic: TEXT_DARK,
                },
                {
                  key: 'other',
                  label: 'Other',
                  icon: 'dots-horizontal',
                  bg: POLICE_BLUE,
                  ic: TEXT_LIGHT,
                },
              ].map(o => (
                <TouchableOpacity
                  key={o.key}
                  style={styles.confirmOption}
                  onPress={() => {
                    setResolveType(o.key);
                    executeResolve();
                  }}
                >
                  <View
                    style={[
                      styles.confirmOptionIcon,
                      { backgroundColor: o.bg },
                    ]}
                  >
                    <MaterialCommunityIcons
                      name={o.icon}
                      size={20}
                      color={o.ic}
                    />
                  </View>
                  <Text style={styles.confirmOptionText}>{o.label}</Text>
                </TouchableOpacity>
              ))}
              <TouchableOpacity
                style={styles.confirmCancelButton}
                onPress={() => setShowResolveConfirmation(false)}
              >
                <Text style={styles.confirmCancelText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>

        {/* Image Preview */}
        <Modal
          visible={imageModalVisible}
          transparent
          onRequestClose={() => setImageModalVisible(false)}
        >
          <View style={styles.imagePreviewModal}>
            <TouchableOpacity
              style={styles.imagePreviewClose}
              onPress={() => setImageModalVisible(false)}
            >
              <AntDesign name="closecircle" size={30} color={TEXT_LIGHT} />
            </TouchableOpacity>
            {selectedImage && (
              <Image
                source={{ uri: selectedImage }}
                style={styles.imagePreview}
                resizeMode="contain"
              />
            )}
          </View>
        </Modal>

        {/* Tip Map Modal */}
        <TipMapModal
          visible={tipMapVisible}
          onClose={() => {
            setTipMapVisible(false);
            setActiveTipMap(null);
          }}
          tip={activeTipMap}
        />

        {/* Tip Status Modal */}
        <TipStatusModal
          visible={tipStatusVisible}
          onClose={() => {
            setTipStatusVisible(false);
            setActiveTipStatus(null);
          }}
          tip={activeTipStatus}
          onUpdate={handleTipUpdated}
        />
      </SafeAreaView>
    </>
  );
};

// ─── PoliceHome ───────────────────────────────────────────────────────────────
const PoliceHome = ({ navigation }) => {
  const [showAlertModal, setShowAlertModal] = useState(false);
  const [showImageModal, setShowImageModal] = useState(false);
  const [showMapModal, setShowMapModal] = useState(false);
  const [selectedImageType, setSelectedImageType] = useState(null);
  const [activeTab, setActiveTab] = useState('active');
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState(null);

  const isMounted = useRef(true);
  const notificationTimerRef = useRef(null);

  const [notification, setNotification] = useState({
    visible: false,
    message: '',
    type: 'info',
    showActions: false,
    onConfirm: null,
  });
  const [stats, setStats] = useState({
    activeAlerts: 0,
    resolvedToday: 0,
    totalReports: 0,
    criticalAlerts: 0,
  });
  const [alertForm, setAlertForm] = useState({
    childName: '',
    age: '',
    gender: '',
    lastSeenDate: new Date().toISOString().split('T')[0],
    lastSeenTime: new Date().toLocaleTimeString().slice(0, 5),
    lastSeenLocation: '',
    description: '',
    distinguishingFeatures: '',
    clothing: '',
    contactInfo: '',
    additionalInfo: '',
    priority: 'high',
  });
  const [childPhoto, setChildPhoto] = useState(null);
  const [additionalImages, setAdditionalImages] = useState([]);
  const [formErrors, setFormErrors] = useState({});

  const genderOptions = ['Male', 'Female', 'Other'];
  const priorityOptions = ['critical', 'high', 'medium', 'low'];

  useEffect(() => {
    isMounted.current = true;
    fetchDashboardStats();
    fetchMyAlerts();
    return () => {
      isMounted.current = false;
      if (notificationTimerRef.current)
        clearTimeout(notificationTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (isMounted.current) fetchMyAlerts();
  }, [activeTab]);

  const showNotification = useCallback(
    (message, type = 'info', showActions = false, onConfirm = null) => {
      if (!isMounted.current) return;
      if (notificationTimerRef.current)
        clearTimeout(notificationTimerRef.current);
      setNotification({ visible: true, message, type, showActions, onConfirm });
      if (!showActions)
        notificationTimerRef.current = setTimeout(() => {
          if (isMounted.current)
            setNotification({
              visible: false,
              message: '',
              type: 'info',
              showActions: false,
              onConfirm: null,
            });
        }, 3000);
    },
    [],
  );

  const hideNotification = useCallback(() => {
    if (notificationTimerRef.current)
      clearTimeout(notificationTimerRef.current);
    if (isMounted.current)
      setNotification({
        visible: false,
        message: '',
        type: 'info',
        showActions: false,
        onConfirm: null,
      });
  }, []);

  const fetchDashboardStats = async () => {
    try {
      const token = await getToken();
      if (!token) {
        showNotification('Please login again', 'error');
        navigation.navigate('Login');
        return;
      }
      const res = await fetch(DASHBOARD_STATS_URL, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      const result = await res.json();
      if (result.success && isMounted.current)
        setStats({
          activeAlerts: result.data?.stats?.activeAlerts || 0,
          resolvedToday: result.data?.stats?.resolvedToday || 0,
          totalReports: result.data?.stats?.totalAlerts || 0,
          criticalAlerts: result.data?.stats?.criticalAlerts || 0,
        });
    } catch {
      showNotification('Failed to fetch stats', 'error');
    }
  };

  const fetchMyAlerts = async () => {
    try {
      setLoading(true);
      const token = await getToken();
      if (!token) {
        showNotification('Please login again', 'error');
        navigation.navigate('Login');
        return;
      }

      const [activeRes, resolvedRes] = await Promise.all([
        fetch(`${GET_MY_ALERTS_URL}?status=active`, {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        }),
        fetch(`${GET_MY_ALERTS_URL}?status=resolved`, {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        }),
      ]);
      const [activeResult, resolvedResult] = await Promise.all([
        activeRes.json(),
        resolvedRes.json(),
      ]);

      if (isMounted.current) {
        setAlerts(
          activeTab === 'active'
            ? activeResult.data || []
            : resolvedResult.data || [],
        );
        const today = new Date().toDateString();
        const resolvedToday = (resolvedResult.data || []).filter(
          a => new Date(a.updatedAt).toDateString() === today,
        ).length;
        setStats(prev => ({
          activeAlerts: activeResult.data?.length || 0,
          resolvedToday,
          totalReports:
            (activeResult.data?.length || 0) +
            (resolvedResult.data?.length || 0),
          criticalAlerts: (activeResult.data || []).filter(
            a => a.priority === 'critical',
          ).length,
        }));
      }
    } catch {
      showNotification('Failed to fetch alerts', 'error');
    } finally {
      if (isMounted.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([fetchDashboardStats(), fetchMyAlerts()]);
  };

  const openImagePicker = useCallback(type => {
    setSelectedImageType(type);
    setShowImageModal(true);
  }, []);
  const closeImageModal = useCallback(() => {
    setShowImageModal(false);
    setTimeout(() => {
      if (isMounted.current) setSelectedImageType(null);
    }, 300);
  }, []);
  const openMapPicker = useCallback(() => setShowMapModal(true), []);
  const closeMapModal = useCallback(() => setShowMapModal(false), []);

  const handleMapLocationSelect = useCallback(() => {
    if (selectedLocation) {
      const str = `${selectedLocation.latitude.toFixed(
        6,
      )}, ${selectedLocation.longitude.toFixed(6)}`;
      const coords = {
        type: 'Point',
        coordinates: [selectedLocation.longitude, selectedLocation.latitude],
      };
      setAlertForm(p => ({
        ...p,
        lastSeenLocation: str,
        locationCoordinates: JSON.stringify(coords),
      }));
      if (formErrors.lastSeenLocation)
        setFormErrors(p => ({ ...p, lastSeenLocation: null }));
      closeMapModal();
      showNotification('Location selected successfully', 'success');
    } else {
      showNotification('Please select a location on the map', 'warning');
    }
  }, [selectedLocation, closeMapModal, formErrors, showNotification]);

  const openCamera = useCallback(() => {
    launchCamera(
      {
        mediaType: 'photo',
        maxHeight: 2000,
        maxWidth: 2000,
        quality: 1,
        saveToPhotos: true,
        includeBase64: false,
      },
      response => {
        if (
          !response.didCancel &&
          !response.error &&
          response.assets?.length > 0
        ) {
          const asset = response.assets[0];
          const src = {
            uri: asset.uri,
            fileName: asset.fileName || 'photo.jpg',
            type: asset.type || 'image/jpeg',
          };
          if (selectedImageType === 'child') {
            setChildPhoto(src);
            if (formErrors.childPhoto)
              setFormErrors(p => ({ ...p, childPhoto: null }));
          } else setAdditionalImages(p => [...p, src]);
        }
        closeImageModal();
      },
    );
  }, [selectedImageType, closeImageModal, formErrors]);

  const openGallery = useCallback(() => {
    launchImageLibrary(
      {
        mediaType: 'photo',
        maxHeight: 2000,
        maxWidth: 2000,
        quality: 1,
        selectionLimit: selectedImageType === 'additional' ? 5 : 1,
        includeBase64: false,
      },
      response => {
        if (
          !response.didCancel &&
          !response.error &&
          response.assets?.length > 0
        ) {
          if (selectedImageType === 'child') {
            const a = response.assets[0];
            const src = {
              uri: a.uri,
              fileName: a.fileName || 'photo.jpg',
              type: a.type || 'image/jpeg',
            };
            setChildPhoto(src);
            if (formErrors.childPhoto)
              setFormErrors(p => ({ ...p, childPhoto: null }));
          } else {
            setAdditionalImages(p => [
              ...p,
              ...response.assets.map(a => ({
                uri: a.uri,
                fileName: a.fileName || 'photo.jpg',
                type: a.type || 'image/jpeg',
              })),
            ]);
          }
        }
        closeImageModal();
      },
    );
  }, [selectedImageType, closeImageModal, formErrors]);

  const validateForm = () => {
    const e = {};
    if (!alertForm.childName.trim()) e.childName = 'Child name is required';
    if (!alertForm.age) e.age = 'Age is required';
    else if (parseInt(alertForm.age) > 17) e.age = 'Age must be less than 18';
    else if (parseInt(alertForm.age) < 0)
      e.age = 'Age must be a positive number';
    if (!alertForm.lastSeenLocation.trim())
      e.lastSeenLocation = 'Location is required';
    if (!alertForm.description.trim())
      e.description = 'Description is required';
    if (!alertForm.contactInfo.trim())
      e.contactInfo = 'Contact information is required';
    if (!childPhoto) e.childPhoto = 'Child photo is required';
    setFormErrors(e);
    return Object.keys(e).length === 0;
  };

  const createFormData = () => {
    const fd = new FormData();
    [
      'childName',
      'age',
      'lastSeenDate',
      'lastSeenTime',
      'lastSeenLocation',
      'description',
      'contactInfo',
      'priority',
    ].forEach(k => fd.append(k, alertForm[k]));
    fd.append('gender', alertForm.gender || 'Not specified');
    fd.append('distinguishingFeatures', alertForm.distinguishingFeatures || '');
    fd.append('clothing', alertForm.clothing || '');
    fd.append('additionalInfo', alertForm.additionalInfo || '');
    if (alertForm.locationCoordinates)
      fd.append('locationCoordinates', alertForm.locationCoordinates);
    if (childPhoto)
      fd.append('childPhoto', {
        uri: childPhoto.uri,
        type: childPhoto.type || 'image/jpeg',
        name: childPhoto.fileName || 'child_photo.jpg',
      });
    additionalImages.forEach((img, i) =>
      fd.append('additionalImages', {
        uri: img.uri,
        type: img.type || 'image/jpeg',
        name: img.fileName || `additional_${i}.jpg`,
      }),
    );
    return fd;
  };

  const handleCreateAlert = async () => {
    if (!validateForm()) {
      showNotification('Please fill all required fields correctly', 'warning');
      return;
    }
    try {
      setUploading(true);
      const token = await getToken();
      if (!token) {
        showNotification('Please login again', 'error');
        navigation.navigate('Login');
        return;
      }
      const res = await fetch(CREATE_ALERT_URL, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data',
        },
        body: createFormData(),
      });
      const result = await res.json();
      if (result.success) {
        setShowAlertModal(false);
        setTimeout(() => {
          if (isMounted.current) resetForm();
        }, 300);
        await fetchMyAlerts();
        await fetchDashboardStats();
        showNotification(
          `AMBER Alert #${result.data?.caseId || ''} issued successfully`,
          'success',
        );
      } else {
        showNotification(
          result.error || result.message || 'Failed to create alert',
          'error',
        );
      }
    } catch {
      showNotification('Network error. Please try again.', 'error');
    } finally {
      if (isMounted.current) setUploading(false);
    }
  };

  const resetForm = useCallback(() => {
    setAlertForm({
      childName: '',
      age: '',
      gender: '',
      lastSeenDate: new Date().toISOString().split('T')[0],
      lastSeenTime: new Date().toLocaleTimeString().slice(0, 5),
      lastSeenLocation: '',
      locationCoordinates: null,
      description: '',
      distinguishingFeatures: '',
      clothing: '',
      contactInfo: '',
      additionalInfo: '',
      priority: 'high',
    });
    setChildPhoto(null);
    setAdditionalImages([]);
    setSelectedLocation(null);
    setFormErrors({});
  }, []);

  const handleCloseModal = useCallback(() => {
    setShowAlertModal(false);
    setTimeout(() => {
      if (isMounted.current) resetForm();
    }, 300);
  }, [resetForm]);
  const updateFormField = useCallback(
    (field, value) => {
      setAlertForm(p => ({ ...p, [field]: value }));
      if (formErrors[field]) setFormErrors(p => ({ ...p, [field]: null }));
    },
    [formErrors],
  );

  const renderAlertCard = ({ item }) => {
    const imageUri = item.childPhoto?.uri || item.childPhoto;
    return (
      <TouchableOpacity
        style={styles.alertCard}
        onPress={() =>
          navigation.navigate('PoliceAlertDetails', { alertId: item._id })
        }
        activeOpacity={0.7}
      >
        <View style={styles.alertCardHeader}>
          <View style={styles.alertBadge}>
            <MaterialCommunityIcons name="alert" size={12} color={TEXT_DARK} />
            <Text style={styles.alertBadgeText}>AMBER ALERT</Text>
          </View>
          <Text style={styles.alertCaseId}>{item.caseId || 'N/A'}</Text>
        </View>
        <View style={styles.alertCardContent}>
          <View style={styles.alertImageContainer}>
            {imageUri ? (
              <Image source={{ uri: imageUri }} style={styles.alertImage} />
            ) : (
              <View style={styles.alertImagePlaceholder}>
                <Icon name="child" size={30} color={AMBER_PRIMARY} />
              </View>
            )}
          </View>
          <View style={styles.alertInfo}>
            <Text style={styles.alertName}>
              {item.childName || 'Unknown'}, {item.age || '?'}
            </Text>
            <Text style={styles.alertGender}>
              {item.gender || 'Not specified'}
            </Text>
            <View style={styles.alertLocationContainer}>
              <Icon name="map-marker" size={12} color={AMBER_PRIMARY} />
              <Text style={styles.alertLocation} numberOfLines={1}>
                {item.lastSeenLocation || 'Unknown location'}
              </Text>
            </View>
            <View style={styles.alertTimeContainer}>
              <Icon name="clock-o" size={12} color={TEXT_LIGHT} />
              <Text style={styles.alertTime}>
                {new Date(item.createdAt).toLocaleDateString()}
              </Text>
            </View>
            {item.priority === 'critical' && (
              <View style={styles.criticalBadge}>
                <Text style={styles.criticalText}>CRITICAL</Text>
              </View>
            )}
          </View>
        </View>
        <View style={styles.alertCardFooter}>
          <TouchableOpacity
            onPress={() =>
              navigation.navigate('PoliceAlertDetails', { alertId: item._id })
            }
            style={styles.alertActionButton}
          >
            <MaterialCommunityIcons name="eye" size={16} color={TEXT_LIGHT} />
            <Text style={styles.alertActionText}>View Details</Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <>
      <StatusBar barStyle="light-content" backgroundColor={BACKGROUND_DARK} />
      <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
        <Notification
          message={notification.message}
          type={notification.type}
          visible={notification.visible}
          onHide={hideNotification}
          showActions={notification.showActions}
          onConfirm={notification.onConfirm}
        />

        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Image
              source={require('../assets/careerlogo.jpg')}
              style={styles.headerLogo}
            />
            <View>
              <Text style={styles.headerTitle}>Police Dashboard</Text>
              <Text style={styles.headerSubtitle}>Law Enforcement</Text>
            </View>
          </View>
          <TouchableOpacity
            onPress={() => navigation.navigate('Profile')}
            style={styles.profileButton}
          >
            <MaterialCommunityIcons
              name="account-circle"
              size={32}
              color={TEXT_LIGHT}
            />
          </TouchableOpacity>
        </View>

        <View style={styles.sirenBar}>
          <View style={styles.sirenStripe} />
          <View style={[styles.sirenStripe, styles.sirenStripeMiddle]} />
          <View style={styles.sirenStripe} />
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[AMBER_PRIMARY]}
              tintColor={AMBER_PRIMARY}
              title="Refreshing..."
              titleColor={TEXT_LIGHT}
            />
          }
        >
          <View style={styles.statsContainer}>
            {[
              {
                icon: 'alert',
                color: AMBER_PRIMARY,
                num: stats.activeAlerts,
                label: 'Active Alerts',
              },
              {
                icon: 'check-circle',
                color: SUCCESS_GREEN,
                num: stats.resolvedToday,
                label: 'Resolved Today',
              },
              {
                icon: 'file-document',
                color: POLICE_BLUE,
                num: stats.totalReports,
                label: 'Total Alerts',
              },
            ].map(s => (
              <View key={s.label} style={styles.statCard}>
                <MaterialCommunityIcons
                  name={s.icon}
                  size={24}
                  color={s.color}
                />
                <Text style={styles.statNumber}>{s.num}</Text>
                <Text style={styles.statLabel}>{s.label}</Text>
              </View>
            ))}
          </View>

          {stats.criticalAlerts > 0 && (
            <View style={styles.criticalBanner}>
              <MaterialCommunityIcons
                name="alert-decagram"
                size={20}
                color={TEXT_DARK}
              />
              <Text style={styles.criticalBannerText}>
                {stats.criticalAlerts} CRITICAL{' '}
                {stats.criticalAlerts === 1 ? 'ALERT' : 'ALERTS'} ACTIVE
              </Text>
            </View>
          )}

          <TouchableOpacity
            style={styles.createAlertButton}
            onPress={() => setShowAlertModal(true)}
            activeOpacity={0.8}
          >
            <MaterialCommunityIcons
              name="alert-plus"
              size={24}
              color={TEXT_DARK}
            />
            <Text style={styles.createAlertButtonText}>
              Issue New AMBER Alert
            </Text>
          </TouchableOpacity>

          <View style={styles.tabContainer}>
            {['active', 'resolved'].map(tab => (
              <TouchableOpacity
                key={tab}
                style={[styles.tab, activeTab === tab && styles.activeTab]}
                onPress={() => setActiveTab(tab)}
              >
                <Text
                  style={[
                    styles.tabText,
                    activeTab === tab && styles.activeTabText,
                  ]}
                >
                  {tab.charAt(0).toUpperCase() + tab.slice(1)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.alertsContainer}>
            {loading ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={AMBER_PRIMARY} />
                <Text style={styles.loadingText}>Loading alerts...</Text>
              </View>
            ) : alerts.length === 0 ? (
              <View style={styles.emptyContainer}>
                <MaterialCommunityIcons
                  name="alert-circle-outline"
                  size={50}
                  color="rgba(255,255,255,0.3)"
                />
                <Text style={styles.emptyText}>
                  No {activeTab} alerts found
                </Text>
              </View>
            ) : (
              <FlatList
                data={alerts}
                renderItem={renderAlertCard}
                keyExtractor={item => item._id || Math.random().toString()}
                scrollEnabled={false}
              />
            )}
          </View>
        </ScrollView>

        <CreateAlertModal
          visible={showAlertModal}
          onClose={handleCloseModal}
          alertForm={alertForm}
          updateFormField={updateFormField}
          formErrors={formErrors}
          childPhoto={childPhoto}
          setChildPhoto={setChildPhoto}
          setFormErrors={setFormErrors}
          additionalImages={additionalImages}
          setAdditionalImages={setAdditionalImages}
          selectedLocation={selectedLocation}
          openImagePicker={openImagePicker}
          openMapPicker={openMapPicker}
          handleCreateAlert={handleCreateAlert}
          uploading={uploading}
          genderOptions={genderOptions}
          priorityOptions={priorityOptions}
        />
        <ImagePickerModal
          visible={showImageModal}
          selectedImageType={selectedImageType}
          onClose={closeImageModal}
          onCamera={openCamera}
          onGallery={openGallery}
        />
        <MapPickerModal
          visible={showMapModal}
          onClose={closeMapModal}
          onDone={handleMapLocationSelect}
          selectedLocation={selectedLocation}
          setSelectedLocation={setSelectedLocation}
        />
      </SafeAreaView>
    </>
  );
};

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BACKGROUND_DARK },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  headerLogo: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: AMBER_PRIMARY,
  },
  headerTitle: { fontSize: 18, fontWeight: '700', color: TEXT_LIGHT },
  headerSubtitle: { fontSize: 12, color: TEXT_LIGHT, opacity: 0.7 },
  profileButton: { padding: 5 },
  notificationContainer: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 50 : 20,
    left: 20,
    right: 20,
    zIndex: 1000,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  notificationText: {
    flex: 1,
    color: TEXT_LIGHT,
    fontSize: 14,
    fontWeight: '500',
    marginLeft: 10,
  },
  notificationClose: { padding: 5 },
  notificationContent: { flex: 1, marginLeft: 10 },
  notificationActions: { flexDirection: 'row', marginTop: 10, gap: 10 },
  notificationActionButton: {
    paddingVertical: 8,
    paddingHorizontal: 15,
    borderRadius: 8,
    minWidth: 80,
    alignItems: 'center',
  },
  notificationCancelButton: { backgroundColor: 'rgba(0,0,0,0.2)' },
  notificationConfirmButton: { backgroundColor: TEXT_DARK },
  notificationActionText: {
    color: TEXT_LIGHT,
    fontSize: 14,
    fontWeight: '500',
  },
  notificationConfirmText: {
    color: AMBER_PRIMARY,
    fontSize: 14,
    fontWeight: '700',
  },
  sirenBar: { flexDirection: 'row', height: 4 },
  sirenStripe: { flex: 1, height: '100%', backgroundColor: AMBER_PRIMARY },
  sirenStripeMiddle: { backgroundColor: POLICE_BLUE },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: 15,
    paddingVertical: 20,
    gap: 10,
  },
  statCard: {
    flex: 1,
    backgroundColor: CARD_BACKGROUND,
    borderRadius: 12,
    padding: 15,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,143,0,0.2)',
  },
  statNumber: {
    fontSize: 24,
    fontWeight: '800',
    color: TEXT_LIGHT,
    marginTop: 8,
  },
  statLabel: {
    fontSize: 11,
    color: TEXT_LIGHT,
    opacity: 0.7,
    textAlign: 'center',
  },
  createAlertButton: {
    backgroundColor: AMBER_PRIMARY,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginHorizontal: 20,
    marginBottom: 20,
    paddingVertical: 15,
    borderRadius: 12,
    elevation: 5,
  },
  createAlertButtonText: { fontSize: 16, fontWeight: '700', color: TEXT_DARK },
  tabContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    marginBottom: 15,
    gap: 10,
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  activeTab: { backgroundColor: AMBER_PRIMARY },
  tabText: { fontSize: 13, color: TEXT_LIGHT, opacity: 0.7 },
  activeTabText: { color: TEXT_DARK, opacity: 1, fontWeight: '600' },
  alertsContainer: { paddingHorizontal: 20, paddingBottom: 20 },
  alertCard: {
    backgroundColor: CARD_BACKGROUND,
    borderRadius: 16,
    padding: 15,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: 'rgba(255,143,0,0.2)',
  },
  alertCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  alertBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: AMBER_PRIMARY,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  alertBadgeText: { fontSize: 10, fontWeight: '700', color: TEXT_DARK },
  alertCaseId: { fontSize: 11, color: TEXT_LIGHT, opacity: 0.6 },
  alertCardContent: { flexDirection: 'row', gap: 15 },
  alertImageContainer: {
    width: 80,
    height: 80,
    borderRadius: 12,
    overflow: 'hidden',
  },
  alertImage: { width: '100%', height: '100%' },
  alertImagePlaceholder: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255,143,0,0.2)',
  },
  alertInfo: { flex: 1, gap: 5 },
  alertName: { fontSize: 16, fontWeight: '700', color: TEXT_LIGHT },
  alertGender: { fontSize: 12, color: TEXT_LIGHT, opacity: 0.7 },
  alertLocationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  alertLocation: { fontSize: 12, color: TEXT_LIGHT, flex: 1 },
  alertTimeContainer: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  alertTime: { fontSize: 11, color: TEXT_LIGHT, opacity: 0.6 },
  criticalBadge: {
    position: 'absolute',
    top: 0,
    right: 0,
    backgroundColor: ERROR_RED,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  criticalText: { color: TEXT_LIGHT, fontSize: 8, fontWeight: '800' },
  alertCardFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 15,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.1)',
  },
  alertActionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  alertActionText: { fontSize: 11, color: TEXT_LIGHT },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  emptyText: { fontSize: 14, color: TEXT_LIGHT, opacity: 0.5, marginTop: 10 },
  criticalBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: ERROR_RED,
    paddingVertical: 8,
    paddingHorizontal: 20,
    marginHorizontal: 20,
    marginBottom: 10,
    borderRadius: 8,
  },
  criticalBannerText: {
    color: TEXT_DARK,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  loadingText: { color: TEXT_LIGHT, marginTop: 10, fontSize: 14 },
  // Modal
  modalContainer: { flex: 1, backgroundColor: BACKGROUND_DARK },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,143,0,0.3)',
  },
  modalHeaderTitle: { fontSize: 18, fontWeight: '700', color: TEXT_LIGHT },
  modalBody: { flex: 1, padding: 20 },
  scrollContent: { paddingBottom: 40 },
  modalSection: { marginBottom: 25 },
  modalSectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: AMBER_PRIMARY,
    marginBottom: 12,
  },
  photoUploadBox: {
    width: '100%',
    height: 200,
    backgroundColor: INPUT_BACKGROUND,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: INPUT_BORDER,
    borderStyle: 'dashed',
    overflow: 'hidden',
    position: 'relative',
  },
  photoUploadPlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
  },
  photoUploadText: { fontSize: 14, color: TEXT_LIGHT, opacity: 0.7 },
  uploadedPhoto: { width: '100%', height: '100%' },
  removePhotoButton: { position: 'absolute', top: 10, right: 10 },
  formRow: { flexDirection: 'row', marginBottom: 12 },
  formInput: { flex: 1, marginBottom: 12 },
  inputLabel: {
    fontSize: 12,
    color: TEXT_LIGHT,
    marginBottom: 5,
    opacity: 0.8,
  },
  textInput: {
    backgroundColor: INPUT_BACKGROUND,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: TEXT_LIGHT,
    fontSize: 14,
    borderWidth: 1,
    borderColor: INPUT_BORDER,
  },
  textArea: { height: 80, textAlignVertical: 'top' },
  inputError: { borderColor: ERROR_RED, borderWidth: 2 },
  errorText: { color: ERROR_RED, fontSize: 11, marginTop: 4 },
  locationInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  locationInput: { flex: 1 },
  mapButton: {
    width: 50,
    height: 50,
    backgroundColor: 'rgba(255,143,0,0.1)',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: AMBER_PRIMARY,
  },
  coordinatesText: { fontSize: 11, color: AMBER_PRIMARY, marginTop: 5 },
  genderContainer: { flexDirection: 'row', gap: 10 },
  genderButton: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    backgroundColor: INPUT_BACKGROUND,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: INPUT_BORDER,
  },
  genderButtonSelected: {
    backgroundColor: AMBER_PRIMARY,
    borderColor: AMBER_PRIMARY,
  },
  genderButtonText: { fontSize: 14, color: TEXT_LIGHT },
  genderButtonTextSelected: { color: TEXT_DARK, fontWeight: '600' },
  priorityContainer: { flexDirection: 'row', gap: 5 },
  priorityButton: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    backgroundColor: INPUT_BACKGROUND,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: INPUT_BORDER,
  },
  priorityButtonSelected: {
    backgroundColor: AMBER_PRIMARY,
    borderColor: AMBER_PRIMARY,
  },
  priorityButtonText: { fontSize: 10, color: TEXT_LIGHT },
  priorityButtonTextSelected: { color: TEXT_DARK, fontWeight: '700' },
  additionalImagesContainer: { flexDirection: 'row', marginVertical: 10 },
  addImageButton: {
    width: 80,
    height: 80,
    backgroundColor: INPUT_BACKGROUND,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: INPUT_BORDER,
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  addImageText: { fontSize: 10, color: AMBER_PRIMARY, marginTop: 4 },
  additionalImageWrapper: {
    width: 80,
    height: 80,
    marginRight: 10,
    position: 'relative',
  },
  additionalImage: { width: '100%', height: '100%', borderRadius: 8 },
  removeAdditionalImage: { position: 'absolute', top: -5, right: -5 },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 20,
    marginBottom: 30,
  },
  modalActionButton: {
    flex: 1,
    paddingVertical: 15,
    borderRadius: 12,
    alignItems: 'center',
  },
  cancelButton: { backgroundColor: 'rgba(255,255,255,0.1)' },
  cancelButtonText: { fontSize: 16, color: TEXT_LIGHT },
  createButton: { backgroundColor: AMBER_PRIMARY },
  createButtonText: { fontSize: 16, fontWeight: '700', color: TEXT_DARK },
  disabledButton: { opacity: 0.5 },
  // ImagePickerModal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: BACKGROUND_DARK,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: AMBER_PRIMARY,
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
    backgroundColor: 'rgba(74,144,226,0.1)',
    padding: 15,
    borderRadius: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: INPUT_BORDER,
  },
  modalButtonText: { fontSize: 16, color: TEXT_LIGHT, fontWeight: '500' },
  modalCancelButton: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderColor: 'rgba(255,255,255,0.1)',
  },
  modalCancelText: {
    color: TEXT_LIGHT,
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
    flex: 1,
  },
  // MapModal
  mapModalContainer: { flex: 1, backgroundColor: BACKGROUND_DARK },
  mapModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,143,0,0.3)',
  },
  mapModalTitle: { fontSize: 18, fontWeight: '700', color: TEXT_LIGHT },
  mapModalDone: { fontSize: 16, color: AMBER_PRIMARY, fontWeight: '600' },
  mapLoadingContainer: {
    flex: 1,
    backgroundColor: BACKGROUND_DARK,
    justifyContent: 'center',
    alignItems: 'center',
  },
  mapLoadingText: { color: TEXT_LIGHT, marginTop: 10, fontSize: 16 },
  mapErrorBox: { marginTop: 20, alignItems: 'center' },
  mapErrorBoxText: {
    color: ERROR_RED,
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 10,
  },
  mapRetryButton: {
    backgroundColor: AMBER_PRIMARY,
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 5,
  },
  mapRetryText: { color: TEXT_DARK, fontWeight: '600' },
  mapErrorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,68,68,0.1)',
    paddingHorizontal: 15,
    paddingVertical: 8,
    gap: 8,
  },
  mapErrorBannerText: { color: TEXT_LIGHT, fontSize: 12, flex: 1 },
  mapRetryInline: { color: AMBER_PRIMARY, fontSize: 12, fontWeight: '600' },
  map: { flex: 1 },
  selectedLocationInfo: {
    position: 'absolute',
    bottom: 20,
    left: 20,
    right: 20,
    backgroundColor: 'rgba(0,0,0,0.85)',
    padding: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: AMBER_PRIMARY,
  },
  selectedLocationText: {
    color: TEXT_LIGHT,
    fontSize: 13,
    textAlign: 'center',
  },
  mapInstructionBanner: {
    position: 'absolute',
    bottom: 20,
    left: 20,
    right: 20,
    backgroundColor: 'rgba(0,0,0,0.65)',
    padding: 12,
    borderRadius: 10,
  },
  mapInstructionText: { color: TEXT_LIGHT, fontSize: 13, textAlign: 'center' },
  // Alert Details
  detailsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  detailsHeaderTitle: { fontSize: 18, fontWeight: '700', color: TEXT_LIGHT },
  detailsContainer: { flex: 1, padding: 20 },
  detailsCaseHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  detailsBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: AMBER_PRIMARY,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    gap: 4,
  },
  detailsBadgeText: { fontSize: 12, fontWeight: '700', color: TEXT_DARK },
  detailsCaseId: { fontSize: 12, color: TEXT_LIGHT, opacity: 0.6 },
  statusBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 8,
    marginBottom: 20,
  },
  statusActive: { backgroundColor: AMBER_PRIMARY },
  statusResolved: { backgroundColor: SUCCESS_GREEN },
  statusBannerText: { fontSize: 14, fontWeight: '800', color: TEXT_DARK },
  detailsPhotoSection: {
    width: '100%',
    height: 200,
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 20,
    position: 'relative',
  },
  detailsMainPhoto: { width: '100%', height: '100%' },
  detailsPhotoOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.3)',
    justifyContent: 'center',
    alignItems: 'center',
    opacity: 0,
  },
  detailsCard: {
    backgroundColor: CARD_BACKGROUND,
    borderRadius: 12,
    padding: 15,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: 'rgba(255,143,0,0.2)',
  },
  detailsCardTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: AMBER_PRIMARY,
    marginBottom: 10,
  },
  detailsInfoRow: { flexDirection: 'row', marginBottom: 8 },
  detailsLabel: { width: 100, fontSize: 13, color: TEXT_LIGHT, opacity: 0.7 },
  detailsValue: { flex: 1, fontSize: 13, color: TEXT_LIGHT },
  detailsLocation: { color: AMBER_PRIMARY },
  priorityChip: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    alignSelf: 'flex-start',
  },
  priorityCritical: { backgroundColor: ERROR_RED },
  priorityHigh: { backgroundColor: AMBER_PRIMARY },
  priorityMedium: { backgroundColor: WARNING_YELLOW },
  priorityLow: { backgroundColor: SUCCESS_GREEN },
  priorityChipText: { fontSize: 10, fontWeight: '700', color: TEXT_DARK },
  detailsAdditionalImageWrapper: {
    width: 80,
    height: 80,
    marginRight: 10,
    borderRadius: 8,
    overflow: 'hidden',
  },
  detailsAdditionalImage: { width: '100%', height: '100%' },
  resolvedCard: { borderColor: SUCCESS_GREEN },
  resolveAlertButton: {
    backgroundColor: SUCCESS_GREEN,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 15,
    borderRadius: 12,
    marginTop: 10,
    marginBottom: 10,
  },
  resolveAlertButtonText: { fontSize: 16, fontWeight: '700', color: TEXT_DARK },
  imagePreviewModal: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.95)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  imagePreviewClose: { position: 'absolute', top: 50, right: 20, zIndex: 10 },
  imagePreview: { width, height: height * 0.8 },
  confirmModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.8)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  confirmModalContent: {
    backgroundColor: BACKGROUND_DARK,
    borderRadius: 20,
    padding: 25,
    width: width * 0.85,
    borderWidth: 2,
    borderColor: AMBER_PRIMARY,
  },
  confirmModalHeader: { alignItems: 'center', marginBottom: 20 },
  confirmModalTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: TEXT_LIGHT,
    marginTop: 10,
  },
  confirmModalText: {
    fontSize: 16,
    color: TEXT_LIGHT,
    opacity: 0.8,
    textAlign: 'center',
    marginBottom: 20,
  },
  confirmOption: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 12,
    padding: 15,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,143,0,0.3)',
  },
  confirmOptionIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  confirmOptionText: {
    fontSize: 16,
    color: TEXT_LIGHT,
    fontWeight: '500',
    flex: 1,
  },
  confirmCancelButton: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 12,
    padding: 15,
    marginTop: 10,
    alignItems: 'center',
  },
  confirmCancelText: { fontSize: 16, color: TEXT_LIGHT, fontWeight: '600' },
  currentStatusTag: { fontSize: 11, fontWeight: '700' },
  // ── Tips ──
  showTipsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: POLICE_BLUE,
    paddingVertical: 14,
    borderRadius: 12,
    marginTop: 10,
    marginBottom: 6,
  },
  showTipsBtnText: { fontSize: 15, fontWeight: '700', color: TEXT_DARK },
  tipCountBadge: {
    backgroundColor: 'rgba(0,0,0,0.25)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  tipCountBadgeText: { color: TEXT_LIGHT, fontSize: 12, fontWeight: '800' },
  tipsPanel: {
    backgroundColor: 'rgba(74,144,226,0.06)',
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: 'rgba(74,144,226,0.25)',
  },
  tipsPanelHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  tipsPanelTitle: { color: TEXT_LIGHT, fontSize: 15, fontWeight: '700' },
  tipsCountLabel: {
    color: 'rgba(255,255,255,0.45)',
    fontSize: 12,
    marginBottom: 10,
  },
  tipsLoadingBox: { alignItems: 'center', paddingVertical: 30, gap: 12 },
  tipsLoadingText: { color: TEXT_LIGHT, fontSize: 13, opacity: 0.6 },
  tipsErrorBox: { alignItems: 'center', paddingVertical: 30, gap: 12 },
  tipsErrorText: { color: '#FF8888', fontSize: 13, textAlign: 'center' },
  tipsEmptyText: {
    color: 'rgba(255,255,255,0.35)',
    fontSize: 13,
    textAlign: 'center',
  },
  tipsRetryBtn: {
    borderWidth: 1,
    borderColor: AMBER_PRIMARY,
    paddingHorizontal: 18,
    paddingVertical: 7,
    borderRadius: 18,
  },
  tipsRetryBtnText: { color: AMBER_PRIMARY, fontWeight: '600', fontSize: 12 },
  // Tip Card
  tipCard: {
    backgroundColor: CARD_BACKGROUND,
    borderRadius: 12,
    padding: 13,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(74,144,226,0.2)',
  },
  tipCardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  tipCardReporter: { color: TEXT_LIGHT, fontSize: 13, fontWeight: '600' },
  tipCardPhone: { color: 'rgba(255,255,255,0.45)', fontSize: 11, marginTop: 2 },
  tipStatusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 10,
  },
  tipStatusText: { fontSize: 11, fontWeight: '700' },
  tipDetailRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
    marginBottom: 9,
    backgroundColor: 'rgba(255,255,255,0.03)',
    padding: 9,
    borderRadius: 8,
  },
  tipDetailIconWrap: {
    width: 22,
    height: 22,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 1,
  },
  tipDetailLabel: {
    color: 'rgba(255,255,255,0.4)',
    fontSize: 10,
    marginBottom: 2,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  tipDetailValue: {
    color: TEXT_LIGHT,
    fontSize: 13,
    lineHeight: 18,
    opacity: 0.9,
  },
  tipThumb: {
    width: 66,
    height: 66,
    borderRadius: 8,
    marginRight: 8,
    borderWidth: 1,
    borderColor: 'rgba(74,144,226,0.4)',
  },
  tipActionRow: { flexDirection: 'row', gap: 8, marginTop: 10 },
  tipActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(74,144,226,0.4)',
    backgroundColor: 'rgba(74,144,226,0.08)',
  },
  tipActionBtnText: { fontSize: 12, fontWeight: '600' },
  // Tip Status Modal
  tipStatusModalInfo: {
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: 8,
    padding: 10,
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  tipStatusModalLabel: {
    color: 'rgba(255,255,255,0.45)',
    fontSize: 11,
    width: 70,
  },
  tipStatusModalValue: { color: TEXT_LIGHT, fontSize: 13, flex: 1 },
});

export default PoliceHome;
export { PoliceAlertDetails };
