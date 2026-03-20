import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Dimensions,
  Modal,
  FlatList,
  Image,
  Alert,
} from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE, Callout } from 'react-native-maps';
import Geolocation from 'react-native-geolocation-service';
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
const CARD_BACKGROUND = 'rgba(255, 255, 255, 0.05)';
const INPUT_BACKGROUND = 'rgba(255, 255, 255, 0.08)';
const INPUT_BORDER = 'rgba(255, 143, 0, 0.3)';

// Sample alert data (in real app, this would come from props or API)
const SAMPLE_ALERTS = [
  {
    id: '1',
    childName: 'Emma Watson',
    age: 7,
    gender: 'Female',
    lastSeen: '2 hours ago',
    location: 'Central Park, NY',
    description: 'Brown hair, blue eyes, wearing pink dress',
    image: null,
    caseId: 'AMB-2024-001',
    coordinates: {
      latitude: 40.785091,
      longitude: -73.968285,
    },
  },
  {
    id: '2',
    childName: 'James Smith',
    age: 9,
    gender: 'Male',
    lastSeen: '5 hours ago',
    location: 'Times Square, NY',
    description: 'Black hair, brown eyes, wearing blue shirt and jeans',
    image: null,
    caseId: 'AMB-2024-002',
    coordinates: {
      latitude: 40.758896,
      longitude: -73.98513,
    },
  },
  {
    id: '3',
    childName: 'Sophia Johnson',
    age: 5,
    gender: 'Female',
    lastSeen: '30 minutes ago',
    location: 'Brooklyn Bridge Park',
    description: 'Blonde hair, green eyes, wearing red jacket',
    image: null,
    caseId: 'AMB-2024-003',
    coordinates: {
      latitude: 40.702068,
      longitude: -73.996664,
    },
  },
  {
    id: '4',
    childName: 'Michael Brown',
    age: 8,
    gender: 'Male',
    lastSeen: '1 hour ago',
    location: 'Rockefeller Center',
    description: 'Brown hair, brown eyes, wearing green hoodie',
    image: null,
    caseId: 'AMB-2024-004',
    coordinates: {
      latitude: 40.758742,
      longitude: -73.978867,
    },
  },
  {
    id: '5',
    childName: 'Olivia Davis',
    age: 6,
    gender: 'Female',
    lastSeen: '3 hours ago',
    location: 'Battery Park',
    description: 'Red hair, freckles, wearing purple coat',
    image: null,
    caseId: 'AMB-2024-005',
    coordinates: {
      latitude: 40.703276,
      longitude: -74.017006,
    },
  },
];

const MapScreen = ({ navigation, route }) => {
  const [userLocation, setUserLocation] = useState(null);
  const [alerts, setAlerts] = useState(route.params?.alerts || SAMPLE_ALERTS);
  const [selectedAlert, setSelectedAlert] = useState(null);
  const [showAlertModal, setShowAlertModal] = useState(false);
  const [mapRegion, setMapRegion] = useState({
    latitude: 40.7128,
    longitude: -74.006,
    latitudeDelta: 0.0922,
    longitudeDelta: 0.0421,
  });
  const [mapType, setMapType] = useState('standard');
  const [showMapTypeModal, setShowMapTypeModal] = useState(false);
  const [showSightings, setShowSightings] = useState(false);
  const [heatmapEnabled, setHeatmapEnabled] = useState(false);

  // Sample sighting reports (in real app, this would come from API)
  const [sightings, setSightings] = useState([
    {
      id: 's1',
      alertId: '1',
      latitude: 40.780091,
      longitude: -73.965285,
      time: '1 hour ago',
      description: 'Seen walking towards subway',
      reportedBy: 'User123',
    },
    {
      id: 's2',
      alertId: '1',
      latitude: 40.782091,
      longitude: -73.970285,
      time: '30 minutes ago',
      description: 'Last seen near coffee shop',
      reportedBy: 'User456',
    },
    {
      id: 's3',
      alertId: '2',
      latitude: 40.755896,
      longitude: -73.98213,
      time: '2 hours ago',
      description: 'Seen with adult male',
      reportedBy: 'User789',
    },
  ]);

  useEffect(() => {
    getUserLocation();
  }, []);

  const getUserLocation = () => {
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
      },
      error => {
        console.log('Error getting location:', error);
        Alert.alert(
          'Location Required',
          'Please enable location services to see nearby AMBER Alerts on map',
          [{ text: 'OK' }],
        );
      },
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 1000 },
    );
  };

  const handleMarkerPress = alert => {
    setSelectedAlert(alert);
    setShowAlertModal(true);
  };

  const focusOnAlert = alert => {
    setMapRegion({
      latitude: alert.coordinates.latitude,
      longitude: alert.coordinates.longitude,
      latitudeDelta: 0.02,
      longitudeDelta: 0.01,
    });
    setSelectedAlert(alert);
  };

  const focusOnUser = () => {
    if (userLocation) {
      setMapRegion({
        latitude: userLocation.latitude,
        longitude: userLocation.longitude,
        latitudeDelta: 0.0922,
        longitudeDelta: 0.0421,
      });
    }
  };

  const getAlertIcon = alert => {
    // Different colors based on time elapsed
    const hoursAgo = parseInt(alert.lastSeen.split(' ')[0]);
    if (hoursAgo <= 1) {
      return require('../assets/redalert.webp'); // Recent - red
    } else if (hoursAgo <= 3) {
      return require('../assets/oragnealert.png'); // Medium - orange
    } else {
      return require('../assets/alert_yellow.png'); // Older - yellow
    }
  };

  const MapTypeModal = () => (
    <Modal
      visible={showMapTypeModal}
      transparent
      animationType="slide"
      onRequestClose={() => setShowMapTypeModal(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <Text style={styles.modalTitle}>Map Type</Text>

          <TouchableOpacity
            style={[
              styles.mapTypeButton,
              mapType === 'standard' && styles.mapTypeButtonActive,
            ]}
            onPress={() => {
              setMapType('standard');
              setShowMapTypeModal(false);
            }}
          >
            <MaterialCommunityIcons
              name="map"
              size={24}
              color={mapType === 'standard' ? TEXT_DARK : AMBER_PRIMARY}
            />
            <Text
              style={[
                styles.mapTypeText,
                mapType === 'standard' && styles.mapTypeTextActive,
              ]}
            >
              Standard
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.mapTypeButton,
              mapType === 'satellite' && styles.mapTypeButtonActive,
            ]}
            onPress={() => {
              setMapType('satellite');
              setShowMapTypeModal(false);
            }}
          >
            <MaterialCommunityIcons
              name="satellite"
              size={24}
              color={mapType === 'satellite' ? TEXT_DARK : AMBER_PRIMARY}
            />
            <Text
              style={[
                styles.mapTypeText,
                mapType === 'satellite' && styles.mapTypeTextActive,
              ]}
            >
              Satellite
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.mapTypeButton,
              mapType === 'hybrid' && styles.mapTypeButtonActive,
            ]}
            onPress={() => {
              setMapType('hybrid');
              setShowMapTypeModal(false);
            }}
          >
            <MaterialCommunityIcons
              name="satellite-variant"
              size={24}
              color={mapType === 'hybrid' ? TEXT_DARK : AMBER_PRIMARY}
            />
            <Text
              style={[
                styles.mapTypeText,
                mapType === 'hybrid' && styles.mapTypeTextActive,
              ]}
            >
              Hybrid
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.mapTypeButton, styles.modalCancelButton]}
            onPress={() => setShowMapTypeModal(false)}
          >
            <Text style={styles.modalCancelText}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );

  const AlertDetailModal = () => (
    <Modal
      visible={showAlertModal}
      transparent
      animationType="slide"
      onRequestClose={() => setShowAlertModal(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, styles.alertModalContent]}>
          {selectedAlert && (
            <>
              <View style={styles.alertModalHeader}>
                <View style={styles.alertModalBadge}>
                  <MaterialCommunityIcons
                    name="alert"
                    size={16}
                    color={TEXT_DARK}
                  />
                  <Text style={styles.alertModalBadgeText}>AMBER ALERT</Text>
                </View>
                <TouchableOpacity onPress={() => setShowAlertModal(false)}>
                  <AntDesign name="close" size={24} color={TEXT_LIGHT} />
                </TouchableOpacity>
              </View>

              <View style={styles.alertModalBody}>
                <View style={styles.alertModalImageContainer}>
                  {selectedAlert.image ? (
                    <Image
                      source={selectedAlert.image}
                      style={styles.alertModalImage}
                    />
                  ) : (
                    <View
                      style={[
                        styles.alertModalImagePlaceholder,
                        { backgroundColor: 'rgba(255, 143, 0, 0.2)' },
                      ]}
                    >
                      <Icon name="child" size={50} color={AMBER_PRIMARY} />
                    </View>
                  )}
                </View>

                <View style={styles.alertModalInfo}>
                  <Text style={styles.alertModalName}>
                    {selectedAlert.childName}, {selectedAlert.age}
                  </Text>
                  <Text style={styles.alertModalGender}>
                    {selectedAlert.gender}
                  </Text>
                  <Text style={styles.alertModalCase}>
                    Case: {selectedAlert.caseId}
                  </Text>
                </View>

                <View style={styles.alertModalDetails}>
                  <View style={styles.alertModalDetailRow}>
                    <Icon name="map-marker" size={16} color={AMBER_PRIMARY} />
                    <Text style={styles.alertModalDetailText}>
                      {selectedAlert.location}
                    </Text>
                  </View>
                  <View style={styles.alertModalDetailRow}>
                    <Icon name="clock-o" size={16} color={AMBER_PRIMARY} />
                    <Text style={styles.alertModalDetailText}>
                      Last seen: {selectedAlert.lastSeen}
                    </Text>
                  </View>
                  <View style={styles.alertModalDetailRow}>
                    <Icon name="file-text" size={16} color={AMBER_PRIMARY} />
                    <Text style={styles.alertModalDetailText}>
                      {selectedAlert.description}
                    </Text>
                  </View>
                </View>

                {/* Recent Sightings */}
                <View style={styles.sightingsSection}>
                  <Text style={styles.sightingsTitle}>
                    Recent Sightings Nearby
                  </Text>
                  {sightings
                    .filter(s => s.alertId === selectedAlert.id)
                    .map(sighting => (
                      <View key={sighting.id} style={styles.sightingItem}>
                        <View style={styles.sightingHeader}>
                          <MaterialCommunityIcons
                            name="eye"
                            size={14}
                            color={AMBER_PRIMARY}
                          />
                          <Text style={styles.sightingTime}>
                            {sighting.time}
                          </Text>
                        </View>
                        <Text style={styles.sightingDescription}>
                          {sighting.description}
                        </Text>
                        <Text style={styles.sightingReporter}>
                          Reported by: {sighting.reportedBy}
                        </Text>
                      </View>
                    ))}
                </View>

                <View style={styles.alertModalActions}>
                  <TouchableOpacity
                    style={[styles.alertModalButton, styles.directionsButton]}
                    onPress={() => {
                      setShowAlertModal(false);
                      // Open in Google Maps or Apple Maps
                      const url = `https://www.google.com/maps/dir/?api=1&destination=${selectedAlert.coordinates.latitude},${selectedAlert.coordinates.longitude}`;
                      // Use Linking.openURL(url) in real app
                      Alert.alert('Directions', 'Opening directions...');
                    }}
                  >
                    <Icon name="location-arrow" size={16} color={TEXT_DARK} />
                    <Text style={styles.directionsButtonText}>
                      Get Directions
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.alertModalButton, styles.reportButton]}
                    onPress={() => {
                      setShowAlertModal(false);
                      navigation.navigate('ReportSighting', {
                        alertId: selectedAlert.id,
                      });
                    }}
                  >
                    <MaterialCommunityIcons
                      name="eye"
                      size={16}
                      color={TEXT_DARK}
                    />
                    <Text style={styles.reportButtonText}>Report Sighting</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </>
          )}
        </View>
      </View>
    </Modal>
  );

  const AlertListSidebar = () => (
    <View style={styles.sidebar}>
      <View style={styles.sidebarHeader}>
        <Text style={styles.sidebarTitle}>Nearby Alerts</Text>
        <Text style={styles.sidebarCount}>{alerts.length}</Text>
      </View>
      <FlatList
        data={alerts}
        keyExtractor={item => item.id}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[
              styles.sidebarItem,
              selectedAlert?.id === item.id && styles.sidebarItemSelected,
            ]}
            onPress={() => focusOnAlert(item)}
          >
            <View style={styles.sidebarItemImage}>
              {item.image ? (
                <Image source={item.image} style={styles.sidebarItemImagePic} />
              ) : (
                <View
                  style={[
                    styles.sidebarItemImagePlaceholder,
                    { backgroundColor: 'rgba(255, 143, 0, 0.2)' },
                  ]}
                >
                  <Icon name="child" size={20} color={AMBER_PRIMARY} />
                </View>
              )}
            </View>
            <View style={styles.sidebarItemInfo}>
              <Text style={styles.sidebarItemName}>
                {item.childName}, {item.age}
              </Text>
              <Text style={styles.sidebarItemLocation} numberOfLines={1}>
                {item.location}
              </Text>
              <Text style={styles.sidebarItemTime}>{item.lastSeen}</Text>
            </View>
          </TouchableOpacity>
        )}
      />
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backButton}
        >
          <AntDesign name="arrowleft" size={24} color={TEXT_LIGHT} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>AMBER Alert Map</Text>
        <View style={styles.headerRight}>
          <TouchableOpacity
            onPress={() => setShowMapTypeModal(true)}
            style={styles.headerButton}
          >
            <MaterialCommunityIcons
              name="layers"
              size={24}
              color={TEXT_LIGHT}
            />
          </TouchableOpacity>
        </View>
      </View>

      {/* Alert Siren Bar */}
      <View style={styles.sirenBar}>
        <View style={styles.sirenStripe} />
        <View style={[styles.sirenStripe, styles.sirenStripeMiddle]} />
        <View style={styles.sirenStripe} />
      </View>

      {/* Map */}
      <View style={styles.mapContainer}>
        <MapView
          provider={PROVIDER_GOOGLE}
          style={styles.map}
          region={mapRegion}
          mapType={mapType}
          showsUserLocation={true}
          showsMyLocationButton={false}
          showsCompass={true}
          showsScale={true}
          showsBuildings={true}
          showsTraffic={false}
          showsIndoors={true}
        >
          {/* User Location Marker */}
          {userLocation && (
            <Marker
              coordinate={userLocation}
              title="Your Location"
              pinColor={POLICE_BLUE}
            >
              <View style={styles.userLocationMarker}>
                <View style={styles.userLocationDot} />
              </View>
            </Marker>
          )}

          {/* Alert Markers */}
          {alerts.map(alert => (
            <Marker
              key={alert.id}
              coordinate={alert.coordinates}
              onPress={() => handleMarkerPress(alert)}
            >
              <View
                style={[styles.alertMarker, { backgroundColor: AMBER_PRIMARY }]}
              >
                <MaterialCommunityIcons
                  name="alert"
                  size={16}
                  color={TEXT_DARK}
                />
              </View>
              <Callout tooltip>
                <View style={styles.calloutContainer}>
                  <Text style={styles.calloutTitle}>{alert.childName}</Text>
                  <Text style={styles.calloutAge}>Age: {alert.age}</Text>
                  <Text style={styles.calloutLocation}>{alert.location}</Text>
                </View>
              </Callout>
            </Marker>
          ))}

          {/* Sighting Markers */}
          {showSightings &&
            sightings.map(sighting => (
              <Marker
                key={sighting.id}
                coordinate={{
                  latitude: sighting.latitude,
                  longitude: sighting.longitude,
                }}
              >
                <View
                  style={[
                    styles.sightingMarker,
                    { backgroundColor: 'rgba(255, 143, 0, 0.3)' },
                  ]}
                >
                  <MaterialCommunityIcons
                    name="eye"
                    size={12}
                    color={AMBER_PRIMARY}
                  />
                </View>
              </Marker>
            ))}
        </MapView>

        {/* Map Controls */}
        <View style={styles.mapControls}>
          <TouchableOpacity
            style={styles.mapControlButton}
            onPress={focusOnUser}
          >
            <Icon name="location-arrow" size={20} color={AMBER_PRIMARY} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.mapControlButton,
              showSightings && styles.mapControlButtonActive,
            ]}
            onPress={() => setShowSightings(!showSightings)}
          >
            <MaterialCommunityIcons
              name="eye"
              size={20}
              color={showSightings ? TEXT_DARK : AMBER_PRIMARY}
            />
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.mapControlButton,
              heatmapEnabled && styles.mapControlButtonActive,
            ]}
            onPress={() => setHeatmapEnabled(!heatmapEnabled)}
          >
            <MaterialCommunityIcons
              name="heat-wave"
              size={20}
              color={heatmapEnabled ? TEXT_DARK : AMBER_PRIMARY}
            />
          </TouchableOpacity>
        </View>

        {/* Alert List Sidebar */}
        <AlertListSidebar />
      </View>

      {/* Modals */}
      <MapTypeModal />
      <AlertDetailModal />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BACKGROUND_DARK,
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
  headerRight: {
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
  sirenBar: {
    flexDirection: 'row',
    height: 4,
    backgroundColor: AMBER_PRIMARY,
  },
  sirenStripe: {
    flex: 1,
    height: '100%',
    backgroundColor: AMBER_PRIMARY,
  },
  sirenStripeMiddle: {
    backgroundColor: POLICE_BLUE,
  },
  mapContainer: {
    flex: 1,
    position: 'relative',
  },
  map: {
    width: width,
    height: '100%',
  },
  mapControls: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    gap: 10,
  },
  mapControlButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: BACKGROUND_DARK,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: AMBER_PRIMARY,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
  },
  mapControlButtonActive: {
    backgroundColor: AMBER_PRIMARY,
  },
  userLocationMarker: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: POLICE_BLUE,
    borderWidth: 3,
    borderColor: TEXT_LIGHT,
    justifyContent: 'center',
    alignItems: 'center',
  },
  userLocationDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: TEXT_LIGHT,
  },
  alertMarker: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: TEXT_LIGHT,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
  },
  sightingMarker: {
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: AMBER_PRIMARY,
  },
  calloutContainer: {
    backgroundColor: BACKGROUND_DARK,
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: AMBER_PRIMARY,
    minWidth: 150,
  },
  calloutTitle: {
    color: AMBER_PRIMARY,
    fontSize: 14,
    fontWeight: '700',
  },
  calloutAge: {
    color: TEXT_LIGHT,
    fontSize: 12,
    marginTop: 2,
  },
  calloutLocation: {
    color: TEXT_LIGHT,
    fontSize: 11,
    opacity: 0.7,
    marginTop: 2,
  },
  sidebar: {
    position: 'absolute',
    top: 20,
    left: 20,
    width: width * 0.35,
    maxWidth: 200,
    backgroundColor: 'rgba(26, 26, 46, 0.95)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: AMBER_PRIMARY,
    padding: 10,
    maxHeight: height * 0.6,
  },
  sidebarHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 143, 0, 0.3)',
  },
  sidebarTitle: {
    color: TEXT_LIGHT,
    fontSize: 14,
    fontWeight: '600',
  },
  sidebarCount: {
    color: AMBER_PRIMARY,
    fontSize: 14,
    fontWeight: '700',
  },
  sidebarItem: {
    flexDirection: 'row',
    gap: 8,
    padding: 8,
    borderRadius: 8,
    marginBottom: 5,
  },
  sidebarItemSelected: {
    backgroundColor: 'rgba(255, 143, 0, 0.2)',
    borderWidth: 1,
    borderColor: AMBER_PRIMARY,
  },
  sidebarItemImage: {
    width: 40,
    height: 40,
    borderRadius: 6,
    overflow: 'hidden',
  },
  sidebarItemImagePic: {
    width: '100%',
    height: '100%',
  },
  sidebarItemImagePlaceholder: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  sidebarItemInfo: {
    flex: 1,
  },
  sidebarItemName: {
    color: TEXT_LIGHT,
    fontSize: 12,
    fontWeight: '600',
  },
  sidebarItemLocation: {
    color: TEXT_LIGHT,
    fontSize: 10,
    opacity: 0.7,
    marginTop: 2,
  },
  sidebarItemTime: {
    color: AMBER_PRIMARY,
    fontSize: 9,
    marginTop: 2,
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
    width: width * 0.8,
    maxWidth: 400,
    borderWidth: 1,
    borderColor: AMBER_PRIMARY,
  },
  alertModalContent: {
    width: width * 0.9,
    maxWidth: 500,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: TEXT_LIGHT,
    textAlign: 'center',
    marginBottom: 20,
  },
  mapTypeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 15,
    borderRadius: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 143, 0, 0.3)',
  },
  mapTypeButtonActive: {
    backgroundColor: AMBER_PRIMARY,
  },
  mapTypeText: {
    fontSize: 16,
    color: AMBER_PRIMARY,
  },
  mapTypeTextActive: {
    color: TEXT_DARK,
    fontWeight: '600',
  },
  modalCancelButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    justifyContent: 'center',
    marginTop: 10,
  },
  modalCancelText: {
    color: TEXT_LIGHT,
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
    flex: 1,
  },
  alertModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  alertModalBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: AMBER_PRIMARY,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 15,
    gap: 5,
  },
  alertModalBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: TEXT_DARK,
  },
  alertModalBody: {
    gap: 15,
  },
  alertModalImageContainer: {
    width: '100%',
    height: 150,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: INPUT_BACKGROUND,
  },
  alertModalImage: {
    width: '100%',
    height: '100%',
  },
  alertModalImagePlaceholder: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  alertModalInfo: {
    alignItems: 'center',
  },
  alertModalName: {
    fontSize: 22,
    fontWeight: '800',
    color: TEXT_LIGHT,
  },
  alertModalGender: {
    fontSize: 14,
    color: TEXT_LIGHT,
    opacity: 0.8,
    marginTop: 2,
  },
  alertModalCase: {
    fontSize: 12,
    color: AMBER_PRIMARY,
    marginTop: 4,
  },
  alertModalDetails: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    padding: 12,
    borderRadius: 8,
    gap: 8,
  },
  alertModalDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  alertModalDetailText: {
    color: TEXT_LIGHT,
    fontSize: 13,
    flex: 1,
  },
  sightingsSection: {
    marginTop: 5,
  },
  sightingsTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: AMBER_PRIMARY,
    marginBottom: 8,
  },
  sightingItem: {
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    padding: 10,
    borderRadius: 8,
    marginBottom: 6,
    borderWidth: 1,
    borderColor: 'rgba(255, 143, 0, 0.2)',
  },
  sightingHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 4,
  },
  sightingTime: {
    color: AMBER_PRIMARY,
    fontSize: 11,
    fontWeight: '600',
  },
  sightingDescription: {
    color: TEXT_LIGHT,
    fontSize: 12,
    marginBottom: 4,
  },
  sightingReporter: {
    color: TEXT_LIGHT,
    fontSize: 10,
    opacity: 0.6,
  },
  alertModalActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 10,
  },
  alertModalButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 8,
  },
  directionsButton: {
    backgroundColor: POLICE_BLUE,
  },
  directionsButtonText: {
    color: TEXT_DARK,
    fontSize: 14,
    fontWeight: '600',
  },
  reportButton: {
    backgroundColor: AMBER_PRIMARY,
  },
  reportButtonText: {
    color: TEXT_DARK,
    fontSize: 14,
    fontWeight: '600',
  },
});

export default MapScreen;
