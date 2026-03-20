import React, { useState, useEffect, useRef } from 'react';
import {
  Text,
  View,
  StyleSheet,
  TouchableOpacity,
  Image,
  Dimensions,
  ScrollView,
  Alert,
  Modal,
  FlatList,
  ActivityIndicator,
  StatusBar,
  Platform,
  PermissionsAndroid,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/FontAwesome';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import AntDesign from 'react-native-vector-icons/AntDesign';
import Geolocation from 'react-native-geolocation-service';
import MapView, { Marker } from 'react-native-maps';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiUrl } from '../utils/tools';

const { width, height } = Dimensions.get('window');

// AMBER Alert colors
const AMBER_PRIMARY = '#FF8F00';
const AMBER_DARK = '#C46F00';
const POLICE_BLUE = '#4A90E2';
const BACKGROUND_DARK = '#1A1A2E';
const TEXT_LIGHT = '#FFFFFF';
const TEXT_DARK = '#16213E';
const CARD_BACKGROUND = 'rgba(255, 255, 255, 0.05)';
const INPUT_BACKGROUND = 'rgba(255, 255, 255, 0.08)';
const INPUT_BORDER = 'rgba(255, 143, 0, 0.3)';

// ─── Replace with your actual base URL ──────────────────────────────────────

const UserHome = ({ navigation, route }) => {
  // userId should come from auth context / route params / AsyncStorage

  const getToken = async () => {
    try {
      const raw = await AsyncStorage.getItem('user');
      console.log(raw, 'raw');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  };

  const [userLocation, setUserLocation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [locationError, setLocationError] = useState(null);
  const [nearbyAlerts, setNearbyAlerts] = useState([]);
  const [alertsLoading, setAlertsLoading] = useState(false);
  const [mapRegion, setMapRegion] = useState(null);
  const [mapReady, setMapReady] = useState(false);
  const [showMapModal, setShowMapModal] = useState(false);

  useEffect(() => {
    requestLocationPermission();
  }, []);

  // ─── 1. Permission ─────────────────────────────────────────────────────────
  const requestLocationPermission = async () => {
    try {
      if (Platform.OS === 'ios') {
        const auth = await Geolocation.requestAuthorization('whenInUse');
        if (auth === 'granted') {
          getUserLocation();
        } else {
          setLocationError('Location permission denied');
          setLoading(false);
        }
      } else {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
          {
            title: 'Location Permission',
            message: 'AMBER Alert needs your location to show nearby alerts',
            buttonNeutral: 'Ask Me Later',
            buttonNegative: 'Cancel',
            buttonPositive: 'OK',
          },
        );
        if (granted === PermissionsAndroid.RESULTS.GRANTED) {
          getUserLocation();
        } else {
          setLocationError('Location permission denied');
          setLoading(false);
        }
      }
    } catch (err) {
      setLocationError(err.message);
      setLoading(false);
    }
  };

  // ─── 2. Get device location ────────────────────────────────────────────────
  const getUserLocation = () => {
    setLoading(true);
    setLocationError(null);

    Geolocation.getCurrentPosition(
      position => {
        const { latitude, longitude } = position.coords;
        const loc = { latitude, longitude };
        setUserLocation(loc);
        setMapRegion({
          latitude,
          longitude,
          latitudeDelta: 0.0922,
          longitudeDelta: 0.0421,
        });
        setLoading(false);
        console.log(mapRegion, 'map');
        updateUserCoordinates(latitude, longitude);
      },
      error => {
        let msg = 'Unable to get your location';
        if (error.code === 1) msg = 'Location permission denied';
        else if (error.code === 2) msg = 'Location unavailable (GPS offline)';
        else if (error.code === 3) msg = 'Location request timed out';

        setLocationError(msg);
        setLoading(false);

        Alert.alert('Location Error', `${msg}. Could not load nearby alerts.`, [
          { text: 'OK' },
        ]);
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

  // ─── 3. Update coordinates in backend ─────────────────────────────────────
  const updateUserCoordinates = async (latitude, longitude) => {
    const user = await getToken();
    console.log(user, 'user');
    const userToken = user?.token;
    const userId = user?._id || '';
    console.log(userId, 'userid');

    try {
      const formData = new FormData();
      formData.append(
        'locationCoordinates',
        JSON.stringify({ latitude, longitude }),
      );

      const res = await fetch(`${apiUrl}/user/${userId}`, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${userToken}`,
          // Do NOT set Content-Type when using FormData — let the browser set it
        },
        body: formData,
      });

      const data = await res.json();
      console.log(data, 'here user update');
      if (data.success) {
        // Coordinates saved → now fetch nearby alerts
        fetchNearbyAlerts();
      } else {
        console.warn('Profile update failed:', data.message);
        // Still attempt to fetch alerts (backend may already have old coords)
        fetchNearbyAlerts();
      }
    } catch (err) {
      console.error('updateUserCoordinates error:', err);
      // Attempt alerts fetch anyway
      fetchNearbyAlerts();
    }
  };

  // ─── 4. Fetch nearby alerts ────────────────────────────────────────────────
  const fetchNearbyAlerts = async () => {
    const user = await getToken();
    console.log(user, 'user');
    const userToken = user?.token;
    const userId = user?._id || '';
    console.log(userId, 'userid');
    setAlertsLoading(true);
    try {
      const res = await fetch(
        `${apiUrl}/user/${userId}/alerts?page=1&limit=20`,
        {
          headers: {
            Authorization: `Bearer ${userToken}`,
          },
        },
      );
      const data = await res.json();
      if (data.success) {
        setNearbyAlerts(data.data || []);
      } else {
        console.warn('Alerts fetch failed:', data.message);
        setNearbyAlerts([]);
      }
    } catch (err) {
      console.error('fetchNearbyAlerts error:', err);
      setNearbyAlerts([]);
    } finally {
      setAlertsLoading(false);
    }
  };

  const retryLocation = () => {
    requestLocationPermission();
  };

  // ─── Map Modal (safe: only rendered after mapRegion is set) ───────────────
  const MapModal = () => {
    if (!mapRegion) return null;
    return (
      <Modal
        visible={showMapModal}
        animationType="slide"
        onRequestClose={() => setShowMapModal(false)}
      >
        <SafeAreaView style={styles.mapModalContainer}>
          <View style={styles.mapModalHeader}>
            <TouchableOpacity onPress={() => setShowMapModal(false)}>
              <AntDesign name="close" size={24} color={TEXT_LIGHT} />
            </TouchableOpacity>
            <Text style={styles.mapModalTitle}>Alerts Near You</Text>
            <View style={{ width: 24 }} />
          </View>

          <MapView
            style={styles.mapView}
            initialRegion={mapRegion}
            showsUserLocation
            showsMyLocationButton
          >
            {userLocation && (
              <Marker
                coordinate={userLocation}
                pinColor={POLICE_BLUE}
                title="You"
              />
            )}
            {nearbyAlerts.map(alert => {
              const coords = alert.locationCoordinates?.coordinates;
              if (!coords || coords.length < 2) return null;
              return (
                <Marker
                  key={alert._id}
                  coordinate={{ latitude: coords[1], longitude: coords[0] }}
                  pinColor={AMBER_PRIMARY}
                  title={alert.childName}
                />
              );
            })}
          </MapView>

          <View style={styles.mapModalFooter}>
            <Text style={styles.mapInstruction}>
              Orange pins = active alerts · Blue pin = your location
            </Text>
          </View>
        </SafeAreaView>
      </Modal>
    );
  };

  // ─── Alert card ────────────────────────────────────────────────────────────
  const renderAlertCard = ({ item }) => {
    // Compute distance if we have both locations
    let distanceStr = '';
    if (userLocation && item.locationCoordinates?.coordinates?.length === 2) {
      const [lng, lat] = item.locationCoordinates.coordinates;
      const d = calculateDistance(
        userLocation.latitude,
        userLocation.longitude,
        lat,
        lng,
      );
      distanceStr = `${d} km away`;
    }

    return (
      <TouchableOpacity
        style={styles.alertCard}
        onPress={() =>
          navigation.navigate('AlertDetails', {
            alertId: item._id,
            alert: item,
          })
        }
        activeOpacity={0.7}
      >
        <View style={styles.alertCardHeader}>
          <View style={styles.alertBadge}>
            <MaterialCommunityIcons name="alert" size={12} color={TEXT_DARK} />
            <Text style={styles.alertBadgeText}>AMBER ALERT</Text>
          </View>
          {distanceStr ? (
            <Text style={styles.alertDistance}>{distanceStr}</Text>
          ) : null}
        </View>

        <View style={styles.alertCardContent}>
          <View style={styles.alertImageContainer}>
            {item.childPhoto ? (
              <Image
                source={{ uri: item.childPhoto }}
                style={styles.alertImage}
              />
            ) : (
              <View style={styles.alertImagePlaceholder}>
                <Icon name="child" size={30} color={AMBER_PRIMARY} />
              </View>
            )}
          </View>

          <View style={styles.alertInfo}>
            <Text style={styles.alertName}>
              {item.childName}
              {item.age ? `, ${item.age}` : ''}
            </Text>
            {item.gender ? (
              <Text style={styles.alertGender}>{item.gender}</Text>
            ) : null}

            {item.lastSeenLocation ? (
              <View style={styles.alertLocationContainer}>
                <Icon name="map-marker" size={12} color={AMBER_PRIMARY} />
                <Text style={styles.alertLocation} numberOfLines={1}>
                  {item.lastSeenLocation}
                </Text>
              </View>
            ) : null}

            {item.createdAt ? (
              <View style={styles.alertTimeContainer}>
                <Icon name="clock-o" size={12} color={TEXT_LIGHT} />
                <Text style={styles.alertTime}>
                  {new Date(item.createdAt).toLocaleString()}
                </Text>
              </View>
            ) : null}
          </View>
        </View>

        <View style={styles.alertCardFooter}>
          <TouchableOpacity
            style={styles.alertActionButton}
            onPress={() =>
              navigation.navigate('AlertDetails', {
                alertId: item._id,
                alert: item,
              })
            }
          >
            <MaterialCommunityIcons name="eye" size={16} color={TEXT_LIGHT} />
            <Text style={styles.alertActionText}>View Details</Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    );
  };

  const calculateDistance = (lat1, lon1, lat2, lon2) => {
    const R = 6371;
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return (R * c).toFixed(1);
  };

  // ─── Loading screen ────────────────────────────────────────────────────────
  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={AMBER_PRIMARY} />
        <Text style={styles.loadingText}>Finding nearby alerts...</Text>
        {locationError && (
          <View style={styles.errorContainer}>
            <Text style={styles.errorText}>{locationError}</Text>
            <TouchableOpacity
              style={styles.retryButton}
              onPress={retryLocation}
            >
              <Text style={styles.retryButtonText}>Retry</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    );
  }

  // ─── Main render ───────────────────────────────────────────────────────────
  return (
    <>
      <StatusBar
        barStyle="light-content"
        backgroundColor={BACKGROUND_DARK}
        translucent={false}
      />
      <SafeAreaView style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <View style={styles.headerLogoPlaceholder}>
              <Icon name="warning" size={24} color={AMBER_PRIMARY} />
            </View>
            <View>
              <Text style={styles.headerTitle}>AMBER Alert</Text>
              <Text style={styles.headerSubtitle}>
                {userLocation ? 'Location Active' : 'Locating...'}
              </Text>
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

        {/* Siren Bar */}
        <View style={styles.sirenBar}>
          <View style={styles.sirenStripe} />
          <View style={[styles.sirenStripe, styles.sirenStripeMiddle]} />
          <View style={styles.sirenStripe} />
        </View>

        {/* Emergency Banner */}
        <View style={styles.emergencyBanner}>
          <MaterialCommunityIcons
            name="alert-decagram"
            size={20}
            color={TEXT_DARK}
          />
          <Text style={styles.emergencyBannerText}>
            If you see any of these children, call 100 immediately
          </Text>
        </View>

        {/* Location error bar */}
        {locationError && (
          <View style={styles.locationStatusBar}>
            <Icon name="exclamation-circle" size={16} color="#FF4444" />
            <Text style={styles.locationStatusText}>{locationError}</Text>
            <TouchableOpacity onPress={retryLocation}>
              <Text style={styles.locationRetryText}>Retry</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Mini Map Preview — only shown once mapRegion is ready */}
        {mapRegion ? (
          <TouchableOpacity
            style={styles.mapPreviewContainer}
            onPress={() => setShowMapModal(true)}
            activeOpacity={0.9}
          >
            <MapView
              style={StyleSheet.absoluteFillObject}
              initialRegion={mapRegion}
              scrollEnabled={false}
              zoomEnabled={false}
              rotateEnabled={false}
              pitchEnabled={false}
              onMapReady={() => setMapReady(true)}
            >
              {mapReady && userLocation && (
                <Marker coordinate={userLocation} pinColor={POLICE_BLUE} />
              )}
              {mapReady &&
                nearbyAlerts.map(alert => {
                  const coords = alert.locationCoordinates?.coordinates;
                  if (!coords || coords.length < 2) return null;
                  return (
                    <Marker
                      key={alert._id}
                      coordinate={{ latitude: coords[1], longitude: coords[0] }}
                      pinColor={AMBER_PRIMARY}
                    />
                  );
                })}
            </MapView>
            <View style={styles.mapPreviewOverlay}>
              <MaterialCommunityIcons
                name="map-search"
                size={14}
                color={TEXT_LIGHT}
              />
              <Text style={styles.mapPreviewText}>View Full Map</Text>
            </View>
          </TouchableOpacity>
        ) : (
          <View style={styles.mapPlaceholder}>
            <ActivityIndicator size="small" color={AMBER_PRIMARY} />
            <Text style={styles.mapPlaceholderText}>Loading map...</Text>
          </View>
        )}

        {/* Alerts List */}
        <View style={styles.alertsContainer}>
          <View style={styles.alertsHeader}>
            <Text style={styles.alertsTitle}>Active Alerts Near You</Text>
            {alertsLoading ? (
              <ActivityIndicator size="small" color={AMBER_PRIMARY} />
            ) : (
              <Text style={styles.alertsCount}>
                {nearbyAlerts.length} nearby
              </Text>
            )}
          </View>

          {alertsLoading ? (
            <View style={styles.alertsLoadingContainer}>
              <ActivityIndicator size="large" color={AMBER_PRIMARY} />
              <Text style={styles.alertsLoadingText}>Loading alerts...</Text>
            </View>
          ) : nearbyAlerts.length === 0 ? (
            <View style={styles.noAlertsContainer}>
              <MaterialCommunityIcons
                name="check-circle-outline"
                size={48}
                color="rgba(255,255,255,0.3)"
              />
              <Text style={styles.noAlertsText}>No active alerts near you</Text>
              <TouchableOpacity
                style={styles.refreshButton}
                onPress={fetchNearbyAlerts}
              >
                <Text style={styles.refreshButtonText}>Refresh</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <FlatList
              data={nearbyAlerts}
              renderItem={renderAlertCard}
              keyExtractor={item => item._id}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.alertsList}
            />
          )}
        </View>

        {/* Full Map Modal */}
        <MapModal />
      </SafeAreaView>
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BACKGROUND_DARK,
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: BACKGROUND_DARK,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: TEXT_LIGHT,
    marginTop: 10,
    fontSize: 16,
  },
  errorContainer: {
    marginTop: 20,
    alignItems: 'center',
  },
  errorText: {
    color: '#FF4444',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 10,
  },
  retryButton: {
    backgroundColor: AMBER_PRIMARY,
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 5,
  },
  retryButtonText: {
    color: TEXT_DARK,
    fontWeight: '600',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerLogoPlaceholder: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: AMBER_PRIMARY,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 143, 0, 0.1)',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: TEXT_LIGHT,
  },
  headerSubtitle: {
    fontSize: 12,
    color: TEXT_LIGHT,
    opacity: 0.7,
  },
  profileButton: {
    padding: 5,
  },
  sirenBar: {
    flexDirection: 'row',
    height: 4,
  },
  sirenStripe: {
    flex: 1,
    height: '100%',
    backgroundColor: AMBER_PRIMARY,
  },
  sirenStripeMiddle: {
    backgroundColor: POLICE_BLUE,
  },
  emergencyBanner: {
    backgroundColor: AMBER_PRIMARY,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 20,
  },
  emergencyBannerText: {
    color: TEXT_DARK,
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
  },
  locationStatusBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,68,68,0.1)',
    paddingHorizontal: 15,
    paddingVertical: 8,
    gap: 8,
  },
  locationStatusText: {
    color: TEXT_LIGHT,
    fontSize: 12,
    flex: 1,
  },
  locationRetryText: {
    color: AMBER_PRIMARY,
    fontSize: 12,
    fontWeight: '600',
  },
  mapPreviewContainer: {
    height: 150,
    width: '100%',
    backgroundColor: 'rgba(0,0,0,0.5)',
    position: 'relative',
    overflow: 'hidden',
  },
  mapPreviewOverlay: {
    position: 'absolute',
    bottom: 10,
    right: 10,
    backgroundColor: 'rgba(0,0,0,0.7)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: AMBER_PRIMARY,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  mapPreviewText: {
    color: TEXT_LIGHT,
    fontSize: 12,
    fontWeight: '600',
  },
  mapPlaceholder: {
    height: 150,
    backgroundColor: 'rgba(0,0,0,0.3)',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  mapPlaceholderText: {
    color: TEXT_LIGHT,
    fontSize: 13,
    opacity: 0.6,
  },
  alertsContainer: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 15,
  },
  alertsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  alertsTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: TEXT_LIGHT,
  },
  alertsCount: {
    fontSize: 14,
    color: AMBER_PRIMARY,
    fontWeight: '600',
  },
  alertsLoadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  alertsLoadingText: {
    color: TEXT_LIGHT,
    fontSize: 14,
    opacity: 0.7,
  },
  noAlertsContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
    paddingBottom: 60,
  },
  noAlertsText: {
    color: TEXT_LIGHT,
    fontSize: 16,
    opacity: 0.5,
  },
  refreshButton: {
    borderWidth: 1,
    borderColor: AMBER_PRIMARY,
    paddingHorizontal: 24,
    paddingVertical: 8,
    borderRadius: 20,
    marginTop: 4,
  },
  refreshButtonText: {
    color: AMBER_PRIMARY,
    fontWeight: '600',
    fontSize: 14,
  },
  alertsList: {
    paddingBottom: 20,
  },
  alertCard: {
    backgroundColor: CARD_BACKGROUND,
    borderRadius: 16,
    padding: 15,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: 'rgba(255, 143, 0, 0.2)',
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
  alertBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: TEXT_DARK,
  },
  alertDistance: {
    fontSize: 12,
    color: AMBER_PRIMARY,
    fontWeight: '600',
  },
  alertCardContent: {
    flexDirection: 'row',
    gap: 15,
  },
  alertImageContainer: {
    width: 80,
    height: 80,
    borderRadius: 12,
    overflow: 'hidden',
  },
  alertImage: {
    width: '100%',
    height: '100%',
  },
  alertImagePlaceholder: {
    width: '100%',
    height: '100%',
    backgroundColor: 'rgba(255, 143, 0, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  alertInfo: {
    flex: 1,
    gap: 5,
  },
  alertName: {
    fontSize: 16,
    fontWeight: '700',
    color: TEXT_LIGHT,
  },
  alertGender: {
    fontSize: 12,
    color: TEXT_LIGHT,
    opacity: 0.7,
  },
  alertLocationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  alertLocation: {
    fontSize: 12,
    color: TEXT_LIGHT,
    flex: 1,
  },
  alertTimeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  alertTime: {
    fontSize: 11,
    color: TEXT_LIGHT,
    opacity: 0.6,
  },
  alertCardFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 15,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
  },
  alertActionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 15,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  alertActionText: {
    fontSize: 12,
    color: TEXT_LIGHT,
    fontWeight: '500',
  },
  // Map Modal
  mapModalContainer: {
    flex: 1,
    backgroundColor: BACKGROUND_DARK,
  },
  mapModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 143, 0, 0.3)',
  },
  mapModalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: TEXT_LIGHT,
  },
  mapView: {
    flex: 1,
  },
  mapModalFooter: {
    padding: 16,
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  mapInstruction: {
    color: TEXT_LIGHT,
    fontSize: 13,
    opacity: 0.7,
  },
});

export default UserHome;
