import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  SafeAreaView,
  Dimensions,
  ScrollView,
  Share,
  Linking,
  Alert,
  Modal,
  TextInput,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Keyboard,
  PermissionsAndroid,
} from 'react-native';
import Icon from 'react-native-vector-icons/FontAwesome';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import AntDesign from 'react-native-vector-icons/AntDesign';
import Geolocation from 'react-native-geolocation-service';
import { launchCamera, launchImageLibrary } from 'react-native-image-picker';
import MapView, { Marker } from 'react-native-maps';
import { apiUrl } from '../utils/tools';
import AsyncStorage from '@react-native-async-storage/async-storage';

const { width, height } = Dimensions.get('window');

const AMBER_PRIMARY = '#FF8F00';
const POLICE_BLUE = '#4A90E2';
const BACKGROUND_DARK = '#1A1A2E';
const TEXT_LIGHT = '#FFFFFF';
const TEXT_DARK = '#16213E';
const CARD_BACKGROUND = 'rgba(255, 255, 255, 0.05)';
const INPUT_BACKGROUND = 'rgba(255, 255, 255, 0.08)';
const INPUT_BORDER = 'rgba(255, 143, 0, 0.3)';
const SUCCESS_GREEN = '#4CAF50';
const DANGER_RED = '#FF4444';

const TIP_STATUS_COLOR = {
  new: { bg: 'rgba(255,143,0,0.15)', text: AMBER_PRIMARY, label: 'Pending' },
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
    text: DANGER_RED,
    label: 'Dismissed',
  },
};

const formatDate = dateStr => {
  if (!dateStr) return 'N/A';
  return new Date(dateStr).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
};
const formatTime = dateStr => {
  if (!dateStr) return 'N/A';
  return new Date(dateStr).toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
  });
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

const normalizeAlert = data => {
  const coords = data.locationCoordinates?.coordinates;
  return {
    id: data._id,
    childName: data.childName,
    age: data.age,
    gender: data.gender,
    height: data.height || 'N/A',
    weight: data.weight || 'N/A',
    hairColor: data.hairColor || 'N/A',
    eyeColor: data.eyeColor || 'N/A',
    lastSeenDate: formatDate(data.lastSeenDate),
    lastSeenTime: formatTime(data.lastSeenDate),
    location: data.lastSeenLocation || 'N/A',
    description: data.description,
    clothing: data.clothing || 'N/A',
    distinguishingFeatures: data.distinguishingFeatures || 'N/A',
    image: data.childPhoto,
    caseId: data.caseId,
    status: data.status,
    risk: (data.priority || 'high').toUpperCase(),
    issuedBy: data.issuedBy
      ? `${data.issuedBy.name} — Badge #${data.issuedBy.badgeNumber} (${data.issuedBy.policeStation})`
      : 'N/A',
    issuedDate: formatDate(data.createdAt),
    contactNumber: data.contactInfo || '',
    coordinates: coords ? { latitude: coords[1], longitude: coords[0] } : null,
    additionalImages: data.additionalImages || [],
  };
};

const getToken = async () => {
  try {
    const raw = await AsyncStorage.getItem('user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const requestLocationPermission = async () => {
  if (Platform.OS === 'ios') {
    const auth = await Geolocation.requestAuthorization('whenInUse');
    return auth === 'granted';
  }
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
  return granted === PermissionsAndroid.RESULTS.GRANTED;
};

const AlertDetails = ({ navigation, route }) => {
  const { alertId, alert: routeAlertData } = route.params || {};

  const [alertData, setAlertData] = useState(
    routeAlertData ? normalizeAlert(routeAlertData) : null,
  );
  const [loading, setLoading] = useState(!routeAlertData);

  const [myTips, setMyTips] = useState([]);
  const [tipsLoading, setTipsLoading] = useState(false);
  const [tipsError, setTipsError] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  // ── Derived: has the user already reported at least once?
  const hasReported = myTips.length > 0;

  const [activeTab, setActiveTab] = useState('info');

  const [userLocation, setUserLocation] = useState(null);
  const [mapRegion, setMapRegion] = useState(null);
  const [mapReady, setMapReady] = useState(false);
  const [locLoading, setLocLoading] = useState(false);
  const [locError, setLocError] = useState(null);

  const [showViewMapModal, setShowViewMapModal] = useState(false);
  const [showSelectMapModal, setShowSelectMapModal] = useState(false);
  const [selectedMapCoord, setSelectedMapCoord] = useState(null);

  const [showReportModal, setShowReportModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const getLocalDateTime = () => {
    const now = new Date();

    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');

    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');

    return `${year}-${month}-${day}T${hours}:${minutes}`;
  };

  const [reportForm, setReportForm] = useState({
    seenLocation: '',
    seenTime: getLocalDateTime(),
    description: '',
    contactNumber: '',
    additionalInfo: '',
    latitude: null,
    longitude: null,
  });

  console.log(getLocalDateTime(), 'local time');
  const [sightingImages, setSightingImages] = useState([]);

  const [selectedImage, setSelectedImage] = useState(null);
  const [showImageModal, setShowImageModal] = useState(false);
  const [showImagePickerModal, setShowImagePickerModal] = useState(false);

  // ── Fetch alert ──────────────────────────────────────────────────────────
  useEffect(() => {
    if (alertData || !alertId) {
      setLoading(false);
      return;
    }
    (async () => {
      try {
        const res = await fetch(`${apiUrl}/public/alerts/${alertId}`);
        const json = await res.json();
        if (json.success && json.data) setAlertData(normalizeAlert(json.data));
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    })();
  }, [alertId]);

  useEffect(() => {
    if (alertData?.id) fetchMyTips();
  }, [alertData?.id]);

  // ── Fetch tips (filtered to current user) ────────────────────────────────
  const fetchMyTips = async () => {
    setTipsLoading(true);
    setTipsError(null);
    try {
      const user = await getToken();
      const userToken = user?.token;
      const userId = user?._id;

      const res = await fetch(`${apiUrl}/police/alerts/${alertData.id}/tips`, {
        headers: { Authorization: `Bearer ${userToken}` },
      });
      const json = await res.json();

      if (json.success) {
        const mine = (json.data || []).filter(tip => {
          const reporterId = tip.reportedBy?._id || tip.reportedBy;
          return reporterId?.toString() === userId?.toString();
        });
        setMyTips(mine);
      } else {
        setTipsError(json.message || 'Failed to load tips');
      }
    } catch (e) {
      console.error(e);
      setTipsError('Network error. Could not load your tips.');
    } finally {
      setTipsLoading(false);
    }
  };

  // ── Delete tip ───────────────────────────────────────────────────────────
  const handleDeleteTip = tip => {
    if (tip.status !== 'new') {
      Alert.alert(
        'Cannot Delete',
        'This report has already been reviewed and cannot be deleted.',
      );
      return;
    }
    Alert.alert(
      'Delete Report',
      'Are you sure you want to delete this sighting report? This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => confirmDeleteTip(tip._id),
        },
      ],
    );
  };

  const confirmDeleteTip = async tipId => {
    setDeletingId(tipId);
    try {
      const user = await getToken();
      const res = await fetch(`${apiUrl}/public/my-reports/${tipId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${user?.token}` },
      });
      const json = await res.json();
      if (json.success) {
        setMyTips(prev => prev.filter(t => t._id !== tipId));
        Alert.alert('Deleted', 'Your report has been deleted successfully.');
      } else {
        Alert.alert('Failed', json.message || 'Could not delete the report.');
      }
    } catch (e) {
      console.error(e);
      Alert.alert('Error', 'Network error. Please try again.');
    } finally {
      setDeletingId(null);
    }
  };

  // ── Location / Map ───────────────────────────────────────────────────────
  const getGPSLocation = useCallback(mode => {
    setLocLoading(true);
    setLocError(null);
    Geolocation.getCurrentPosition(
      position => {
        const { latitude, longitude } = position.coords;
        setUserLocation({ latitude, longitude });
        setMapRegion({
          latitude,
          longitude,
          latitudeDelta: 0.0922,
          longitudeDelta: 0.0421,
        });
        setLocLoading(false);
        if (mode === 'view') setShowViewMapModal(true);
        if (mode === 'select') setShowSelectMapModal(true);
        if (mode === 'form')
          setReportForm(p => ({
            ...p,
            seenLocation: `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`,
            latitude,
            longitude,
          }));
      },
      error => {
        let msg = 'Unable to get your location';
        if (error.code === 1) msg = 'Location permission denied';
        else if (error.code === 2) msg = 'Location unavailable (GPS offline)';
        else if (error.code === 3) msg = 'Location request timed out';
        setLocError(msg);
        setLocLoading(false);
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
  }, []);

  const requestAndGetLocation = useCallback(
    async mode => {
      try {
        const granted = await requestLocationPermission();
        if (granted) getGPSLocation(mode);
        else setLocError('Location permission denied');
      } catch (err) {
        setLocError(err.message);
      }
    },
    [getGPSLocation],
  );

  const handleMapPress = () => {
    if (!alertData?.coordinates) {
      Alert.alert(
        'Location Unavailable',
        'No coordinates available for this alert.',
      );
      return;
    }
    mapRegion ? setShowViewMapModal(true) : requestAndGetLocation('view');
  };

  const handleUseCurrentLocation = () => requestAndGetLocation('form');
  const handleSelectOnMap = () => {
    setShowReportModal(false);
    mapRegion ? setShowSelectMapModal(true) : requestAndGetLocation('select');
  };

  const handleMapTap = async event => {
    const { latitude, longitude } = event.nativeEvent.coordinate;
    setSelectedMapCoord({ latitude, longitude });
    let address = `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`,
        { headers: { 'User-Agent': 'AmberAlertApp/1.0' } },
      );
      const json = await res.json();
      if (json.display_name) address = json.display_name;
    } catch (_) {}
    setReportForm(p => ({ ...p, latitude, longitude, seenLocation: address }));
    setShowSelectMapModal(false);
    setTimeout(() => setShowReportModal(true), 350);
  };

  // ── Share / Call ─────────────────────────────────────────────────────────
  const handleShare = async () => {
    try {
      await Share.share({
        message: `AMBER ALERT: ${alertData.childName}, Age ${alertData.age}, Last seen: ${alertData.location}. If seen, call ${alertData.contactNumber} immediately.`,
      });
    } catch (e) {
      console.log(e);
    }
  };

  const handleCall = () => {
    if (!alertData?.contactNumber) {
      Alert.alert('No Contact', 'No contact number available for this alert.');
      return;
    }
    Linking.openURL(`tel:${alertData.contactNumber}`);
  };

  // ── Report form ──────────────────────────────────────────────────────────
  const openReportModal = () => {
    setReportForm({
      seenLocation: '',
      seenTime: getLocalDateTime(),
      description: '',
      contactNumber: '',
      additionalInfo: '',
      latitude: null,
      longitude: null,
    });
    setSightingImages([]);
    setLocError(null);
    setShowReportModal(true);
  };

  const openCamera = () => {
    launchCamera(
      { mediaType: 'photo', maxHeight: 2000, maxWidth: 2000, quality: 1 },
      response => {
        setShowImagePickerModal(false);
        if (!response.didCancel && !response.errorCode && response.assets?.[0])
          setSightingImages(p => [...p, { uri: response.assets[0].uri }]);
      },
    );
  };

  const openGallery = () => {
    launchImageLibrary(
      {
        mediaType: 'photo',
        maxHeight: 2000,
        maxWidth: 2000,
        quality: 1,
        selectionLimit: 5,
      },
      response => {
        setShowImagePickerModal(false);
        if (!response.didCancel && !response.errorCode && response.assets)
          setSightingImages(p => [
            ...p,
            ...response.assets.map(a => ({ uri: a.uri })),
          ]);
      },
    );
  };

  const handleSubmitReport = async () => {
    Keyboard.dismiss();
    if (!reportForm.seenLocation.trim()) {
      Alert.alert(
        'Missing Location',
        'Please provide the location where you saw the child.',
      );
      return;
    }
    if (!reportForm.description.trim()) {
      Alert.alert('Missing Description', 'Please describe what you saw.');
      return;
    }
    if (!reportForm.contactNumber.trim()) {
      Alert.alert(
        'Contact Required',
        'Please provide your contact number so law enforcement can reach you.',
      );
      return;
    }
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('alertId', alertData.id);
      formData.append('seenLocation', reportForm.seenLocation);
      formData.append('description', reportForm.description);
      formData.append('contactNumber', reportForm.contactNumber);
      if (reportForm.seenTime) formData.append('seenTime', reportForm.seenTime);
      if (reportForm.additionalInfo)
        formData.append('additionalInfo', reportForm.additionalInfo);
      if (reportForm.latitude != null)
        formData.append('latitude', String(reportForm.latitude));
      if (reportForm.longitude != null)
        formData.append('longitude', String(reportForm.longitude));
      sightingImages.forEach((img, i) => {
        const ext = img.uri.split('.').pop() || 'jpg';
        formData.append('sightingImages', {
          uri: img.uri,
          type: `image/${ext === 'jpg' ? 'jpeg' : ext}`,
          name: `sighting_${i}.${ext}`,
        });
      });

      const user = await getToken();
      const res = await fetch(`${apiUrl}/public/report-sighting`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${user?.token}` },
        body: formData,
      });
      const json = await res.json();

      if (json.success) {
        setShowReportModal(false);
        setSightingImages([]);
        await fetchMyTips();
        Alert.alert(
          'Report Submitted',
          `Thank you! Your sighting report has been sent to law enforcement.\n\nReport ID: ${
            json.data?.id || 'N/A'
          }`,
          [{ text: 'View My Tips', onPress: () => setActiveTab('tips') }],
        );
      } else {
        Alert.alert(
          'Submission Failed',
          json.message || 'Something went wrong.',
        );
      }
    } catch (err) {
      console.error(err);
      Alert.alert(
        'Network Error',
        'Failed to submit. Check your connection and try again.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const getRiskColor = risk => {
    switch (risk) {
      case 'CRITICAL':
        return '#FF0000';
      case 'HIGH':
        return '#FF4500';
      default:
        return AMBER_PRIMARY;
    }
  };

  // ── Render: tip status badge ─────────────────────────────────────────────
  const renderTipStatusBadge = status => {
    const s = TIP_STATUS_COLOR[status] || TIP_STATUS_COLOR.new;
    return (
      <View style={[styles.tipStatusBadge, { backgroundColor: s.bg }]}>
        <Text style={[styles.tipStatusText, { color: s.text }]}>{s.label}</Text>
      </View>
    );
  };

  // ── Render: individual tip card ──────────────────────────────────────────
  const renderTipCard = tip => {
    const isDeleting = deletingId === tip._id;
    const canDelete = tip.status === 'new';

    // Build full image URL helper
    const buildImgUrl = uri => {
      if (!uri) return null;
      if (uri.startsWith('http')) return uri;
      // Normalise backslashes from Windows paths
      const cleaned = uri.replace(/\\/g, '/');
      return `${apiUrl}/${cleaned}`;
    };

    return (
      <View key={tip._id} style={styles.tipCard}>
        {/* ── Header: date + status + delete ── */}
        <View style={styles.tipCardHeader}>
          <View style={{ flex: 1 }}>
            <Text style={styles.tipCardDate}>
              {formatDateTime(tip.seenTime || tip.createdAt)}
            </Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            {renderTipStatusBadge(tip.status)}
            {canDelete ? (
              <TouchableOpacity
                style={styles.tipDeleteBtn}
                onPress={() => handleDeleteTip(tip)}
                disabled={isDeleting}
              >
                {isDeleting ? (
                  <ActivityIndicator size="small" color={DANGER_RED} />
                ) : (
                  <MaterialCommunityIcons
                    name="trash-can-outline"
                    size={20}
                    color={DANGER_RED}
                  />
                )}
              </TouchableOpacity>
            ) : (
              <View style={styles.tipLockIcon}>
                <MaterialCommunityIcons
                  name="lock-outline"
                  size={16}
                  color="rgba(255,255,255,0.3)"
                />
              </View>
            )}
          </View>
        </View>

        {/* ── Seen Location ── */}
        {tip.seenLocation ? (
          <View style={styles.tipDetailRow}>
            <View style={styles.tipDetailIconWrap}>
              <Icon name="map-marker" size={14} color={AMBER_PRIMARY} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.tipDetailLabel}>Seen Location</Text>
              <Text style={styles.tipDetailValue} numberOfLines={2}>
                {tip.seenLocation}
              </Text>
            </View>
          </View>
        ) : null}

        {/* ── Seen Time ── */}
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

        {/* ── Description ── */}
        {tip.description ? (
          <View style={styles.tipDetailRow}>
            <View style={styles.tipDetailIconWrap}>
              <Icon
                name="file-text-o"
                size={14}
                color="rgba(255,255,255,0.5)"
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.tipDetailLabel}>Description</Text>
              <Text style={styles.tipDetailValue} numberOfLines={4}>
                {tip.description}
              </Text>
            </View>
          </View>
        ) : null}

        {/* ── Contact Number ── */}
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

        {/* ── Images ── */}
        {tip.images && tip.images.length > 0 ? (
          <View style={{ marginTop: 10 }}>
            <Text style={styles.tipDetailLabel}>Photos</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={{ marginTop: 6 }}
            >
              {tip.images.map((img, idx) => {
                const imgUrl = buildImgUrl(img.uri);
                return imgUrl ? (
                  <TouchableOpacity
                    key={idx}
                    onPress={() => {
                      setSelectedImage(imgUrl);
                      setShowImageModal(true);
                    }}
                  >
                    <Image
                      source={{ uri: imgUrl }}
                      style={styles.tipThumb}
                      onError={() => {}}
                    />
                  </TouchableOpacity>
                ) : null;
              })}
            </ScrollView>
          </View>
        ) : null}

        {/* ── Reviewed notice ── */}
        {!canDelete && (
          <Text style={styles.tipNoDeleteNote}>
            This report has been reviewed and can no longer be deleted.
          </Text>
        )}
      </View>
    );
  };

  // ── Render: Tips Tab ─────────────────────────────────────────────────────
  const renderTipsTab = () => (
    <View style={{ paddingHorizontal: 20, paddingTop: 10 }}>
      <View style={styles.tipsSectionHeader}>
        <Text style={styles.tipsSectionTitle}>My Sighting Reports</Text>
        <TouchableOpacity
          style={styles.tipsRefreshBtn}
          onPress={fetchMyTips}
          disabled={tipsLoading}
        >
          <MaterialCommunityIcons
            name="refresh"
            size={18}
            color={tipsLoading ? 'rgba(255,255,255,0.3)' : AMBER_PRIMARY}
          />
        </TouchableOpacity>
      </View>

      {tipsLoading ? (
        <View style={styles.tipsLoadingBox}>
          <ActivityIndicator size="large" color={AMBER_PRIMARY} />
          <Text style={styles.tipsLoadingText}>Loading your reports…</Text>
        </View>
      ) : tipsError ? (
        <View style={styles.tipsEmptyBox}>
          <MaterialCommunityIcons
            name="alert-circle-outline"
            size={40}
            color="rgba(255,68,68,0.6)"
          />
          <Text style={styles.tipsErrorText}>{tipsError}</Text>
          <TouchableOpacity style={styles.tipsRetryBtn} onPress={fetchMyTips}>
            <Text style={styles.tipsRetryBtnText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : myTips.length === 0 ? (
        <View style={styles.tipsEmptyBox}>
          <MaterialCommunityIcons
            name="eye-off-outline"
            size={44}
            color="rgba(255,255,255,0.2)"
          />
          <Text style={styles.tipsEmptyText}>
            You haven't submitted any sighting reports for this alert yet.
          </Text>
          <TouchableOpacity
            style={styles.submitFirstTipBtn}
            onPress={openReportModal}
          >
            <MaterialCommunityIcons
              name="eye-plus"
              size={18}
              color={TEXT_DARK}
            />
            <Text style={styles.submitFirstTipBtnText}>Submit a Report</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          <Text style={styles.tipsCountText}>
            {myTips.length} report{myTips.length > 1 ? 's' : ''} submitted
          </Text>
          {myTips.map(renderTipCard)}
        </>
      )}

      <View style={{ height: 30 }} />
    </View>
  );

  // ── Render: Info Tab ─────────────────────────────────────────────────────
  const renderInfoTab = () => (
    <>
      {/* Child Info */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>CHILD INFORMATION</Text>
        <View style={styles.infoRow}>
          <View style={styles.infoItem}>
            <Text style={styles.infoLabel}>Full Name</Text>
            <Text style={styles.infoValue}>{alertData.childName}</Text>
          </View>
          <View style={styles.infoItem}>
            <Text style={styles.infoLabel}>Age</Text>
            <Text style={styles.infoValue}>{alertData.age} years</Text>
          </View>
        </View>
        <View style={styles.infoRow}>
          <View style={styles.infoItem}>
            <Text style={styles.infoLabel}>Gender</Text>
            <Text style={styles.infoValue}>{alertData.gender}</Text>
          </View>
          {alertData.height !== 'N/A' && (
            <View style={styles.infoItem}>
              <Text style={styles.infoLabel}>Height</Text>
              <Text style={styles.infoValue}>{alertData.height}</Text>
            </View>
          )}
        </View>
        {(alertData.hairColor !== 'N/A' || alertData.eyeColor !== 'N/A') && (
          <View style={styles.infoRow}>
            {alertData.hairColor !== 'N/A' && (
              <View style={styles.infoItem}>
                <Text style={styles.infoLabel}>Hair</Text>
                <Text style={styles.infoValue}>{alertData.hairColor}</Text>
              </View>
            )}
            {alertData.eyeColor !== 'N/A' && (
              <View style={styles.infoItem}>
                <Text style={styles.infoLabel}>Eyes</Text>
                <Text style={styles.infoValue}>{alertData.eyeColor}</Text>
              </View>
            )}
          </View>
        )}
      </View>

      {/* Last Seen */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>LAST SEEN</Text>
        <View style={styles.infoRow}>
          <View style={styles.infoItem}>
            <Text style={styles.infoLabel}>Date</Text>
            <Text style={styles.infoValue}>{alertData.lastSeenDate}</Text>
          </View>
          <View style={styles.infoItem}>
            <Text style={styles.infoLabel}>Time</Text>
            <Text style={styles.infoValue}>{alertData.lastSeenTime}</Text>
          </View>
        </View>
        <View style={styles.locationRow}>
          <Icon name="map-marker" size={16} color={AMBER_PRIMARY} />
          <Text style={styles.locationText}>{alertData.location}</Text>
        </View>
        {alertData.coordinates ? (
          <TouchableOpacity
            style={[
              styles.mapBtn,
              locLoading && !showViewMapModal && { opacity: 0.7 },
            ]}
            onPress={handleMapPress}
            disabled={locLoading && !showViewMapModal}
          >
            {locLoading && !showViewMapModal ? (
              <>
                <ActivityIndicator size="small" color={TEXT_DARK} />
                <Text style={styles.mapBtnText}>Getting location…</Text>
              </>
            ) : (
              <>
                <Icon name="map" size={16} color={TEXT_DARK} />
                <Text style={styles.mapBtnText}>View on Map</Text>
              </>
            )}
          </TouchableOpacity>
        ) : (
          <View style={styles.mapBtnDisabled}>
            <Icon name="map" size={16} color="rgba(255,255,255,0.2)" />
            <Text style={styles.mapBtnDisabledText}>
              No map coordinates available
            </Text>
          </View>
        )}
      </View>

      {/* Description */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>DESCRIPTION</Text>
        <Text style={styles.bodyText}>{alertData.description}</Text>
      </View>

      {alertData.clothing !== 'N/A' && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>CLOTHING</Text>
          <Text style={styles.bodyText}>{alertData.clothing}</Text>
        </View>
      )}

      {alertData.distinguishingFeatures !== 'N/A' &&
        alertData.distinguishingFeatures !== '' && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>DISTINGUISHING FEATURES</Text>
            <Text style={styles.bodyText}>
              {alertData.distinguishingFeatures}
            </Text>
          </View>
        )}

      {alertData.additionalImages.length > 0 && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>ADDITIONAL PHOTOS</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {alertData.additionalImages.map((img, i) => (
              <TouchableOpacity
                key={i}
                onPress={() => {
                  setSelectedImage(img);
                  setShowImageModal(true);
                }}
              >
                <Image source={{ uri: img }} style={styles.thumbImg} />
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      )}

      {/* Issued By */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>ISSUED BY</Text>
        <Text style={styles.issuedBy}>{alertData.issuedBy}</Text>
        <Text style={styles.issuedDate}>Issued on {alertData.issuedDate}</Text>
      </View>

      {/* ── Action Buttons ──
          Report Sighting is hidden once the user has already submitted a tip */}
      <View style={styles.actionBtns}>
        <TouchableOpacity style={styles.callBtn} onPress={handleCall}>
          <Icon name="phone" size={20} color={TEXT_DARK} />
          <Text style={styles.callBtnText}>Call</Text>
        </TouchableOpacity>

        {!hasReported ? (
          <TouchableOpacity
            style={styles.reportSightingBtn}
            onPress={openReportModal}
          >
            <MaterialCommunityIcons
              name="eye-plus"
              size={20}
              color={TEXT_DARK}
            />
            <Text style={styles.reportSightingBtnText}>Report Sighting</Text>
          </TouchableOpacity>
        ) : (
          /* Reported indicator — tapping takes user to their tips */
          <TouchableOpacity
            style={styles.reportedBadgeBtn}
            onPress={() => setActiveTab('tips')}
          >
            <MaterialCommunityIcons
              name="check-circle"
              size={20}
              color={SUCCESS_GREEN}
            />
            <Text style={styles.reportedBadgeBtnText}>Sighting Reported</Text>
          </TouchableOpacity>
        )}
      </View>

      {alertData.contactNumber ? (
        <View style={styles.emergencyBox}>
          <MaterialCommunityIcons
            name="alert-decagram"
            size={16}
            color={AMBER_PRIMARY}
          />
          <Text style={styles.emergencyText}>
            If you have information, call immediately:
          </Text>
          <TouchableOpacity onPress={handleCall}>
            <Text style={styles.emergencyNumber}>
              {alertData.contactNumber}
            </Text>
          </TouchableOpacity>
        </View>
      ) : null}

      <View style={{ height: 24 }} />
    </>
  );

  // ── Modals ───────────────────────────────────────────────────────────────
  const renderViewMapModal = () => (
    <Modal
      visible={showViewMapModal}
      animationType="slide"
      onRequestClose={() => {
        setShowViewMapModal(false);
        setMapReady(false);
      }}
    >
      <SafeAreaView style={styles.mapModalContainer}>
        <View style={styles.mapModalHeader}>
          <TouchableOpacity
            onPress={() => {
              setShowViewMapModal(false);
              setMapReady(false);
            }}
          >
            <AntDesign name="close" size={24} color={TEXT_LIGHT} />
          </TouchableOpacity>
          <Text style={styles.mapModalTitle}>Alert Location</Text>
          <View style={{ width: 24 }} />
        </View>
        {locLoading ? (
          <View style={styles.mapCenterBox}>
            <ActivityIndicator size="large" color={AMBER_PRIMARY} />
            <Text style={styles.mapCenterText}>Getting your location…</Text>
          </View>
        ) : locError ? (
          <View style={styles.mapCenterBox}>
            <Icon name="exclamation-circle" size={40} color={DANGER_RED} />
            <Text style={styles.mapErrText}>{locError}</Text>
            <TouchableOpacity
              style={styles.retryBtn}
              onPress={() => requestAndGetLocation('view')}
            >
              <Text style={styles.retryBtnText}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : mapRegion ? (
          <>
            <MapView
              style={styles.mapView}
              initialRegion={mapRegion}
              showsUserLocation
              showsMyLocationButton
              onMapReady={() => setMapReady(true)}
            >
              {mapReady && userLocation && (
                <Marker
                  coordinate={userLocation}
                  pinColor={POLICE_BLUE}
                  title="Your Location"
                />
              )}
              {mapReady && alertData?.coordinates && (
                <Marker
                  coordinate={alertData.coordinates}
                  pinColor={AMBER_PRIMARY}
                  title={alertData.childName}
                  description={`Last seen: ${alertData.location}`}
                />
              )}
            </MapView>
            <View style={styles.mapFooter}>
              <Text style={styles.mapFooterText}>
                🟠 Alert location · 🔵 Your location
              </Text>
            </View>
          </>
        ) : null}
      </SafeAreaView>
    </Modal>
  );

  const renderSelectMapModal = () => (
    <Modal
      visible={showSelectMapModal}
      animationType="slide"
      onRequestClose={() => {
        setShowSelectMapModal(false);
        setMapReady(false);
        setTimeout(() => setShowReportModal(true), 350);
      }}
    >
      <SafeAreaView style={styles.mapModalContainer}>
        <View style={styles.mapModalHeader}>
          <TouchableOpacity
            onPress={() => {
              setShowSelectMapModal(false);
              setMapReady(false);
              setTimeout(() => setShowReportModal(true), 350);
            }}
          >
            <AntDesign name="close" size={24} color={TEXT_LIGHT} />
          </TouchableOpacity>
          <Text style={styles.mapModalTitle}>Select Sighting Location</Text>
          <View style={{ width: 24 }} />
        </View>
        {locLoading ? (
          <View style={styles.mapCenterBox}>
            <ActivityIndicator size="large" color={AMBER_PRIMARY} />
            <Text style={styles.mapCenterText}>Getting your location…</Text>
          </View>
        ) : locError ? (
          <View style={styles.mapCenterBox}>
            <Icon name="exclamation-circle" size={40} color={DANGER_RED} />
            <Text style={styles.mapErrText}>{locError}</Text>
            <TouchableOpacity
              style={styles.retryBtn}
              onPress={() => requestAndGetLocation('select')}
            >
              <Text style={styles.retryBtnText}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : mapRegion ? (
          <>
            <MapView
              style={styles.mapView}
              initialRegion={mapRegion}
              showsUserLocation
              showsMyLocationButton
              onMapReady={() => setMapReady(true)}
              onPress={handleMapTap}
            >
              {mapReady && userLocation && (
                <Marker
                  coordinate={userLocation}
                  pinColor={POLICE_BLUE}
                  title="You"
                />
              )}
              {mapReady && selectedMapCoord && (
                <Marker
                  coordinate={selectedMapCoord}
                  pinColor="#FF0000"
                  title="Sighting Location"
                />
              )}
            </MapView>
            <View style={styles.mapFooter}>
              <Text style={styles.mapFooterText}>
                Tap on the map to mark where you saw the child
              </Text>
            </View>
          </>
        ) : null}
      </SafeAreaView>
    </Modal>
  );

  const renderImagePickerModal = () => (
    <Modal
      visible={showImagePickerModal}
      transparent
      animationType="slide"
      onRequestClose={() => setShowImagePickerModal(false)}
    >
      <TouchableOpacity
        style={styles.bsOverlay}
        activeOpacity={1}
        onPress={() => setShowImagePickerModal(false)}
      >
        <View style={styles.bsContent}>
          <Text style={styles.bsTitle}>Upload Photo</Text>
          <TouchableOpacity style={styles.bsBtn} onPress={openCamera}>
            <MaterialCommunityIcons
              name="camera"
              size={24}
              color={AMBER_PRIMARY}
            />
            <Text style={styles.bsBtnText}>Take Photo</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.bsBtn} onPress={openGallery}>
            <MaterialCommunityIcons
              name="image"
              size={24}
              color={AMBER_PRIMARY}
            />
            <Text style={styles.bsBtnText}>Choose from Gallery</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.bsBtn,
              {
                backgroundColor: 'rgba(255,255,255,0.05)',
                borderColor: 'rgba(255,255,255,0.1)',
              },
            ]}
            onPress={() => setShowImagePickerModal(false)}
          >
            <Text
              style={{
                color: TEXT_LIGHT,
                fontSize: 16,
                fontWeight: '600',
                flex: 1,
                textAlign: 'center',
              }}
            >
              Cancel
            </Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    </Modal>
  );

  const renderReportModal = () => (
    <Modal
      visible={showReportModal}
      animationType="slide"
      onRequestClose={() => setShowReportModal(false)}
      statusBarTranslucent={false}
    >
      <SafeAreaView style={{ flex: 1, backgroundColor: BACKGROUND_DARK }}>
        <View style={styles.reportHeader}>
          <TouchableOpacity onPress={() => setShowReportModal(false)}>
            <AntDesign name="close" size={24} color={TEXT_LIGHT} />
          </TouchableOpacity>
          <Text style={styles.reportHeaderTitle}>Report Sighting</Text>
          <View style={{ width: 24 }} />
        </View>
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            style={{ flex: 1, padding: 20 }}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="interactive"
            contentContainerStyle={{ paddingBottom: 50 }}
          >
            {alertData && (
              <View style={styles.alertMiniCard}>
                <View style={{ flexDirection: 'row', gap: 12 }}>
                  <View style={styles.alertMiniImg}>
                    {alertData.image ? (
                      <Image
                        source={{ uri: alertData.image }}
                        style={{ width: '100%', height: '100%' }}
                      />
                    ) : (
                      <Icon name="child" size={26} color={AMBER_PRIMARY} />
                    )}
                  </View>
                  <View style={{ flex: 1, justifyContent: 'center' }}>
                    <Text style={styles.alertMiniName}>
                      {alertData.childName}, {alertData.age}
                    </Text>
                    <Text style={styles.alertMiniCase}>
                      Case: {alertData.caseId}
                    </Text>
                    {alertData.contactNumber ? (
                      <Text style={styles.alertMiniContact}>
                        Call: {alertData.contactNumber}
                      </Text>
                    ) : null}
                  </View>
                </View>
              </View>
            )}

            {/* Location */}
            <View style={styles.formSection}>
              <Text style={styles.formLabel}> Sighting Location *</Text>
              <View style={styles.locBtnRow}>
                <TouchableOpacity
                  style={[
                    styles.locBtn,
                    reportForm.latitude != null && styles.locBtnActive,
                    locLoading && { opacity: 0.6 },
                  ]}
                  onPress={handleUseCurrentLocation}
                  disabled={locLoading}
                >
                  {locLoading ? (
                    <ActivityIndicator size="small" color={AMBER_PRIMARY} />
                  ) : (
                    <Icon
                      name="location-arrow"
                      size={15}
                      color={
                        reportForm.latitude != null ? TEXT_DARK : AMBER_PRIMARY
                      }
                    />
                  )}
                  <Text
                    style={[
                      styles.locBtnText,
                      reportForm.latitude != null && styles.locBtnTextActive,
                    ]}
                  >
                    {locLoading ? 'Getting…' : 'Current Location'}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.locBtn, locLoading && { opacity: 0.6 }]}
                  onPress={handleSelectOnMap}
                  disabled={locLoading}
                >
                  <Icon name="map" size={15} color={AMBER_PRIMARY} />
                  <Text style={styles.locBtnText}>Select on Map</Text>
                </TouchableOpacity>
              </View>
              {locError ? (
                <View style={styles.locErrBox}>
                  <Icon
                    name="exclamation-circle"
                    size={13}
                    color={DANGER_RED}
                  />
                  <Text style={styles.locErrText}>{locError}</Text>
                  <TouchableOpacity
                    onPress={handleUseCurrentLocation}
                    disabled={locLoading}
                  >
                    <Text style={styles.locRetryText}>Retry</Text>
                  </TouchableOpacity>
                </View>
              ) : reportForm.latitude != null ? (
                <View style={styles.locConfirmedBox}>
                  <Icon name="check-circle" size={13} color={SUCCESS_GREEN} />
                  <Text style={styles.locConfirmedText} numberOfLines={2}>
                    {reportForm.seenLocation}
                  </Text>
                </View>
              ) : null}
              <TextInput
                style={[styles.input, styles.textArea, { marginTop: 10 }]}
                placeholder="Or type location manually…"
                placeholderTextColor="rgba(255,255,255,0.4)"
                value={reportForm.seenLocation}
                onChangeText={t =>
                  setReportForm(p => ({ ...p, seenLocation: t }))
                }
                multiline
                scrollEnabled={false}
                blurOnSubmit
              />
            </View>

            {/* Date & Time */}
            <View style={styles.formSection}>
              <Text style={styles.formLabel}> Date & Time of Sighting</Text>
              <TextInput
                style={styles.input}
                placeholder="YYYY-MM-DDTHH:MM"
                placeholderTextColor="rgba(255,255,255,0.4)"
                value={reportForm.seenTime}
                onChangeText={t => setReportForm(p => ({ ...p, seenTime: t }))}
                returnKeyType="done"
              />
            </View>

            {/* Description */}
            <View style={styles.formSection}>
              <Text style={styles.formLabel}> Description *</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Describe what you saw…"
                placeholderTextColor="rgba(255,255,255,0.4)"
                multiline
                scrollEnabled={false}
                value={reportForm.description}
                onChangeText={t =>
                  setReportForm(p => ({ ...p, description: t }))
                }
                blurOnSubmit
              />
            </View>

            {/* Contact */}
            <View style={styles.formSection}>
              <Text style={styles.formLabel}> Your Contact Number *</Text>
              <TextInput
                style={styles.input}
                placeholder="Phone number (required)"
                placeholderTextColor="rgba(255,255,255,0.4)"
                keyboardType="phone-pad"
                value={reportForm.contactNumber}
                onChangeText={t =>
                  setReportForm(p => ({ ...p, contactNumber: t }))
                }
                returnKeyType="done"
              />
              <Text style={styles.fieldNote}>
                Required so law enforcement can follow up.
              </Text>
            </View>

            {/* Photos */}
            <View style={styles.formSection}>
              <Text style={styles.formLabel}> Upload Photos (max 5)</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
              >
                {sightingImages.length < 5 && (
                  <TouchableOpacity
                    style={styles.addPhotoBtn}
                    onPress={() => setShowImagePickerModal(true)}
                  >
                    <AntDesign name="plus" size={26} color={AMBER_PRIMARY} />
                    <Text
                      style={{
                        fontSize: 10,
                        color: AMBER_PRIMARY,
                        marginTop: 4,
                      }}
                    >
                      Add
                    </Text>
                  </TouchableOpacity>
                )}
                {sightingImages.map((img, i) => (
                  <View key={i} style={styles.photoWrapper}>
                    <Image source={img} style={styles.photoThumb} />
                    <TouchableOpacity
                      style={styles.removePhotoBtn}
                      onPress={() =>
                        setSightingImages(p => p.filter((_, idx) => idx !== i))
                      }
                    >
                      <AntDesign
                        name="closecircle"
                        size={18}
                        color={DANGER_RED}
                      />
                    </TouchableOpacity>
                  </View>
                ))}
              </ScrollView>
            </View>

            {/* Additional Info */}
            <View style={styles.formSection}>
              <Text style={styles.formLabel}> Additional Information</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Any other details…"
                placeholderTextColor="rgba(255,255,255,0.4)"
                multiline
                scrollEnabled={false}
                value={reportForm.additionalInfo}
                onChangeText={t =>
                  setReportForm(p => ({ ...p, additionalInfo: t }))
                }
                blurOnSubmit
              />
            </View>

            {/* Submit */}
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 20 }}>
              <TouchableOpacity
                style={[
                  styles.reportBtn,
                  { backgroundColor: 'rgba(255,255,255,0.1)', flex: 1 },
                ]}
                onPress={() => setShowReportModal(false)}
                disabled={submitting}
              >
                <Text
                  style={{ color: TEXT_LIGHT, fontSize: 16, fontWeight: '600' }}
                >
                  Cancel
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.reportBtn,
                  { backgroundColor: AMBER_PRIMARY, flex: 1 },
                  submitting && { opacity: 0.7 },
                ]}
                onPress={handleSubmitReport}
                disabled={submitting}
              >
                {submitting ? (
                  <ActivityIndicator color={TEXT_DARK} size="small" />
                ) : (
                  <Text
                    style={{
                      color: TEXT_DARK,
                      fontSize: 16,
                      fontWeight: '700',
                    }}
                  >
                    Submit Report
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );

  const renderImageViewModal = () => (
    <Modal
      visible={showImageModal}
      transparent
      animationType="fade"
      onRequestClose={() => setShowImageModal(false)}
    >
      <View style={styles.imgViewOverlay}>
        <TouchableOpacity
          style={styles.imgViewClose}
          onPress={() => setShowImageModal(false)}
        >
          <AntDesign name="closecircle" size={30} color={TEXT_LIGHT} />
        </TouchableOpacity>
        <Image
          source={{ uri: selectedImage }}
          style={styles.imgViewFull}
          resizeMode="contain"
        />
      </View>
    </Modal>
  );

  // ── Loading / Error screens ──────────────────────────────────────────────
  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={AMBER_PRIMARY} />
        <Text style={styles.centeredText}>Loading alert details…</Text>
      </View>
    );
  }

  if (!alertData) {
    return (
      <View style={styles.centered}>
        <MaterialCommunityIcons
          name="alert-circle"
          size={50}
          color={AMBER_PRIMARY}
        />
        <Text style={[styles.centeredText, { marginBottom: 20 }]}>
          Alert not found
        </Text>
        <TouchableOpacity
          style={styles.goBackBtn}
          onPress={() => navigation.goBack()}
        >
          <Text style={{ color: TEXT_DARK, fontSize: 16, fontWeight: '600' }}>
            Go Back
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  // ── Main Render ──────────────────────────────────────────────────────────
  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.iconBtn}
        >
          <AntDesign name="arrowleft" size={24} color={TEXT_LIGHT} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Alert Details</Text>
        <TouchableOpacity onPress={handleShare} style={styles.iconBtn}>
          <AntDesign name="sharealt" size={22} color={TEXT_LIGHT} />
        </TouchableOpacity>
      </View>

      {/* Siren Bar */}
      <View style={styles.sirenBar}>
        <View
          style={[styles.sirenStripe, { backgroundColor: AMBER_PRIMARY }]}
        />
        <View style={[styles.sirenStripe, { backgroundColor: POLICE_BLUE }]} />
        <View
          style={[styles.sirenStripe, { backgroundColor: AMBER_PRIMARY }]}
        />
      </View>

      {/* Risk Banner */}
      <View
        style={[
          styles.riskBanner,
          { backgroundColor: getRiskColor(alertData.risk) },
        ]}
      >
        <MaterialCommunityIcons
          name="alert-decagram"
          size={18}
          color={TEXT_DARK}
        />
        <Text style={styles.riskBannerText}>{alertData.risk} RISK LEVEL</Text>
      </View>

      {/* Main Photo */}
      <TouchableOpacity
        style={styles.mainImgContainer}
        onPress={() => {
          setSelectedImage(alertData.image);
          setShowImageModal(true);
        }}
      >
        <Image source={{ uri: alertData.image }} style={styles.mainImg} />
        <View style={styles.zoomHint}>
          <AntDesign name="zoom-in" size={18} color={TEXT_LIGHT} />
        </View>
      </TouchableOpacity>

      {/* Case Info Bar */}
      <View style={styles.caseBar}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <MaterialCommunityIcons
            name="file-document"
            size={15}
            color={AMBER_PRIMARY}
          />
          <Text style={styles.caseId}>Case #{alertData.caseId}</Text>
        </View>
        <View style={styles.statusBadge}>
          <View style={styles.statusDot} />
          <Text style={styles.statusText}>
            {alertData.status.toUpperCase()}
          </Text>
        </View>
      </View>

      {/* Tab Bar */}
      <View style={styles.tabBar}>
        <TouchableOpacity
          style={[styles.tabBtn, activeTab === 'info' && styles.tabBtnActive]}
          onPress={() => setActiveTab('info')}
        >
          <MaterialCommunityIcons
            name="information-outline"
            size={16}
            color={
              activeTab === 'info' ? AMBER_PRIMARY : 'rgba(255,255,255,0.4)'
            }
          />
          <Text
            style={[
              styles.tabBtnText,
              activeTab === 'info' && styles.tabBtnTextActive,
            ]}
          >
            Alert Info
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tabBtn, activeTab === 'tips' && styles.tabBtnActive]}
          onPress={() => setActiveTab('tips')}
        >
          <MaterialCommunityIcons
            name="eye-check-outline"
            size={16}
            color={
              activeTab === 'tips' ? AMBER_PRIMARY : 'rgba(255,255,255,0.4)'
            }
          />
          <Text
            style={[
              styles.tabBtnText,
              activeTab === 'tips' && styles.tabBtnTextActive,
            ]}
          >
            My Tips
          </Text>
          {myTips.length > 0 && (
            <View style={styles.tabBadge}>
              <Text style={styles.tabBadgeText}>{myTips.length}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {activeTab === 'info' ? renderInfoTab() : renderTipsTab()}
      </ScrollView>

      {renderViewMapModal()}
      {renderSelectMapModal()}
      {renderReportModal()}
      {renderImagePickerModal()}
      {renderImageViewModal()}
    </SafeAreaView>
  );
};

// ─── Styles ────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BACKGROUND_DARK },
  centered: {
    flex: 1,
    backgroundColor: BACKGROUND_DARK,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  centeredText: { color: TEXT_LIGHT, fontSize: 16, marginTop: 12 },
  goBackBtn: {
    backgroundColor: AMBER_PRIMARY,
    paddingHorizontal: 30,
    paddingVertical: 12,
    borderRadius: 8,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  headerTitle: { fontSize: 20, fontWeight: '700', color: TEXT_LIGHT },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },

  sirenBar: { flexDirection: 'row', height: 4 },
  sirenStripe: { flex: 1 },

  riskBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 9,
    paddingHorizontal: 20,
  },
  riskBannerText: {
    color: TEXT_DARK,
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 1,
  },

  mainImgContainer: { width: '100%', height: 220, position: 'relative' },
  mainImg: { width: '100%', height: '100%' },
  zoomHint: {
    position: 'absolute',
    bottom: 10,
    right: 10,
    backgroundColor: 'rgba(0,0,0,0.5)',
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: AMBER_PRIMARY,
  },

  caseBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: 'rgba(0,0,0,0.2)',
  },
  caseId: { color: TEXT_LIGHT, fontSize: 13, fontWeight: '600' },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,143,0,0.2)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: SUCCESS_GREEN,
  },
  statusText: { color: SUCCESS_GREEN, fontSize: 11, fontWeight: '700' },

  tabBar: {
    flexDirection: 'row',
    backgroundColor: 'rgba(0,0,0,0.25)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,143,0,0.15)',
  },
  tabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
  },
  tabBtnActive: { borderBottomWidth: 2, borderBottomColor: AMBER_PRIMARY },
  tabBtnText: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.4)',
    fontWeight: '500',
  },
  tabBtnTextActive: { color: AMBER_PRIMARY, fontWeight: '700' },
  tabBadge: {
    backgroundColor: AMBER_PRIMARY,
    borderRadius: 9,
    minWidth: 18,
    height: 18,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  tabBadgeText: { color: TEXT_DARK, fontSize: 10, fontWeight: '800' },

  card: {
    backgroundColor: CARD_BACKGROUND,
    marginHorizontal: 20,
    marginTop: 14,
    padding: 15,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,143,0,0.2)',
  },
  cardTitle: {
    color: AMBER_PRIMARY,
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 12,
    letterSpacing: 0.5,
  },
  infoRow: { flexDirection: 'row', marginBottom: 12 },
  infoItem: { flex: 1 },
  infoLabel: { color: TEXT_LIGHT, fontSize: 11, opacity: 0.5, marginBottom: 3 },
  infoValue: { color: TEXT_LIGHT, fontSize: 14, fontWeight: '500' },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
    backgroundColor: 'rgba(255,143,0,0.1)',
    padding: 10,
    borderRadius: 8,
  },
  locationText: { color: TEXT_LIGHT, fontSize: 13, flex: 1 },
  mapBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: POLICE_BLUE,
    paddingVertical: 11,
    borderRadius: 8,
    minHeight: 44,
  },
  mapBtnText: { color: TEXT_DARK, fontSize: 14, fontWeight: '600' },
  mapBtnDisabled: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: 'rgba(255,255,255,0.03)',
    paddingVertical: 11,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.07)',
  },
  mapBtnDisabledText: { color: 'rgba(255,255,255,0.2)', fontSize: 12 },
  bodyText: { color: TEXT_LIGHT, fontSize: 14, lineHeight: 22, opacity: 0.88 },
  thumbImg: {
    width: 78,
    height: 78,
    borderRadius: 8,
    marginRight: 10,
    marginTop: 5,
    borderWidth: 1,
    borderColor: AMBER_PRIMARY,
  },
  issuedBy: {
    color: TEXT_LIGHT,
    fontSize: 13,
    fontWeight: '500',
    marginBottom: 4,
  },
  issuedDate: { color: TEXT_LIGHT, fontSize: 11, opacity: 0.5 },

  actionBtns: {
    flexDirection: 'row',
    gap: 10,
    marginHorizontal: 20,
    marginTop: 20,
    marginBottom: 14,
  },
  callBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: POLICE_BLUE,
    paddingVertical: 14,
    borderRadius: 10,
  },
  callBtnText: { color: TEXT_DARK, fontSize: 16, fontWeight: '700' },
  reportSightingBtn: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: AMBER_PRIMARY,
    paddingVertical: 14,
    borderRadius: 10,
  },
  reportSightingBtnText: { color: TEXT_DARK, fontSize: 16, fontWeight: '700' },

  // ── Reported badge button (replaces Report Sighting once done) ──
  reportedBadgeBtn: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: 'rgba(76,175,80,0.15)',
    paddingVertical: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(76,175,80,0.4)',
  },
  reportedBadgeBtnText: {
    color: SUCCESS_GREEN,
    fontSize: 15,
    fontWeight: '700',
  },

  emergencyBox: {
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 6,
    paddingBottom: 8,
  },
  emergencyText: {
    color: TEXT_LIGHT,
    fontSize: 12,
    opacity: 0.7,
    marginTop: 5,
    marginBottom: 3,
    textAlign: 'center',
  },
  emergencyNumber: { color: AMBER_PRIMARY, fontSize: 18, fontWeight: '800' },

  // ── Tips Tab ──
  tipsSectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
    marginTop: 4,
  },
  tipsSectionTitle: { color: TEXT_LIGHT, fontSize: 16, fontWeight: '700' },
  tipsRefreshBtn: { padding: 6 },
  tipsCountText: {
    color: 'rgba(255,255,255,0.45)',
    fontSize: 12,
    marginBottom: 12,
  },
  tipsLoadingBox: { alignItems: 'center', paddingVertical: 50, gap: 14 },
  tipsLoadingText: { color: TEXT_LIGHT, fontSize: 14, opacity: 0.6 },
  tipsEmptyBox: { alignItems: 'center', paddingVertical: 50, gap: 14 },
  tipsEmptyText: {
    color: 'rgba(255,255,255,0.35)',
    fontSize: 14,
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  tipsErrorText: {
    color: '#FF8888',
    fontSize: 13,
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  tipsRetryBtn: {
    borderWidth: 1,
    borderColor: AMBER_PRIMARY,
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 20,
  },
  tipsRetryBtnText: { color: AMBER_PRIMARY, fontWeight: '600', fontSize: 13 },
  submitFirstTipBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: AMBER_PRIMARY,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 10,
    marginTop: 4,
  },
  submitFirstTipBtnText: { color: TEXT_DARK, fontSize: 15, fontWeight: '700' },

  // Tip card
  tipCard: {
    backgroundColor: CARD_BACKGROUND,
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,143,0,0.18)',
  },
  tipCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  tipCardDate: { color: 'rgba(255,255,255,0.55)', fontSize: 12 },
  tipStatusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 10,
  },
  tipStatusText: { fontSize: 11, fontWeight: '700' },
  tipDeleteBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,68,68,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,68,68,0.3)',
  },
  tipLockIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },

  // ── Tip detail rows (label + value layout) ──
  tipDetailRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginBottom: 10,
    backgroundColor: 'rgba(255,255,255,0.03)',
    padding: 10,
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
    color: 'rgba(255,255,255,0.45)',
    fontSize: 11,
    marginBottom: 2,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  tipDetailValue: {
    color: TEXT_LIGHT,
    fontSize: 13,
    lineHeight: 19,
    opacity: 0.9,
  },

  tipThumb: {
    width: 70,
    height: 70,
    borderRadius: 8,
    marginRight: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,143,0,0.3)',
  },
  tipNoDeleteNote: {
    color: 'rgba(255,255,255,0.3)',
    fontSize: 11,
    marginTop: 10,
    fontStyle: 'italic',
  },

  // ── Map modals ──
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
  mapView: { flex: 1 },
  mapFooter: {
    padding: 14,
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  mapFooterText: {
    color: TEXT_LIGHT,
    fontSize: 13,
    opacity: 0.7,
    textAlign: 'center',
  },
  mapCenterBox: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 14,
    backgroundColor: BACKGROUND_DARK,
  },
  mapCenterText: { color: TEXT_LIGHT, fontSize: 15 },
  mapErrText: {
    color: '#FF8888',
    fontSize: 13,
    textAlign: 'center',
    paddingHorizontal: 30,
  },
  retryBtn: {
    backgroundColor: AMBER_PRIMARY,
    paddingHorizontal: 24,
    paddingVertical: 10,
    borderRadius: 8,
    marginTop: 4,
  },
  retryBtnText: { color: TEXT_DARK, fontWeight: '700', fontSize: 14 },

  // ── Report modal ──
  reportHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,143,0,0.3)',
  },
  reportHeaderTitle: { fontSize: 18, fontWeight: '700', color: TEXT_LIGHT },
  alertMiniCard: {
    backgroundColor: 'rgba(255,143,0,0.1)',
    borderRadius: 12,
    padding: 12,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,143,0,0.3)',
  },
  alertMiniImg: {
    width: 50,
    height: 50,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: 'rgba(255,143,0,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  alertMiniName: { color: TEXT_LIGHT, fontSize: 15, fontWeight: '700' },
  alertMiniCase: { color: AMBER_PRIMARY, fontSize: 12, marginTop: 2 },
  alertMiniContact: {
    color: TEXT_LIGHT,
    fontSize: 11,
    opacity: 0.7,
    marginTop: 2,
  },
  formSection: { marginBottom: 20 },
  formLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: AMBER_PRIMARY,
    marginBottom: 10,
  },
  locBtnRow: { flexDirection: 'row', gap: 10, marginBottom: 8 },
  locBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: INPUT_BACKGROUND,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: INPUT_BORDER,
    minHeight: 46,
  },
  locBtnActive: { backgroundColor: AMBER_PRIMARY, borderColor: AMBER_PRIMARY },
  locBtnText: { fontSize: 12, color: AMBER_PRIMARY },
  locBtnTextActive: { color: TEXT_DARK, fontWeight: '600' },
  locErrBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: 'rgba(255,68,68,0.1)',
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 8,
    marginBottom: 6,
    borderWidth: 1,
    borderColor: 'rgba(255,68,68,0.3)',
  },
  locErrText: { color: '#FF8888', fontSize: 12, flex: 1 },
  locRetryText: { color: AMBER_PRIMARY, fontSize: 12, fontWeight: '600' },
  locConfirmedBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: 'rgba(76,175,80,0.1)',
    padding: 10,
    borderRadius: 8,
    marginBottom: 4,
  },
  locConfirmedText: { color: TEXT_LIGHT, fontSize: 12, flex: 1 },
  input: {
    backgroundColor: INPUT_BACKGROUND,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: TEXT_LIGHT,
    fontSize: 14,
    borderWidth: 1,
    borderColor: INPUT_BORDER,
  },
  textArea: { minHeight: 80, textAlignVertical: 'top' },
  fieldNote: { color: 'rgba(255,255,255,0.32)', fontSize: 11, marginTop: 5 },
  addPhotoBtn: {
    width: 78,
    height: 78,
    backgroundColor: INPUT_BACKGROUND,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: INPUT_BORDER,
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  photoWrapper: {
    width: 78,
    height: 78,
    marginRight: 10,
    position: 'relative',
  },
  photoThumb: { width: '100%', height: '100%', borderRadius: 8 },
  removePhotoBtn: { position: 'absolute', top: -6, right: -6 },
  reportBtn: {
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },

  bsOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'flex-end',
  },
  bsContent: {
    backgroundColor: BACKGROUND_DARK,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: AMBER_PRIMARY,
  },
  bsTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: TEXT_LIGHT,
    textAlign: 'center',
    marginBottom: 20,
  },
  bsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(255,143,0,0.1)',
    padding: 15,
    borderRadius: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: INPUT_BORDER,
  },
  bsBtnText: { fontSize: 16, color: TEXT_LIGHT, fontWeight: '500' },

  imgViewOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.95)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  imgViewClose: { position: 'absolute', top: 50, right: 20, zIndex: 10 },
  imgViewFull: { width: width, height: height * 0.8 },
});

export default AlertDetails;
