import React, { useState } from 'react';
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
  FlatList,
} from 'react-native';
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

// Mock user reports data
const MOCK_REPORTS = [
  {
    id: '1',
    alertId: '1',
    childName: 'Emma Watson',
    childImage:
      'https://images.unsplash.com/photo-1519058082700-08a0b56da9b4?ixlib=rb-1.2.1&auto=format&fit=crop&w=500&q=80',
    caseId: 'AMB-2024-001',
    reportDate: '2024-03-05 14:30',
    seenLocation: 'Central Park, near Bethesda Fountain',
    latitude: 40.785091,
    longitude: -73.968285,
    description:
      'Saw Emma walking towards the subway station with an adult woman. She was wearing the pink dress as described.',
    timeOfSighting: '2024-03-05 14:15',
    contactNumber: '9876543210',
    status: 'pending',
    images: [
      'https://images.unsplash.com/photo-1546548970-71785318a17b?ixlib=rb-1.2.1&auto=format&fit=crop&w=500&q=80',
    ],
    reportNumber: 'RPT-2024-001',
  },
  {
    id: '2',
    alertId: '2',
    childName: 'James Smith',
    childImage:
      'https://images.unsplash.com/photo-1503919545889-aef636e10ad4?ixlib=rb-1.2.1&auto=format&fit=crop&w=500&q=80',
    caseId: 'AMB-2024-002',
    reportDate: '2024-03-04 09:45',
    seenLocation: 'Times Square, near the TKTS booth',
    latitude: 40.758896,
    longitude: -73.98513,
    description:
      'Saw James with a group of tourists. He was wearing a blue Yankees cap.',
    timeOfSighting: '2024-03-04 09:30',
    contactNumber: '9876543210',
    status: 'reviewed',
    images: [],
    reportNumber: 'RPT-2024-002',
  },
  {
    id: '3',
    alertId: '3',
    childName: 'Sophia Johnson',
    childImage:
      'https://images.unsplash.com/photo-1544717305-2782549b5136?ixlib=rb-1.2.1&auto=format&fit=crop&w=500&q=80',
    caseId: 'AMB-2024-003',
    reportDate: '2024-03-03 16:20',
    seenLocation: 'Brooklyn Bridge Park, Pier 1',
    latitude: 40.702068,
    longitude: -73.996664,
    description:
      'Saw Sophia playing near the playground. She had her stuffed bunny with her.',
    timeOfSighting: '2024-03-03 16:00',
    contactNumber: '9876543210',
    status: 'actioned',
    images: [
      'https://images.unsplash.com/photo-1503454537195-1dcabb73ffb9?ixlib=rb-1.2.1&auto=format&fit=crop&w=500&q=80',
      'https://images.unsplash.com/photo-1590642916589-592bca10dfbf?ixlib=rb-1.2.1&auto=format&fit=crop&w=500&q=80',
    ],
    reportNumber: 'RPT-2024-003',
  },
  {
    id: '4',
    alertId: '1',
    childName: 'Emma Watson',
    childImage:
      'https://images.unsplash.com/photo-1519058082700-08a0b56da9b4?ixlib=rb-1.2.1&auto=format&fit=crop&w=500&q=80',
    caseId: 'AMB-2024-001',
    reportDate: '2024-03-02 11:10',
    seenLocation: 'Rockefeller Center',
    latitude: 40.758742,
    longitude: -73.978867,
    description: 'Saw Emma near the ice skating rink.',
    timeOfSighting: '2024-03-02 10:45',
    contactNumber: '9876543210',
    status: 'pending',
    images: [],
    reportNumber: 'RPT-2024-004',
  },
];

const Reports = ({ navigation }) => {
  const [reports, setReports] = useState(MOCK_REPORTS);
  const [selectedReport, setSelectedReport] = useState(null);
  const [showReportModal, setShowReportModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedFilter, setSelectedFilter] = useState('all'); // all, pending, reviewed, actioned
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('newest'); // newest, oldest

  // Edit form state
  const [editForm, setEditForm] = useState({
    seenLocation: '',
    description: '',
    timeOfSighting: '',
    contactNumber: '',
  });

  const handleViewReport = report => {
    setSelectedReport(report);
    setShowReportModal(true);
  };

  const handleEditReport = report => {
    setSelectedReport(report);
    setEditForm({
      seenLocation: report.seenLocation,
      description: report.description,
      timeOfSighting: report.timeOfSighting,
      contactNumber: report.contactNumber,
    });
    setShowEditModal(true);
  };

  const handleUpdateReport = () => {
    // Validate form
    if (!editForm.seenLocation.trim()) {
      Alert.alert('Error', 'Please enter the sighting location');
      return;
    }
    if (!editForm.description.trim()) {
      Alert.alert('Error', 'Please enter a description');
      return;
    }

    // Update report in state
    const updatedReports = reports.map(report =>
      report.id === selectedReport.id ? { ...report, ...editForm } : report,
    );

    setReports(updatedReports);
    setShowEditModal(false);

    Alert.alert(
      'Report Updated',
      `Report #${selectedReport.reportNumber} has been updated successfully.`,
      [{ text: 'OK' }],
    );
  };

  const handleDeleteReport = report => {
    setSelectedReport(report);
    setShowDeleteModal(true);
  };

  const confirmDelete = () => {
    const updatedReports = reports.filter(
      report => report.id !== selectedReport.id,
    );
    setReports(updatedReports);
    setShowDeleteModal(false);

    Alert.alert(
      'Report Deleted',
      `Report #${selectedReport.reportNumber} has been deleted successfully.`,
      [{ text: 'OK' }],
    );
  };

  const getStatusColor = status => {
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

  const getStatusIcon = status => {
    switch (status) {
      case 'pending':
        return 'clock-outline';
      case 'reviewed':
        return 'eye-check';
      case 'actioned':
        return 'check-circle';
      default:
        return 'clock-outline';
    }
  };

  // Filter and sort reports
  const getFilteredReports = () => {
    let filtered = [...reports];

    // Apply status filter
    if (selectedFilter !== 'all') {
      filtered = filtered.filter(report => report.status === selectedFilter);
    }

    // Apply search
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        report =>
          report.childName.toLowerCase().includes(query) ||
          report.caseId.toLowerCase().includes(query) ||
          report.reportNumber.toLowerCase().includes(query) ||
          report.seenLocation.toLowerCase().includes(query),
      );
    }

    // Apply sort
    filtered.sort((a, b) => {
      const dateA = new Date(a.reportDate);
      const dateB = new Date(b.reportDate);
      return sortBy === 'newest' ? dateB - dateA : dateA - dateB;
    });

    return filtered;
  };

  const filteredReports = getFilteredReports();

  // Filter Button Component
  const FilterButton = ({ label, value }) => (
    <TouchableOpacity
      style={[
        styles.filterButton,
        selectedFilter === value && styles.filterButtonActive,
      ]}
      onPress={() => setSelectedFilter(value)}
    >
      <Text
        style={[
          styles.filterButtonText,
          selectedFilter === value && styles.filterButtonTextActive,
        ]}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );

  // Report Card Component
  const ReportCard = ({ report }) => (
    <TouchableOpacity
      style={styles.reportCard}
      onPress={() => handleViewReport(report)}
      activeOpacity={0.7}
    >
      <View style={styles.reportCardHeader}>
        <View style={styles.reportHeaderLeft}>
          <MaterialCommunityIcons
            name={getStatusIcon(report.status)}
            size={16}
            color={getStatusColor(report.status)}
          />
          <Text
            style={[
              styles.reportStatus,
              { color: getStatusColor(report.status) },
            ]}
          >
            {report.status.toUpperCase()}
          </Text>
        </View>
        <Text style={styles.reportNumber}>{report.reportNumber}</Text>
      </View>

      <View style={styles.reportCardContent}>
        <View style={styles.reportImageContainer}>
          {report.childImage ? (
            <Image
              source={{ uri: report.childImage }}
              style={styles.reportImage}
            />
          ) : (
            <View style={styles.reportImagePlaceholder}>
              <Icon name="child" size={30} color={AMBER_PRIMARY} />
            </View>
          )}
        </View>

        <View style={styles.reportInfo}>
          <Text style={styles.reportChildName}>{report.childName}</Text>
          <Text style={styles.reportCaseId}>Case: {report.caseId}</Text>
          <View style={styles.reportLocationContainer}>
            <Icon name="map-marker" size={12} color={AMBER_PRIMARY} />
            <Text style={styles.reportLocation} numberOfLines={1}>
              {report.seenLocation}
            </Text>
          </View>
          <View style={styles.reportTimeContainer}>
            <Icon name="clock-o" size={12} color={TEXT_LIGHT} />
            <Text style={styles.reportTime}>Reported: {report.reportDate}</Text>
          </View>
        </View>
      </View>

      <View style={styles.reportCardFooter}>
        <TouchableOpacity
          style={[styles.reportActionButton, styles.viewButton]}
          onPress={() => handleViewReport(report)}
        >
          <MaterialCommunityIcons name="eye" size={16} color={TEXT_LIGHT} />
          <Text style={styles.reportActionText}>View</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.reportActionButton, styles.editButton]}
          onPress={() => handleEditReport(report)}
        >
          <MaterialCommunityIcons name="pencil" size={16} color={TEXT_LIGHT} />
          <Text style={styles.reportActionText}>Edit</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.reportActionButton, styles.deleteButton]}
          onPress={() => handleDeleteReport(report)}
        >
          <MaterialCommunityIcons name="delete" size={16} color="#FF4444" />
          <Text style={[styles.reportActionText, styles.deleteButtonText]}>
            Delete
          </Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );

  // View Report Modal
  const ViewReportModal = () => (
    <Modal
      visible={showReportModal}
      animationType="slide"
      onRequestClose={() => setShowReportModal(false)}
    >
      <SafeAreaView style={styles.modalContainer}>
        <View style={styles.modalHeader}>
          <TouchableOpacity onPress={() => setShowReportModal(false)}>
            <AntDesign name="close" size={24} color={TEXT_LIGHT} />
          </TouchableOpacity>
          <Text style={styles.modalHeaderTitle}>Report Details</Text>
          <View style={{ width: 24 }} />
        </View>

        {selectedReport && (
          <ScrollView style={styles.modalBody}>
            {/* Report Header */}
            <View style={styles.detailHeader}>
              <View
                style={[
                  styles.detailStatusBadge,
                  { backgroundColor: getStatusColor(selectedReport.status) },
                ]}
              >
                <MaterialCommunityIcons
                  name={getStatusIcon(selectedReport.status)}
                  size={16}
                  color={TEXT_DARK}
                />
                <Text style={styles.detailStatusText}>
                  {selectedReport.status.toUpperCase()}
                </Text>
              </View>
              <Text style={styles.detailReportNumber}>
                #{selectedReport.reportNumber}
              </Text>
            </View>

            {/* Child Info */}
            <View style={styles.detailSection}>
              <Text style={styles.detailSectionTitle}>
                <Icon name="child" size={16} color={AMBER_PRIMARY} /> Child
                Information
              </Text>
              <View style={styles.childInfoContainer}>
                <View style={styles.childImageContainer}>
                  {selectedReport.childImage ? (
                    <Image
                      source={{ uri: selectedReport.childImage }}
                      style={styles.childDetailImage}
                    />
                  ) : (
                    <View style={styles.childImagePlaceholder}>
                      <Icon name="child" size={40} color={AMBER_PRIMARY} />
                    </View>
                  )}
                </View>
                <View style={styles.childDetails}>
                  <Text style={styles.childDetailName}>
                    {selectedReport.childName}
                  </Text>
                  <Text style={styles.childDetailCase}>
                    Case: {selectedReport.caseId}
                  </Text>
                </View>
              </View>
            </View>

            {/* Report Details */}
            <View style={styles.detailSection}>
              <Text style={styles.detailSectionTitle}>
                <Icon name="file-text" size={16} color={AMBER_PRIMARY} /> Report
                Details
              </Text>

              <View style={styles.detailRow}>
                <Icon name="map-marker" size={14} color={AMBER_PRIMARY} />
                <Text style={styles.detailLabel}>Location:</Text>
                <Text style={styles.detailValue}>
                  {selectedReport.seenLocation}
                </Text>
              </View>

              <View style={styles.detailRow}>
                <Icon name="clock-o" size={14} color={AMBER_PRIMARY} />
                <Text style={styles.detailLabel}>Sighting Time:</Text>
                <Text style={styles.detailValue}>
                  {selectedReport.timeOfSighting}
                </Text>
              </View>

              <View style={styles.detailRow}>
                <Icon name="calendar" size={14} color={AMBER_PRIMARY} />
                <Text style={styles.detailLabel}>Reported:</Text>
                <Text style={styles.detailValue}>
                  {selectedReport.reportDate}
                </Text>
              </View>

              <View style={styles.detailRow}>
                <Icon name="phone" size={14} color={AMBER_PRIMARY} />
                <Text style={styles.detailLabel}>Contact:</Text>
                <Text style={styles.detailValue}>
                  {selectedReport.contactNumber}
                </Text>
              </View>

              <View style={styles.descriptionContainer}>
                <Text style={styles.descriptionLabel}>Description:</Text>
                <Text style={styles.descriptionText}>
                  {selectedReport.description}
                </Text>
              </View>
            </View>

            {/* Images */}
            {selectedReport.images && selectedReport.images.length > 0 && (
              <View style={styles.detailSection}>
                <Text style={styles.detailSectionTitle}>
                  <MaterialCommunityIcons
                    name="image-multiple"
                    size={16}
                    color={AMBER_PRIMARY}
                  />{' '}
                  Attached Images
                </Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  {selectedReport.images.map((img, index) => (
                    <Image
                      key={index}
                      source={{ uri: img }}
                      style={styles.reportDetailImage}
                    />
                  ))}
                </ScrollView>
              </View>
            )}

            {/* Action Buttons */}
            <View style={styles.detailActions}>
              <TouchableOpacity
                style={[styles.detailActionButton, styles.detailEditButton]}
                onPress={() => {
                  setShowReportModal(false);
                  handleEditReport(selectedReport);
                }}
              >
                <MaterialCommunityIcons
                  name="pencil"
                  size={18}
                  color={TEXT_DARK}
                />
                <Text style={styles.detailEditButtonText}>Edit Report</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.detailActionButton, styles.detailDeleteButton]}
                onPress={() => {
                  setShowReportModal(false);
                  handleDeleteReport(selectedReport);
                }}
              >
                <MaterialCommunityIcons
                  name="delete"
                  size={18}
                  color="#FF4444"
                />
                <Text style={styles.detailDeleteButtonText}>Delete</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        )}
      </SafeAreaView>
    </Modal>
  );

  // Edit Report Modal
  const EditReportModal = () => (
    <Modal
      visible={showEditModal}
      animationType="slide"
      onRequestClose={() => setShowEditModal(false)}
    >
      <SafeAreaView style={styles.modalContainer}>
        <View style={styles.modalHeader}>
          <TouchableOpacity onPress={() => setShowEditModal(false)}>
            <AntDesign name="close" size={24} color={TEXT_LIGHT} />
          </TouchableOpacity>
          <Text style={styles.modalHeaderTitle}>Edit Report</Text>
          <View style={{ width: 24 }} />
        </View>

        {selectedReport && (
          <ScrollView style={styles.modalBody}>
            <View style={styles.editHeader}>
              <Text style={styles.editReportNumber}>
                Editing: {selectedReport.reportNumber}
              </Text>
            </View>

            {/* Location Field */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>
                <Icon name="map-marker" size={14} color={AMBER_PRIMARY} />{' '}
                Sighting Location
              </Text>
              <TextInput
                style={styles.input}
                placeholder="Enter location"
                placeholderTextColor="rgba(255, 255, 255, 0.5)"
                value={editForm.seenLocation}
                onChangeText={text =>
                  setEditForm({ ...editForm, seenLocation: text })
                }
              />
            </View>

            {/* Date and Time */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>
                <Icon name="clock-o" size={14} color={AMBER_PRIMARY} /> Date &
                Time of Sighting
              </Text>
              <TextInput
                style={styles.input}
                placeholder="YYYY-MM-DD HH:MM"
                placeholderTextColor="rgba(255, 255, 255, 0.5)"
                value={editForm.timeOfSighting}
                onChangeText={text =>
                  setEditForm({ ...editForm, timeOfSighting: text })
                }
              />
            </View>

            {/* Description */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>
                <Icon name="file-text" size={14} color={AMBER_PRIMARY} />{' '}
                Description
              </Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Enter description"
                placeholderTextColor="rgba(255, 255, 255, 0.5)"
                multiline
                numberOfLines={4}
                value={editForm.description}
                onChangeText={text =>
                  setEditForm({ ...editForm, description: text })
                }
              />
            </View>

            {/* Contact Number */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>
                <Icon name="phone" size={14} color={AMBER_PRIMARY} /> Contact
                Number
              </Text>
              <TextInput
                style={styles.input}
                placeholder="Enter contact number"
                placeholderTextColor="rgba(255, 255, 255, 0.5)"
                keyboardType="phone-pad"
                value={editForm.contactNumber}
                onChangeText={text =>
                  setEditForm({ ...editForm, contactNumber: text })
                }
              />
            </View>

            {/* Action Buttons */}
            <View style={styles.editActions}>
              <TouchableOpacity
                style={[styles.editActionButton, styles.editCancelButton]}
                onPress={() => setShowEditModal(false)}
              >
                <Text style={styles.editCancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.editActionButton, styles.editSaveButton]}
                onPress={handleUpdateReport}
              >
                <Text style={styles.editSaveButtonText}>Update Report</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        )}
      </SafeAreaView>
    </Modal>
  );

  // Delete Confirmation Modal
  const DeleteConfirmModal = () => (
    <Modal
      visible={showDeleteModal}
      transparent
      animationType="fade"
      onRequestClose={() => setShowDeleteModal(false)}
    >
      <View style={styles.deleteModalOverlay}>
        <View style={styles.deleteModalContent}>
          <MaterialCommunityIcons name="alert" size={50} color="#FF4444" />
          <Text style={styles.deleteModalTitle}>Delete Report</Text>
          <Text style={styles.deleteModalText}>
            Are you sure you want to delete this report? This action cannot be
            undone.
          </Text>

          <View style={styles.deleteModalActions}>
            <TouchableOpacity
              style={[styles.deleteModalButton, styles.deleteModalCancelButton]}
              onPress={() => setShowDeleteModal(false)}
            >
              <Text style={styles.deleteModalCancelText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.deleteModalButton,
                styles.deleteModalConfirmButton,
              ]}
              onPress={confirmDelete}
            >
              <Text style={styles.deleteModalConfirmText}>Delete</Text>
            </TouchableOpacity>
          </View>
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

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <AntDesign name="arrowleft" size={24} color={TEXT_LIGHT} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>My Reports</Text>
        <View style={styles.headerStats}>
          <Text style={styles.headerStatsText}>{filteredReports.length}</Text>
        </View>
      </View>

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <Icon
          name="search"
          size={16}
          color={AMBER_PRIMARY}
          style={styles.searchIcon}
        />
        <TextInput
          style={styles.searchInput}
          placeholder="Search reports..."
          placeholderTextColor="rgba(255, 255, 255, 0.5)"
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => setSearchQuery('')}>
            <AntDesign name="close" size={16} color={AMBER_PRIMARY} />
          </TouchableOpacity>
        )}
      </View>

      {/* Filter Tabs */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterContainer}
      >
        <FilterButton label="All Reports" value="all" />
        <FilterButton label="Pending" value="pending" />
        <FilterButton label="Reviewed" value="reviewed" />
        <FilterButton label="Actioned" value="actioned" />
      </ScrollView>

      {/* Sort Bar */}
      <View style={styles.sortContainer}>
        <Text style={styles.sortLabel}>Sort by:</Text>
        <TouchableOpacity
          style={[
            styles.sortButton,
            sortBy === 'newest' && styles.sortButtonActive,
          ]}
          onPress={() => setSortBy('newest')}
        >
          <Text
            style={[
              styles.sortButtonText,
              sortBy === 'newest' && styles.sortButtonTextActive,
            ]}
          >
            Newest First
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.sortButton,
            sortBy === 'oldest' && styles.sortButtonActive,
          ]}
          onPress={() => setSortBy('oldest')}
        >
          <Text
            style={[
              styles.sortButtonText,
              sortBy === 'oldest' && styles.sortButtonTextActive,
            ]}
          >
            Oldest First
          </Text>
        </TouchableOpacity>
      </View>

      {/* Reports List */}
      <FlatList
        data={filteredReports}
        renderItem={({ item }) => <ReportCard report={item} />}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.reportsList}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <MaterialCommunityIcons
              name="file-document-outline"
              size={60}
              color="rgba(255,255,255,0.3)"
            />
            <Text style={styles.emptyText}>No reports found</Text>
            <Text style={styles.emptySubtext}>
              Try adjusting your filters or search
            </Text>
          </View>
        }
      />

      {/* Modals */}
      <ViewReportModal />
      <EditReportModal />
      <DeleteConfirmModal />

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
  headerStats: {
    backgroundColor: AMBER_PRIMARY,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 15,
  },
  headerStatsText: {
    color: TEXT_DARK,
    fontSize: 14,
    fontWeight: '700',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: INPUT_BACKGROUND,
    marginHorizontal: 20,
    marginTop: 15,
    marginBottom: 10,
    paddingHorizontal: 15,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: INPUT_BORDER,
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    color: TEXT_LIGHT,
    fontSize: 14,
    paddingVertical: 12,
  },
  filterContainer: {
    paddingHorizontal: 20,
    marginBottom: 10,
  },
  filterButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    marginRight: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 143, 0, 0.3)',
  },
  filterButtonActive: {
    backgroundColor: AMBER_PRIMARY,
  },
  filterButtonText: {
    color: TEXT_LIGHT,
    fontSize: 13,
    fontWeight: '500',
  },
  filterButtonTextActive: {
    color: TEXT_DARK,
  },
  sortContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 15,
  },
  sortLabel: {
    color: TEXT_LIGHT,
    fontSize: 13,
    marginRight: 10,
    opacity: 0.7,
  },
  sortButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    marginRight: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 143, 0, 0.3)',
  },
  sortButtonActive: {
    backgroundColor: AMBER_PRIMARY,
  },
  sortButtonText: {
    color: TEXT_LIGHT,
    fontSize: 12,
  },
  sortButtonTextActive: {
    color: TEXT_DARK,
    fontWeight: '600',
  },
  reportsList: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  reportCard: {
    backgroundColor: CARD_BACKGROUND,
    borderRadius: 16,
    padding: 15,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: 'rgba(255, 143, 0, 0.2)',
  },
  reportCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  reportHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  reportStatus: {
    fontSize: 12,
    fontWeight: '700',
  },
  reportNumber: {
    color: TEXT_LIGHT,
    fontSize: 11,
    opacity: 0.6,
  },
  reportCardContent: {
    flexDirection: 'row',
    gap: 15,
  },
  reportImageContainer: {
    width: 70,
    height: 70,
    borderRadius: 12,
    overflow: 'hidden',
  },
  reportImage: {
    width: '100%',
    height: '100%',
  },
  reportImagePlaceholder: {
    width: '100%',
    height: '100%',
    backgroundColor: 'rgba(255, 143, 0, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  reportInfo: {
    flex: 1,
    gap: 4,
  },
  reportChildName: {
    color: TEXT_LIGHT,
    fontSize: 16,
    fontWeight: '700',
  },
  reportCaseId: {
    color: AMBER_PRIMARY,
    fontSize: 11,
  },
  reportLocationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  reportLocation: {
    color: TEXT_LIGHT,
    fontSize: 12,
    flex: 1,
  },
  reportTimeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  reportTime: {
    color: TEXT_LIGHT,
    fontSize: 11,
    opacity: 0.6,
  },
  reportCardFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
    marginTop: 15,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
  },
  reportActionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  viewButton: {
    backgroundColor: 'rgba(74, 144, 226, 0.2)',
  },
  editButton: {
    backgroundColor: 'rgba(255, 143, 0, 0.2)',
  },
  deleteButton: {
    backgroundColor: 'rgba(255, 68, 68, 0.1)',
  },
  reportActionText: {
    fontSize: 11,
    color: TEXT_LIGHT,
  },
  deleteButtonText: {
    color: '#FF4444',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    color: TEXT_LIGHT,
    fontSize: 18,
    fontWeight: '600',
    marginTop: 15,
  },
  emptySubtext: {
    color: TEXT_LIGHT,
    fontSize: 14,
    opacity: 0.5,
    marginTop: 5,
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
  detailHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  detailStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  detailStatusText: {
    color: TEXT_DARK,
    fontSize: 12,
    fontWeight: '700',
  },
  detailReportNumber: {
    color: TEXT_LIGHT,
    fontSize: 14,
    fontWeight: '600',
  },
  detailSection: {
    marginBottom: 25,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    padding: 15,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 143, 0, 0.2)',
  },
  detailSectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: AMBER_PRIMARY,
    marginBottom: 15,
  },
  childInfoContainer: {
    flexDirection: 'row',
    gap: 15,
  },
  childImageContainer: {
    width: 80,
    height: 80,
    borderRadius: 12,
    overflow: 'hidden',
  },
  childDetailImage: {
    width: '100%',
    height: '100%',
  },
  childImagePlaceholder: {
    width: '100%',
    height: '100%',
    backgroundColor: 'rgba(255, 143, 0, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  childDetails: {
    flex: 1,
    justifyContent: 'center',
  },
  childDetailName: {
    color: TEXT_LIGHT,
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 5,
  },
  childDetailCase: {
    color: AMBER_PRIMARY,
    fontSize: 13,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    gap: 8,
  },
  detailLabel: {
    color: TEXT_LIGHT,
    fontSize: 13,
    opacity: 0.7,
    width: 90,
  },
  detailValue: {
    color: TEXT_LIGHT,
    fontSize: 13,
    flex: 1,
  },
  descriptionContainer: {
    marginTop: 10,
  },
  descriptionLabel: {
    color: TEXT_LIGHT,
    fontSize: 13,
    opacity: 0.7,
    marginBottom: 5,
  },
  descriptionText: {
    color: TEXT_LIGHT,
    fontSize: 13,
    lineHeight: 18,
  },
  reportDetailImage: {
    width: 100,
    height: 100,
    borderRadius: 8,
    marginRight: 10,
    borderWidth: 1,
    borderColor: AMBER_PRIMARY,
  },
  detailActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 20,
  },
  detailActionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 8,
  },
  detailEditButton: {
    backgroundColor: AMBER_PRIMARY,
  },
  detailEditButtonText: {
    color: TEXT_DARK,
    fontSize: 14,
    fontWeight: '600',
  },
  detailDeleteButton: {
    backgroundColor: 'rgba(255, 68, 68, 0.1)',
    borderWidth: 1,
    borderColor: '#FF4444',
  },
  detailDeleteButtonText: {
    color: '#FF4444',
    fontSize: 14,
    fontWeight: '600',
  },
  editHeader: {
    marginBottom: 20,
  },
  editReportNumber: {
    color: AMBER_PRIMARY,
    fontSize: 14,
    fontWeight: '600',
  },
  inputGroup: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 14,
    color: TEXT_LIGHT,
    marginBottom: 8,
    fontWeight: '500',
  },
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
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  editActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 20,
    marginBottom: 30,
  },
  editActionButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  editCancelButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  editCancelButtonText: {
    color: TEXT_LIGHT,
    fontSize: 16,
    fontWeight: '600',
  },
  editSaveButton: {
    backgroundColor: AMBER_PRIMARY,
  },
  editSaveButtonText: {
    color: TEXT_DARK,
    fontSize: 16,
    fontWeight: '700',
  },
  deleteModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  deleteModalContent: {
    backgroundColor: BACKGROUND_DARK,
    borderRadius: 16,
    padding: 25,
    width: width * 0.8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#FF4444',
  },
  deleteModalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FF4444',
    marginTop: 10,
    marginBottom: 8,
  },
  deleteModalText: {
    color: TEXT_LIGHT,
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 20,
    opacity: 0.8,
  },
  deleteModalActions: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
  },
  deleteModalButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  deleteModalCancelButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  deleteModalCancelText: {
    color: TEXT_LIGHT,
    fontSize: 14,
    fontWeight: '600',
  },
  deleteModalConfirmButton: {
    backgroundColor: '#FF4444',
  },
  deleteModalConfirmText: {
    color: TEXT_DARK,
    fontSize: 14,
    fontWeight: '700',
  },
});

export default Reports;
