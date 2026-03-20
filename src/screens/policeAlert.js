import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  SafeAreaView,
  Dimensions,
  ScrollView,
  Alert,
  Modal,
  TextInput,
  StatusBar,
} from 'react-native';
import Icon from 'react-native-vector-icons/FontAwesome';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import AntDesign from 'react-native-vector-icons/AntDesign';
import FontAwesome5 from 'react-native-vector-icons/FontAwesome5';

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

// Mock data for police alerts
const MOCK_POLICE_ALERTS = {
  1: {
    id: '1',
    childName: 'Emma Watson',
    age: 7,
    gender: 'Female',
    height: '4\'2"',
    weight: '55 lbs',
    hairColor: 'Brown',
    eyeColor: 'Blue',
    lastSeen: '2024-03-05 14:30',
    lastSeenDate: 'March 5, 2024',
    lastSeenTime: '2:30 PM',
    location: 'Central Park, near Bethesda Fountain, New York, NY',
    description:
      'Emma was last seen playing near the fountain. She was wearing a pink dress with white sneakers. She has a small birthmark on her left cheek.',
    clothing: 'Pink dress, white sneakers, blue hair ribbon',
    distinguishingFeatures:
      'Small heart-shaped birthmark on left cheek, dimples when smiling',
    image:
      'https://images.unsplash.com/photo-1519058082700-08a0b56da9b4?ixlib=rb-1.2.1&auto=format&fit=crop&w=500&q=80',
    caseId: 'AMB-2024-001',
    status: 'active',
    risk: 'ENDANGERED',
    issuedBy: 'NYPD Missing Persons Unit',
    issuedDate: 'March 5, 2024',
    issuedOfficer: 'Officer Michael Chen',
    badgeNumber: 'NYPD-12345',
    contactNumber: '1-800-555-0123',
    coordinates: {
      latitude: 40.785091,
      longitude: -73.968285,
    },
    additionalImages: [
      'https://images.unsplash.com/photo-1546548970-71785318a17b?ixlib=rb-1.2.1&auto=format&fit=crop&w=500&q=80',
      'https://images.unsplash.com/photo-1590642916589-592bca10dfbf?ixlib=rb-1.2.1&auto=format&fit=crop&w=500&q=80',
    ],
    reports: [
      {
        id: 'r1',
        reporter: 'John Doe',
        phone: '9876543210',
        location: 'Central Park West',
        time: '2024-03-05 15:30',
        description: 'Saw child walking towards subway',
        status: 'pending',
      },
      {
        id: 'r2',
        reporter: 'Jane Smith',
        phone: '9876543211',
        location: 'Columbus Circle',
        time: '2024-03-05 16:15',
        description: 'Child spotted with adult female',
        status: 'reviewed',
      },
    ],
    dispatchUnits: [
      { unit: 'Unit 7', status: 'Searching', lastUpdate: '5 min ago' },
      { unit: 'K-9 Unit', status: 'Tracking', lastUpdate: '10 min ago' },
    ],
  },
  2: {
    id: '2',
    childName: 'James Smith',
    age: 9,
    gender: 'Male',
    height: '4\'5"',
    weight: '65 lbs',
    hairColor: 'Black',
    eyeColor: 'Brown',
    lastSeen: '2024-03-05 11:15',
    lastSeenDate: 'March 5, 2024',
    lastSeenTime: '11:15 AM',
    location: 'Times Square, near the TKTS booth, New York, NY',
    description:
      'James was last seen with his father near the TKTS booth. He was wearing a blue shirt and jeans. He may be wearing a blue Yankees cap.',
    clothing: 'Blue t-shirt, blue jeans, white sneakers, blue Yankees cap',
    distinguishingFeatures:
      'Scar on right knee from bike accident, freckles on nose',
    image:
      'https://images.unsplash.com/photo-1503919545889-aef636e10ad4?ixlib=rb-1.2.1&auto=format&fit=crop&w=500&q=80',
    caseId: 'AMB-2024-002',
    status: 'active',
    risk: 'HIGH',
    issuedBy: 'NYPD Missing Persons Unit',
    issuedDate: 'March 5, 2024',
    issuedOfficer: 'Officer Sarah Johnson',
    badgeNumber: 'NYPD-12346',
    contactNumber: '1-800-555-0124',
    coordinates: {
      latitude: 40.758896,
      longitude: -73.98513,
    },
    additionalImages: [
      'https://images.unsplash.com/photo-1503454537195-1dcabb73ffb9?ixlib=rb-1.2.1&auto=format&fit=crop&w=500&q=80',
    ],
    reports: [
      {
        id: 'r3',
        reporter: 'Robert Brown',
        phone: '9876543212',
        location: 'Broadway & 42nd St',
        time: '2024-03-05 12:30',
        description: 'Child seen near subway entrance',
        status: 'pending',
      },
    ],
    dispatchUnits: [
      { unit: 'Unit 12', status: 'Searching', lastUpdate: '2 min ago' },
    ],
  },
  3: {
    id: '3',
    childName: 'Sophia Johnson',
    age: 5,
    gender: 'Female',
    height: '3\'8"',
    weight: '42 lbs',
    hairColor: 'Blonde',
    eyeColor: 'Green',
    lastSeen: '2024-03-05 09:45',
    lastSeenDate: 'March 5, 2024',
    lastSeenTime: '9:45 AM',
    location: 'Brooklyn Bridge Park, Pier 1, Brooklyn, NY',
    description:
      'Sophia was last seen playing on the playground at Pier 1. She was wearing a red jacket with hearts on it. She has a small stuffed bunny with her.',
    clothing: 'Red jacket with hearts, pink leggings, purple rain boots',
    distinguishingFeatures:
      'Missing front tooth, carries a stuffed bunny named "Cotton"',
    image:
      'https://images.unsplash.com/photo-1544717305-2782549b5136?ixlib=rb-1.2.1&auto=format&fit=crop&w=500&q=80',
    caseId: 'AMB-2024-003',
    status: 'active',
    risk: 'CRITICAL',
    issuedBy: 'NYPD Missing Persons Unit',
    issuedDate: 'March 5, 2024',
    issuedOfficer: 'Officer David Williams',
    badgeNumber: 'NYPD-12347',
    contactNumber: '1-800-555-0125',
    coordinates: {
      latitude: 40.702068,
      longitude: -73.996664,
    },
    additionalImages: [],
    reports: [],
    dispatchUnits: [
      { unit: 'Unit 4', status: 'Searching', lastUpdate: '1 min ago' },
      { unit: 'Marine Unit', status: 'Patrolling', lastUpdate: '5 min ago' },
      { unit: 'Helicopter', status: 'Aerial search', lastUpdate: '3 min ago' },
    ],
  },
};

const PoliceAlertDetails = ({ navigation, route }) => {
  const { alertId } = route.params;
  const [alert, setAlert] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showResolveModal, setShowResolveModal] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [showDispatchModal, setShowDispatchModal] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const [showImageModal, setShowImageModal] = useState(false);
  const [selectedReport, setSelectedReport] = useState(null);
  const [showReportDetailModal, setShowReportDetailModal] = useState(false);

  // Resolve form state
  const [resolveForm, setResolveForm] = useState({
    resolution: '',
    notes: '',
    timeFound: new Date().toISOString().slice(0, 16),
    locationFound: '',
  });

  // Dispatch form state
  const [dispatchForm, setDispatchForm] = useState({
    unitId: '',
    instructions: '',
  });

  useEffect(() => {
    // In a real app, you would fetch from API
    setTimeout(() => {
      setAlert(MOCK_POLICE_ALERTS[alertId] || MOCK_POLICE_ALERTS['1']);
      setLoading(false);
    }, 500);
  }, [alertId]);

  const getRiskColor = risk => {
    switch (risk) {
      case 'CRITICAL':
        return '#FF0000';
      case 'HIGH':
        return '#FF4500';
      case 'ENDANGERED':
        return '#FF8F00';
      default:
        return AMBER_PRIMARY;
    }
  };

  const getReportStatusColor = status => {
    switch (status) {
      case 'pending':
        return '#FF8F00';
      case 'reviewed':
        return '#4A90E2';
      case 'actioned':
        return '#4CAF50';
      default:
        return '#FF8F00';
    }
  };

  const handleMarkResolved = () => {
    setShowResolveModal(true);
  };

  const handleResolveSubmit = () => {
    if (!resolveForm.resolution) {
      Alert.alert('Error', 'Please select a resolution type');
      return;
    }

    Alert.alert(
      'Alert Resolved',
      `Case #${alert.caseId} has been marked as resolved.`,
      [
        {
          text: 'OK',
          onPress: () => {
            setShowResolveModal(false);
            navigation.goBack();
          },
        },
      ],
    );
  };

  const handleDispatchUnit = () => {
    setShowDispatchModal(true);
  };

  const handleDispatchSubmit = () => {
    if (!dispatchForm.unitId) {
      Alert.alert('Error', 'Please select a unit to dispatch');
      return;
    }

    Alert.alert(
      'Unit Dispatched',
      `Unit has been dispatched to the location.`,
      [{ text: 'OK', onPress: () => setShowDispatchModal(false) }],
    );
  };

  const handleViewReport = report => {
    setSelectedReport(report);
    setShowReportDetailModal(true);
  };

  const handleUpdateReportStatus = (reportId, newStatus) => {
    Alert.alert(
      'Report Status Updated',
      `Report status has been updated to ${newStatus}.`,
      [{ text: 'OK' }],
    );
    setShowReportDetailModal(false);
  };

  const handleBroadcast = () => {
    Alert.alert(
      'Broadcast Alert',
      'AMBER Alert broadcast has been sent to all nearby devices.',
      [{ text: 'OK' }],
    );
  };

  const handleCallReporter = phone => {
    // In real app, use Linking to make call
    Alert.alert('Call', `Calling ${phone}...`);
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <MaterialCommunityIcons name="alert" size={50} color={AMBER_PRIMARY} />
        <Text style={styles.loadingText}>Loading alert details...</Text>
      </View>
    );
  }

  if (!alert) {
    return (
      <View style={styles.errorContainer}>
        <MaterialCommunityIcons
          name="alert-circle"
          size={50}
          color={AMBER_PRIMARY}
        />
        <Text style={styles.errorText}>Alert not found</Text>
        <TouchableOpacity
          style={styles.errorButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.errorButtonText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // Resolve Modal
  const ResolveModal = () => (
    <Modal
      visible={showResolveModal}
      animationType="slide"
      onRequestClose={() => setShowResolveModal(false)}
    >
      <SafeAreaView style={styles.modalContainer}>
        <View style={styles.modalHeader}>
          <TouchableOpacity onPress={() => setShowResolveModal(false)}>
            <AntDesign name="close" size={24} color={TEXT_LIGHT} />
          </TouchableOpacity>
          <Text style={styles.modalHeaderTitle}>Resolve Alert</Text>
          <View style={{ width: 24 }} />
        </View>

        <ScrollView style={styles.modalBody}>
          <View style={styles.alertSummaryCard}>
            <Image
              source={{ uri: alert.image }}
              style={styles.alertSummaryImage}
            />
            <View style={styles.alertSummaryInfo}>
              <Text style={styles.alertSummaryName}>
                {alert.childName}, {alert.age}
              </Text>
              <Text style={styles.alertSummaryCase}>Case: {alert.caseId}</Text>
            </View>
          </View>

          <View style={styles.modalSection}>
            <Text style={styles.modalSectionTitle}>
              <MaterialCommunityIcons
                name="check-circle"
                size={16}
                color={AMBER_PRIMARY}
              />{' '}
              Resolution Type
            </Text>

            <View style={styles.resolutionOptions}>
              <TouchableOpacity
                style={[
                  styles.resolutionOption,
                  resolveForm.resolution === 'found' &&
                    styles.resolutionOptionSelected,
                ]}
                onPress={() =>
                  setResolveForm({ ...resolveForm, resolution: 'found' })
                }
              >
                <MaterialCommunityIcons
                  name="account-check"
                  size={24}
                  color={
                    resolveForm.resolution === 'found'
                      ? TEXT_DARK
                      : AMBER_PRIMARY
                  }
                />
                <Text
                  style={[
                    styles.resolutionOptionText,
                    resolveForm.resolution === 'found' &&
                      styles.resolutionOptionTextSelected,
                  ]}
                >
                  Child Found Safe
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.resolutionOption,
                  resolveForm.resolution === 'unfounded' &&
                    styles.resolutionOptionSelected,
                ]}
                onPress={() =>
                  setResolveForm({ ...resolveForm, resolution: 'unfounded' })
                }
              >
                <MaterialCommunityIcons
                  name="close-circle"
                  size={24}
                  color={
                    resolveForm.resolution === 'unfounded'
                      ? TEXT_DARK
                      : AMBER_PRIMARY
                  }
                />
                <Text
                  style={[
                    styles.resolutionOptionText,
                    resolveForm.resolution === 'unfounded' &&
                      styles.resolutionOptionTextSelected,
                  ]}
                >
                  Unfounded Report
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.resolutionOption,
                  resolveForm.resolution === 'other' &&
                    styles.resolutionOptionSelected,
                ]}
                onPress={() =>
                  setResolveForm({ ...resolveForm, resolution: 'other' })
                }
              >
                <MaterialCommunityIcons
                  name="dots-horizontal"
                  size={24}
                  color={
                    resolveForm.resolution === 'other'
                      ? TEXT_DARK
                      : AMBER_PRIMARY
                  }
                />
                <Text
                  style={[
                    styles.resolutionOptionText,
                    resolveForm.resolution === 'other' &&
                      styles.resolutionOptionTextSelected,
                  ]}
                >
                  Other
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.modalSection}>
            <Text style={styles.modalSectionTitle}>
              <Icon name="map-marker" size={16} color={AMBER_PRIMARY} />{' '}
              Location Found
            </Text>
            <TextInput
              style={styles.modalInput}
              placeholder="Enter location where child was found"
              placeholderTextColor="rgba(255, 255, 255, 0.5)"
              value={resolveForm.locationFound}
              onChangeText={text =>
                setResolveForm({ ...resolveForm, locationFound: text })
              }
            />
          </View>

          <View style={styles.modalSection}>
            <Text style={styles.modalSectionTitle}>
              <Icon name="clock-o" size={16} color={AMBER_PRIMARY} /> Time Found
            </Text>
            <TextInput
              style={styles.modalInput}
              placeholder="YYYY-MM-DD HH:MM"
              placeholderTextColor="rgba(255, 255, 255, 0.5)"
              value={resolveForm.timeFound}
              onChangeText={text =>
                setResolveForm({ ...resolveForm, timeFound: text })
              }
            />
          </View>

          <View style={styles.modalSection}>
            <Text style={styles.modalSectionTitle}>
              <Icon name="file-text" size={16} color={AMBER_PRIMARY} />{' '}
              Additional Notes
            </Text>
            <TextInput
              style={[styles.modalInput, styles.modalTextArea]}
              placeholder="Enter any additional information"
              placeholderTextColor="rgba(255, 255, 255, 0.5)"
              multiline
              numberOfLines={4}
              value={resolveForm.notes}
              onChangeText={text =>
                setResolveForm({ ...resolveForm, notes: text })
              }
            />
          </View>

          <View style={styles.modalActions}>
            <TouchableOpacity
              style={[styles.modalActionButton, styles.modalCancelButton]}
              onPress={() => setShowResolveModal(false)}
            >
              <Text style={styles.modalCancelText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.modalActionButton, styles.modalResolveButton]}
              onPress={handleResolveSubmit}
            >
              <Text style={styles.modalResolveText}>Mark Resolved</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );

  // Dispatch Modal
  const DispatchModal = () => (
    <Modal
      visible={showDispatchModal}
      animationType="slide"
      onRequestClose={() => setShowDispatchModal(false)}
    >
      <SafeAreaView style={styles.modalContainer}>
        <View style={styles.modalHeader}>
          <TouchableOpacity onPress={() => setShowDispatchModal(false)}>
            <AntDesign name="close" size={24} color={TEXT_LIGHT} />
          </TouchableOpacity>
          <Text style={styles.modalHeaderTitle}>Dispatch Unit</Text>
          <View style={{ width: 24 }} />
        </View>

        <ScrollView style={styles.modalBody}>
          <View style={styles.modalSection}>
            <Text style={styles.modalSectionTitle}>
              <MaterialCommunityIcons
                name="police"
                size={16}
                color={AMBER_PRIMARY}
              />{' '}
              Select Unit
            </Text>

            <TouchableOpacity style={styles.unitSelector}>
              <Text style={styles.unitSelectorText}>Unit 7 - Patrol Car</Text>
              <Icon name="chevron-down" size={16} color={AMBER_PRIMARY} />
            </TouchableOpacity>
          </View>

          <View style={styles.modalSection}>
            <Text style={styles.modalSectionTitle}>
              <Icon name="map-marker" size={16} color={AMBER_PRIMARY} />{' '}
              Destination
            </Text>
            <Text style={styles.destinationText}>{alert.location}</Text>
          </View>

          <View style={styles.modalSection}>
            <Text style={styles.modalSectionTitle}>
              <Icon name="file-text" size={16} color={AMBER_PRIMARY} />{' '}
              Instructions
            </Text>
            <TextInput
              style={[styles.modalInput, styles.modalTextArea]}
              placeholder="Enter dispatch instructions"
              placeholderTextColor="rgba(255, 255, 255, 0.5)"
              multiline
              numberOfLines={4}
              value={dispatchForm.instructions}
              onChangeText={text =>
                setDispatchForm({ ...dispatchForm, instructions: text })
              }
            />
          </View>

          <View style={styles.modalActions}>
            <TouchableOpacity
              style={[styles.modalActionButton, styles.modalCancelButton]}
              onPress={() => setShowDispatchModal(false)}
            >
              <Text style={styles.modalCancelText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.modalActionButton, styles.modalDispatchButton]}
              onPress={handleDispatchSubmit}
            >
              <Text style={styles.modalDispatchText}>Dispatch Unit</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );

  // Report Detail Modal
  const ReportDetailModal = () => (
    <Modal
      visible={showReportDetailModal}
      animationType="slide"
      onRequestClose={() => setShowReportDetailModal(false)}
    >
      <SafeAreaView style={styles.modalContainer}>
        <View style={styles.modalHeader}>
          <TouchableOpacity onPress={() => setShowReportDetailModal(false)}>
            <AntDesign name="close" size={24} color={TEXT_LIGHT} />
          </TouchableOpacity>
          <Text style={styles.modalHeaderTitle}>Report Details</Text>
          <View style={{ width: 24 }} />
        </View>

        {selectedReport && (
          <ScrollView style={styles.modalBody}>
            <View style={styles.reportDetailCard}>
              <View style={styles.reportDetailHeader}>
                <View
                  style={[
                    styles.reportStatusBadge,
                    {
                      backgroundColor: getReportStatusColor(
                        selectedReport.status,
                      ),
                    },
                  ]}
                >
                  <Text style={styles.reportStatusText}>
                    {selectedReport.status.toUpperCase()}
                  </Text>
                </View>
              </View>

              <View style={styles.reportDetailRow}>
                <Icon name="user" size={16} color={AMBER_PRIMARY} />
                <Text style={styles.reportDetailLabel}>Reporter:</Text>
                <Text style={styles.reportDetailValue}>
                  {selectedReport.reporter}
                </Text>
              </View>

              <View style={styles.reportDetailRow}>
                <Icon name="phone" size={16} color={AMBER_PRIMARY} />
                <Text style={styles.reportDetailLabel}>Phone:</Text>
                <Text style={styles.reportDetailValue}>
                  {selectedReport.phone}
                </Text>
              </View>

              <View style={styles.reportDetailRow}>
                <Icon name="map-marker" size={16} color={AMBER_PRIMARY} />
                <Text style={styles.reportDetailLabel}>Location:</Text>
                <Text style={styles.reportDetailValue}>
                  {selectedReport.location}
                </Text>
              </View>

              <View style={styles.reportDetailRow}>
                <Icon name="clock-o" size={16} color={AMBER_PRIMARY} />
                <Text style={styles.reportDetailLabel}>Time:</Text>
                <Text style={styles.reportDetailValue}>
                  {selectedReport.time}
                </Text>
              </View>

              <View style={styles.reportDescription}>
                <Text style={styles.reportDescriptionLabel}>Description:</Text>
                <Text style={styles.reportDescriptionText}>
                  {selectedReport.description}
                </Text>
              </View>

              <View style={styles.reportActions}>
                <TouchableOpacity
                  style={[styles.reportActionButton, styles.reportCallButton]}
                  onPress={() => handleCallReporter(selectedReport.phone)}
                >
                  <Icon name="phone" size={16} color={TEXT_DARK} />
                  <Text style={styles.reportActionText}>Call</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.reportActionButton,
                    styles.reportMarkReviewedButton,
                  ]}
                  onPress={() =>
                    handleUpdateReportStatus(selectedReport.id, 'reviewed')
                  }
                >
                  <MaterialCommunityIcons
                    name="eye-check"
                    size={16}
                    color={TEXT_DARK}
                  />
                  <Text style={styles.reportActionText}>Mark Reviewed</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.reportActionButton,
                    styles.reportMarkActionedButton,
                  ]}
                  onPress={() =>
                    handleUpdateReportStatus(selectedReport.id, 'actioned')
                  }
                >
                  <MaterialCommunityIcons
                    name="check-circle"
                    size={16}
                    color={TEXT_DARK}
                  />
                  <Text style={styles.reportActionText}>Mark Actioned</Text>
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        )}
      </SafeAreaView>
    </Modal>
  );

  // Image View Modal
  const ImageViewModal = () => (
    <Modal
      visible={showImageModal}
      transparent={true}
      animationType="fade"
      onRequestClose={() => setShowImageModal(false)}
    >
      <View style={styles.imageModalOverlay}>
        <TouchableOpacity
          style={styles.imageModalClose}
          onPress={() => setShowImageModal(false)}
        >
          <AntDesign name="closecircle" size={30} color={TEXT_LIGHT} />
        </TouchableOpacity>
        <Image
          source={{ uri: selectedImage }}
          style={styles.imageModalImage}
          resizeMode="contain"
        />
      </View>
    </Modal>
  );

  return (
    <>
      <StatusBar barStyle="light-content" backgroundColor={BACKGROUND_DARK} />
      <SafeAreaView style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.backButton}
          >
            <AntDesign name="arrowleft" size={24} color={TEXT_LIGHT} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Alert Details</Text>
          <TouchableOpacity
            onPress={handleBroadcast}
            style={styles.broadcastButton}
          >
            <MaterialCommunityIcons
              name="bullhorn"
              size={22}
              color={TEXT_LIGHT}
            />
          </TouchableOpacity>
        </View>

        {/* Alert Siren Bar */}
        <View style={styles.sirenBar}>
          <View style={styles.sirenStripe} />
          <View style={[styles.sirenStripe, styles.sirenStripeMiddle]} />
          <View style={styles.sirenStripe} />
        </View>

        <ScrollView showsVerticalScrollIndicator={false}>
          {/* Risk Banner */}
          <View
            style={[
              styles.riskBanner,
              { backgroundColor: getRiskColor(alert.risk) },
            ]}
          >
            <MaterialCommunityIcons
              name="alert-decagram"
              size={20}
              color={TEXT_DARK}
            />
            <Text style={styles.riskBannerText}>{alert.risk} RISK LEVEL</Text>
          </View>

          {/* Main Image */}
          <TouchableOpacity
            style={styles.mainImageContainer}
            onPress={() => {
              setSelectedImage(alert.image);
              setShowImageModal(true);
            }}
          >
            <Image source={{ uri: alert.image }} style={styles.mainImage} />
            <View style={styles.imageZoomHint}>
              <AntDesign name="zoom-in" size={20} color={TEXT_LIGHT} />
            </View>
          </TouchableOpacity>

          {/* Case Info */}
          <View style={styles.caseInfoContainer}>
            <View style={styles.caseIdContainer}>
              <MaterialCommunityIcons
                name="file-document"
                size={16}
                color={AMBER_PRIMARY}
              />
              <Text style={styles.caseIdText}>Case #{alert.caseId}</Text>
            </View>
            <View style={styles.statusContainer}>
              <View style={styles.statusDot} />
              <Text style={styles.statusText}>ACTIVE</Text>
            </View>
          </View>

          {/* Police Action Buttons */}
          <View style={styles.policeActionButtons}>
            <TouchableOpacity
              style={styles.policeActionButton}
              onPress={handleMarkResolved}
            >
              <MaterialCommunityIcons
                name="check-circle"
                size={20}
                color={TEXT_DARK}
              />
              <Text style={styles.policeActionButtonText}>Mark Resolved</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.policeActionButton}
              onPress={handleDispatchUnit}
            >
              <MaterialCommunityIcons name="car" size={20} color={TEXT_DARK} />
              <Text style={styles.policeActionButtonText}>Dispatch Unit</Text>
            </TouchableOpacity>
          </View>

          {/* Child Info Card */}
          <View style={styles.infoCard}>
            <Text style={styles.infoCardTitle}>CHILD INFORMATION</Text>

            <View style={styles.infoRow}>
              <View style={styles.infoItem}>
                <Text style={styles.infoLabel}>Full Name</Text>
                <Text style={styles.infoValue}>{alert.childName}</Text>
              </View>
              <View style={styles.infoItem}>
                <Text style={styles.infoLabel}>Age</Text>
                <Text style={styles.infoValue}>{alert.age} years</Text>
              </View>
            </View>

            <View style={styles.infoRow}>
              <View style={styles.infoItem}>
                <Text style={styles.infoLabel}>Gender</Text>
                <Text style={styles.infoValue}>{alert.gender}</Text>
              </View>
              <View style={styles.infoItem}>
                <Text style={styles.infoLabel}>Height</Text>
                <Text style={styles.infoValue}>{alert.height}</Text>
              </View>
            </View>

            <View style={styles.infoRow}>
              <View style={styles.infoItem}>
                <Text style={styles.infoLabel}>Weight</Text>
                <Text style={styles.infoValue}>{alert.weight}</Text>
              </View>
              <View style={styles.infoItem}>
                <Text style={styles.infoLabel}>Hair Color</Text>
                <Text style={styles.infoValue}>{alert.hairColor}</Text>
              </View>
            </View>

            <View style={styles.infoRow}>
              <View style={styles.infoItem}>
                <Text style={styles.infoLabel}>Eye Color</Text>
                <Text style={styles.infoValue}>{alert.eyeColor}</Text>
              </View>
            </View>
          </View>

          {/* Last Seen Card */}
          <View style={styles.infoCard}>
            <Text style={styles.infoCardTitle}>LAST SEEN</Text>

            <View style={styles.infoRow}>
              <View style={styles.infoItem}>
                <Text style={styles.infoLabel}>Date</Text>
                <Text style={styles.infoValue}>{alert.lastSeenDate}</Text>
              </View>
              <View style={styles.infoItem}>
                <Text style={styles.infoLabel}>Time</Text>
                <Text style={styles.infoValue}>{alert.lastSeenTime}</Text>
              </View>
            </View>

            <View style={styles.locationContainer}>
              <Icon name="map-marker" size={16} color={AMBER_PRIMARY} />
              <Text style={styles.locationText}>{alert.location}</Text>
            </View>

            <TouchableOpacity
              style={styles.mapButton}
              onPress={() =>
                navigation.navigate('MapScreen', { alertId: alert.id })
              }
            >
              <Icon name="map" size={16} color={TEXT_DARK} />
              <Text style={styles.mapButtonText}>View on Map</Text>
            </TouchableOpacity>
          </View>

          {/* Description Card */}
          <View style={styles.infoCard}>
            <Text style={styles.infoCardTitle}>DESCRIPTION</Text>
            <Text style={styles.descriptionText}>{alert.description}</Text>
          </View>

          {/* Clothing Card */}
          <View style={styles.infoCard}>
            <Text style={styles.infoCardTitle}>CLOTHING</Text>
            <Text style={styles.descriptionText}>{alert.clothing}</Text>
          </View>

          {/* Distinguishing Features Card */}
          <View style={styles.infoCard}>
            <Text style={styles.infoCardTitle}>DISTINGUISHING FEATURES</Text>
            <Text style={styles.descriptionText}>
              {alert.distinguishingFeatures}
            </Text>
          </View>

          {/* Additional Images */}
          {alert.additionalImages && alert.additionalImages.length > 0 && (
            <View style={styles.infoCard}>
              <Text style={styles.infoCardTitle}>ADDITIONAL PHOTOS</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.additionalImagesContainer}
              >
                {alert.additionalImages.map((img, index) => (
                  <TouchableOpacity
                    key={index}
                    onPress={() => {
                      setSelectedImage(img);
                      setShowImageModal(true);
                    }}
                  >
                    <Image
                      source={{ uri: img }}
                      style={styles.additionalImage}
                    />
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}

          {/* Dispatch Units Card */}
          <View style={styles.infoCard}>
            <Text style={styles.infoCardTitle}>
              <MaterialCommunityIcons
                name="police"
                size={16}
                color={AMBER_PRIMARY}
              />{' '}
              DISPATCHED UNITS
            </Text>
            {alert.dispatchUnits.map((unit, index) => (
              <View key={index} style={styles.unitItem}>
                <View style={styles.unitInfo}>
                  <MaterialCommunityIcons
                    name="car"
                    size={16}
                    color={AMBER_PRIMARY}
                  />
                  <Text style={styles.unitName}>{unit.unit}</Text>
                </View>
                <View style={styles.unitStatus}>
                  <Text style={styles.unitStatusText}>{unit.status}</Text>
                  <Text style={styles.unitUpdate}>{unit.lastUpdate}</Text>
                </View>
              </View>
            ))}
          </View>

          {/* Citizen Reports Card */}
          <View style={styles.infoCard}>
            <Text style={styles.infoCardTitle}>
              <Icon name="users" size={16} color={AMBER_PRIMARY} /> CITIZEN
              REPORTS
            </Text>
            {alert.reports.length > 0 ? (
              alert.reports.map((report, index) => (
                <TouchableOpacity
                  key={index}
                  style={styles.reportItem}
                  onPress={() => handleViewReport(report)}
                >
                  <View style={styles.reportItemHeader}>
                    <View
                      style={[
                        styles.reportItemStatus,
                        {
                          backgroundColor: getReportStatusColor(report.status),
                        },
                      ]}
                    >
                      <Text style={styles.reportItemStatusText}>
                        {report.status}
                      </Text>
                    </View>
                    <Text style={styles.reportItemTime}>{report.time}</Text>
                  </View>
                  <Text style={styles.reportItemReporter}>
                    {report.reporter}
                  </Text>
                  <Text style={styles.reportItemLocation}>
                    {report.location}
                  </Text>
                </TouchableOpacity>
              ))
            ) : (
              <Text style={styles.noReportsText}>No citizen reports yet</Text>
            )}
          </View>

          {/* Issued By Card */}
          <View style={styles.infoCard}>
            <Text style={styles.infoCardTitle}>ISSUED BY</Text>
            <Text style={styles.issuedByText}>{alert.issuedBy}</Text>
            <Text style={styles.issuedOfficerText}>
              Officer: {alert.issuedOfficer}
            </Text>
            <Text style={styles.issuedBadgeText}>
              Badge: {alert.badgeNumber}
            </Text>
            <Text style={styles.issuedDateText}>
              Issued on {alert.issuedDate}
            </Text>
          </View>

          {/* Contact Button */}
          <TouchableOpacity style={styles.contactButton}>
            <Icon name="phone" size={20} color={TEXT_DARK} />
            <Text style={styles.contactButtonText}>
              Call Contact: {alert.contactNumber}
            </Text>
          </TouchableOpacity>
        </ScrollView>

        {/* Modals */}
        <ResolveModal />
        <DispatchModal />
        <ReportDetailModal />
        <ImageViewModal />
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
    flex: 1,
    backgroundColor: BACKGROUND_DARK,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorText: {
    color: TEXT_LIGHT,
    fontSize: 18,
    marginTop: 10,
    marginBottom: 20,
  },
  errorButton: {
    backgroundColor: AMBER_PRIMARY,
    paddingHorizontal: 30,
    paddingVertical: 12,
    borderRadius: 8,
  },
  errorButtonText: {
    color: TEXT_DARK,
    fontSize: 16,
    fontWeight: '600',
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
  broadcastButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 143, 0, 0.2)',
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
  riskBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 20,
  },
  riskBannerText: {
    color: TEXT_DARK,
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 1,
  },
  mainImageContainer: {
    width: '100%',
    height: 250,
    position: 'relative',
  },
  mainImage: {
    width: '100%',
    height: '100%',
  },
  imageZoomHint: {
    position: 'absolute',
    bottom: 10,
    right: 10,
    backgroundColor: 'rgba(0,0,0,0.5)',
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: AMBER_PRIMARY,
  },
  caseInfoContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: 'rgba(0,0,0,0.2)',
  },
  caseIdContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  caseIdText: {
    color: TEXT_LIGHT,
    fontSize: 14,
    fontWeight: '600',
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255, 143, 0, 0.2)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#4CAF50',
  },
  statusText: {
    color: '#4CAF50',
    fontSize: 11,
    fontWeight: '700',
  },
  policeActionButtons: {
    flexDirection: 'row',
    gap: 10,
    marginHorizontal: 20,
    marginTop: 15,
    marginBottom: 5,
  },
  policeActionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: POLICE_BLUE,
    paddingVertical: 12,
    borderRadius: 8,
  },
  policeActionButtonText: {
    color: TEXT_DARK,
    fontSize: 14,
    fontWeight: '600',
  },
  infoCard: {
    backgroundColor: CARD_BACKGROUND,
    marginHorizontal: 20,
    marginTop: 15,
    padding: 15,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 143, 0, 0.2)',
  },
  infoCardTitle: {
    color: AMBER_PRIMARY,
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 12,
    letterSpacing: 0.5,
  },
  infoRow: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  infoItem: {
    flex: 1,
  },
  infoLabel: {
    color: TEXT_LIGHT,
    fontSize: 11,
    opacity: 0.6,
    marginBottom: 4,
  },
  infoValue: {
    color: TEXT_LIGHT,
    fontSize: 15,
    fontWeight: '500',
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
    backgroundColor: 'rgba(255, 143, 0, 0.1)',
    padding: 10,
    borderRadius: 8,
  },
  locationText: {
    color: TEXT_LIGHT,
    fontSize: 14,
    flex: 1,
  },
  mapButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: POLICE_BLUE,
    paddingVertical: 10,
    borderRadius: 8,
  },
  mapButtonText: {
    color: TEXT_DARK,
    fontSize: 14,
    fontWeight: '600',
  },
  descriptionText: {
    color: TEXT_LIGHT,
    fontSize: 14,
    lineHeight: 20,
    opacity: 0.9,
  },
  additionalImagesContainer: {
    flexDirection: 'row',
    marginTop: 5,
  },
  additionalImage: {
    width: 80,
    height: 80,
    borderRadius: 8,
    marginRight: 10,
    borderWidth: 1,
    borderColor: AMBER_PRIMARY,
  },
  unitItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 143, 0, 0.1)',
  },
  unitInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  unitName: {
    color: TEXT_LIGHT,
    fontSize: 14,
    fontWeight: '600',
  },
  unitStatus: {
    alignItems: 'flex-end',
  },
  unitStatusText: {
    color: AMBER_PRIMARY,
    fontSize: 12,
    fontWeight: '500',
  },
  unitUpdate: {
    color: TEXT_LIGHT,
    fontSize: 10,
    opacity: 0.6,
  },
  reportItem: {
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 143, 0, 0.2)',
  },
  reportItemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  reportItemStatus: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
  },
  reportItemStatusText: {
    color: TEXT_DARK,
    fontSize: 10,
    fontWeight: '700',
  },
  reportItemTime: {
    color: TEXT_LIGHT,
    fontSize: 11,
    opacity: 0.6,
  },
  reportItemReporter: {
    color: TEXT_LIGHT,
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 4,
  },
  reportItemLocation: {
    color: TEXT_LIGHT,
    fontSize: 12,
    opacity: 0.8,
  },
  noReportsText: {
    color: TEXT_LIGHT,
    fontSize: 13,
    opacity: 0.6,
    textAlign: 'center',
    paddingVertical: 15,
  },
  issuedByText: {
    color: TEXT_LIGHT,
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 4,
  },
  issuedOfficerText: {
    color: TEXT_LIGHT,
    fontSize: 13,
    opacity: 0.9,
    marginBottom: 2,
  },
  issuedBadgeText: {
    color: TEXT_LIGHT,
    fontSize: 12,
    opacity: 0.8,
    marginBottom: 4,
  },
  issuedDateText: {
    color: TEXT_LIGHT,
    fontSize: 12,
    opacity: 0.6,
    marginTop: 4,
  },
  contactButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: AMBER_PRIMARY,
    marginHorizontal: 20,
    marginTop: 20,
    marginBottom: 30,
    paddingVertical: 15,
    borderRadius: 12,
  },
  contactButtonText: {
    color: TEXT_DARK,
    fontSize: 16,
    fontWeight: '700',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: BACKGROUND_DARK,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 143, 0, 0.3)',
  },
  modalHeaderTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: TEXT_LIGHT,
  },
  modalBody: {
    flex: 1,
    padding: 20,
  },
  alertSummaryCard: {
    flexDirection: 'row',
    gap: 15,
    backgroundColor: 'rgba(255, 143, 0, 0.1)',
    padding: 12,
    borderRadius: 10,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 143, 0, 0.3)',
  },
  alertSummaryImage: {
    width: 50,
    height: 50,
    borderRadius: 8,
  },
  alertSummaryInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  alertSummaryName: {
    color: TEXT_LIGHT,
    fontSize: 16,
    fontWeight: '700',
  },
  alertSummaryCase: {
    color: AMBER_PRIMARY,
    fontSize: 12,
    marginTop: 2,
  },
  modalSection: {
    marginBottom: 20,
  },
  modalSectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: AMBER_PRIMARY,
    marginBottom: 10,
  },
  resolutionOptions: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 10,
  },
  resolutionOption: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    padding: 15,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 143, 0, 0.3)',
  },
  resolutionOptionSelected: {
    backgroundColor: AMBER_PRIMARY,
  },
  resolutionOptionText: {
    color: AMBER_PRIMARY,
    fontSize: 12,
    marginTop: 5,
    textAlign: 'center',
  },
  resolutionOptionTextSelected: {
    color: TEXT_DARK,
    fontWeight: '600',
  },
  modalInput: {
    backgroundColor: INPUT_BACKGROUND,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: TEXT_LIGHT,
    fontSize: 14,
    borderWidth: 1,
    borderColor: INPUT_BORDER,
  },
  modalTextArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 20,
    marginBottom: 30,
  },
  modalActionButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  modalCancelButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  modalCancelText: {
    color: TEXT_LIGHT,
    fontSize: 16,
    fontWeight: '600',
  },
  modalResolveButton: {
    backgroundColor: '#4CAF50',
  },
  modalResolveText: {
    color: TEXT_DARK,
    fontSize: 16,
    fontWeight: '700',
  },
  modalDispatchButton: {
    backgroundColor: POLICE_BLUE,
  },
  modalDispatchText: {
    color: TEXT_DARK,
    fontSize: 16,
    fontWeight: '700',
  },
  unitSelector: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: INPUT_BACKGROUND,
    paddingHorizontal: 15,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: INPUT_BORDER,
  },
  unitSelectorText: {
    color: TEXT_LIGHT,
    fontSize: 14,
  },
  destinationText: {
    color: TEXT_LIGHT,
    fontSize: 14,
    backgroundColor: 'rgba(255, 143, 0, 0.1)',
    padding: 10,
    borderRadius: 8,
  },
  reportDetailCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    padding: 15,
    borderRadius: 12,
  },
  reportDetailHeader: {
    alignItems: 'flex-start',
    marginBottom: 15,
  },
  reportStatusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 15,
  },
  reportStatusText: {
    color: TEXT_DARK,
    fontSize: 12,
    fontWeight: '700',
  },
  reportDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    gap: 8,
  },
  reportDetailLabel: {
    color: TEXT_LIGHT,
    fontSize: 13,
    opacity: 0.7,
    width: 70,
  },
  reportDetailValue: {
    color: TEXT_LIGHT,
    fontSize: 13,
    flex: 1,
  },
  reportDescription: {
    marginTop: 10,
    marginBottom: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.02)',
    padding: 12,
    borderRadius: 8,
  },
  reportDescriptionLabel: {
    color: AMBER_PRIMARY,
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 5,
  },
  reportDescriptionText: {
    color: TEXT_LIGHT,
    fontSize: 13,
    lineHeight: 18,
  },
  reportActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  reportActionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 10,
    borderRadius: 6,
  },
  reportCallButton: {
    backgroundColor: POLICE_BLUE,
  },
  reportMarkReviewedButton: {
    backgroundColor: AMBER_PRIMARY,
  },
  reportMarkActionedButton: {
    backgroundColor: '#4CAF50',
  },
  reportActionText: {
    color: TEXT_DARK,
    fontSize: 12,
    fontWeight: '600',
  },
  imageModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.95)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  imageModalClose: {
    position: 'absolute',
    top: 50,
    right: 20,
    zIndex: 10,
  },
  imageModalImage: {
    width: width,
    height: height * 0.8,
  },
});

export default PoliceAlertDetails;
