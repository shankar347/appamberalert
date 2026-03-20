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
  TextInput,
  Alert,
  Modal,
  FlatList,
  StatusBar,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import Icon from 'react-native-vector-icons/FontAwesome';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import AntDesign from 'react-native-vector-icons/AntDesign';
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
const SUCCESS_GREEN = '#4CAF50';
const DANGER_RED = '#FF4444';

// Status badge colors
const STATUS_COLOR = {
  active: { bg: 'rgba(255,143,0,0.15)', text: AMBER_PRIMARY, label: 'ACTIVE' },
  resolved: {
    bg: 'rgba(76,175,80,0.15)',
    text: SUCCESS_GREEN,
    label: 'RESOLVED',
  },
  closed: { bg: 'rgba(108,117,125,0.15)', text: '#6C757D', label: 'CLOSED' },
};

const MyAlerts = ({ navigation }) => {
  const [alerts, setAlerts] = useState([]);
  const [filteredAlerts, setFilteredAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  // Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [selectedPriority, setSelectedPriority] = useState('all');
  const [showFilterModal, setShowFilterModal] = useState(false);

  // Stats
  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    resolved: 0,
    high: 0,
  });

  // Get token from storage
  const getToken = async () => {
    try {
      const userStr = await AsyncStorage.getItem('user');
      if (userStr) {
        const user = JSON.parse(userStr);
        return user.token;
      }
      return null;
    } catch (error) {
      console.error('Error getting token:', error);
      return null;
    }
  };

  // Fetch my alerts
  const fetchMyAlerts = async () => {
    try {
      setError(null);
      const token = await getToken();

      if (!token) {
        setError('Not authenticated');
        setLoading(false);
        return;
      }

      const response = await fetch(`${apiUrl}/police/my-alerts`, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      const json = await response.json();

      if (json.success) {
        const alertsData = json.data || [];
        setAlerts(alertsData);
        applyFilters(alertsData, searchQuery, selectedStatus, selectedPriority);

        // Calculate stats
        const active = alertsData.filter(a => a.status === 'active').length;
        const resolved = alertsData.filter(
          a => a.status === 'resolved' || a.status === 'closed',
        ).length;
        const high = alertsData.filter(
          a => a.priority === 'high' || a.priority === 'critical',
        ).length;

        setStats({
          total: alertsData.length,
          active,
          resolved,
          high,
        });
      } else {
        setError(json.message || 'Failed to load alerts');
      }
    } catch (error) {
      console.error('Fetch alerts error:', error);
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchMyAlerts();
  }, []);

  // Apply filters
  const applyFilters = (alertsList, query, status, priority) => {
    let filtered = [...alertsList];

    // Apply status filter
    if (status !== 'all') {
      filtered = filtered.filter(alert => alert.status === status);
    }

    // Apply priority filter
    if (priority !== 'all') {
      filtered = filtered.filter(alert => alert.priority === priority);
    }

    // Apply search
    if (query.trim()) {
      const searchLower = query.toLowerCase();
      filtered = filtered.filter(
        alert =>
          alert.childName?.toLowerCase().includes(searchLower) ||
          alert.caseId?.toLowerCase().includes(searchLower) ||
          alert.lastSeenLocation?.toLowerCase().includes(searchLower),
      );
    }

    // Sort by createdAt (newest first)
    filtered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    setFilteredAlerts(filtered);
  };

  // Handle search
  useEffect(() => {
    applyFilters(alerts, searchQuery, selectedStatus, selectedPriority);
  }, [searchQuery, selectedStatus, selectedPriority, alerts]);

  // Handle refresh
  const onRefresh = () => {
    setRefreshing(true);
    fetchMyAlerts();
  };

  // Format date
  const formatDate = dateString => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  // Format time
  const formatTime = dateString => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  // Get priority color
  const getPriorityColor = priority => {
    switch (priority?.toLowerCase()) {
      case 'critical':
        return '#FF0000';
      case 'high':
        return '#FF4500';
      case 'medium':
        return AMBER_PRIMARY;
      case 'low':
        return POLICE_BLUE;
      default:
        return AMBER_PRIMARY;
    }
  };

  // Get status details
  const getStatusDetails = status => {
    switch (status) {
      case 'active':
        return STATUS_COLOR.active;
      case 'resolved':
        return STATUS_COLOR.resolved;
      case 'closed':
        return STATUS_COLOR.closed;
      default:
        return STATUS_COLOR.active;
    }
  };

  // Filter Chip Component
  const FilterChip = ({ label, active, onPress, color }) => (
    <TouchableOpacity
      style={[
        styles.filterChip,
        active && styles.filterChipActive,
        color && { borderColor: color },
      ]}
      onPress={onPress}
    >
      <Text
        style={[styles.filterChipText, active && styles.filterChipTextActive]}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );

  // Alert Card Component
  const AlertCard = ({ alert }) => {
    const statusDetails = getStatusDetails(alert.status);
    const priorityColor = getPriorityColor(alert.priority);
    const lastSeen = new Date(alert.lastSeenDate);

    return (
      <TouchableOpacity
        style={styles.alertCard}
        onPress={() =>
          navigation.navigate('AlertDetailsReport', {
            alertId: alert._id,
            alert,
          })
        }
        activeOpacity={0.7}
      >
        {/* Header */}
        <View style={styles.alertCardHeader}>
          <View style={styles.alertHeaderLeft}>
            <View
              style={[styles.priorityBadge, { backgroundColor: priorityColor }]}
            >
              <Text style={styles.priorityText}>
                {alert.priority?.toUpperCase() || 'HIGH'}
              </Text>
            </View>
            <View
              style={[
                styles.statusBadge,
                { backgroundColor: statusDetails.bg },
              ]}
            >
              <Text style={[styles.statusText, { color: statusDetails.text }]}>
                {statusDetails.label}
              </Text>
            </View>
          </View>
          <Text style={styles.alertCaseId}>#{alert.caseId}</Text>
        </View>

        {/* Content */}
        <View style={styles.alertCardContent}>
          {/* Child Image */}
          <View style={styles.alertImageContainer}>
            {alert.childPhoto ? (
              <Image
                source={{ uri: alert.childPhoto }}
                style={styles.alertImage}
              />
            ) : (
              <View style={styles.alertImagePlaceholder}>
                <Icon name="child" size={30} color={AMBER_PRIMARY} />
              </View>
            )}
          </View>

          {/* Child Info */}
          <View style={styles.alertInfo}>
            <Text style={styles.alertChildName}>
              {alert.childName}, {alert.age}
            </Text>

            <View style={styles.alertDetailRow}>
              <Icon name="map-marker" size={10} color={AMBER_PRIMARY} />
              <Text style={styles.alertDetailText} numberOfLines={1}>
                {alert.lastSeenLocation || 'Location N/A'}
              </Text>
            </View>

            <View style={styles.alertDetailRow}>
              <Icon name="calendar" size={10} color={AMBER_PRIMARY} />
              <Text style={styles.alertDetailText}>
                {formatDate(alert.lastSeenDate)} at{' '}
                {formatTime(alert.lastSeenDate)}
              </Text>
            </View>

            {alert.contactInfo && (
              <View style={styles.alertDetailRow}>
                <Icon name="phone" size={10} color={POLICE_BLUE} />
                <Text style={styles.alertDetailText}>{alert.contactInfo}</Text>
              </View>
            )}
          </View>
        </View>

        {/* Footer */}
        <View style={styles.alertCardFooter}>
          <View style={styles.footerLeft}>
            <MaterialCommunityIcons
              name="clock-outline"
              size={12}
              color="rgba(255,255,255,0.4)"
            />
            <Text style={styles.footerText}>
              Posted {formatDate(alert.createdAt)}
            </Text>
          </View>
          <View style={styles.tipsCount}>
            <MaterialCommunityIcons
              name="eye"
              size={12}
              color={AMBER_PRIMARY}
            />
            <Text style={styles.tipsCountText}>
              {alert.tips?.length || 0} tips
            </Text>
          </View>
        </View>

        {/* Additional Images Indicator */}
        {alert.additionalImages?.length > 0 && (
          <View style={styles.additionalImagesBadge}>
            <MaterialCommunityIcons
              name="image-multiple"
              size={12}
              color={TEXT_LIGHT}
            />
            <Text style={styles.additionalImagesText}>
              +{alert.additionalImages.length} photos
            </Text>
          </View>
        )}
      </TouchableOpacity>
    );
  };

  // Filter Modal
  const FilterModal = () => (
    <Modal
      visible={showFilterModal}
      animationType="slide"
      onRequestClose={() => setShowFilterModal(false)}
    >
      <SafeAreaView style={styles.modalContainer}>
        <View style={styles.modalHeader}>
          <TouchableOpacity onPress={() => setShowFilterModal(false)}>
            <AntDesign name="close" size={24} color={TEXT_LIGHT} />
          </TouchableOpacity>
          <Text style={styles.modalHeaderTitle}>Filter Alerts</Text>
          <TouchableOpacity
            onPress={() => {
              setSelectedStatus('all');
              setSelectedPriority('all');
              setSearchQuery('');
            }}
          >
            <Text style={styles.resetText}>Reset</Text>
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.modalBody}>
          {/* Status Filter */}
          <View style={styles.modalSection}>
            <Text style={styles.modalSectionTitle}>Status</Text>
            <View style={styles.filterOptions}>
              <FilterChip
                label="All"
                active={selectedStatus === 'all'}
                onPress={() => setSelectedStatus('all')}
              />
              <FilterChip
                label="Active"
                active={selectedStatus === 'active'}
                onPress={() => setSelectedStatus('active')}
              />
              <FilterChip
                label="Resolved"
                active={selectedStatus === 'resolved'}
                onPress={() => setSelectedStatus('resolved')}
              />
              <FilterChip
                label="Closed"
                active={selectedStatus === 'closed'}
                onPress={() => setSelectedStatus('closed')}
              />
            </View>
          </View>

          {/* Priority Filter */}
          <View style={styles.modalSection}>
            <Text style={styles.modalSectionTitle}>Priority</Text>
            <View style={styles.filterOptions}>
              <FilterChip
                label="All"
                active={selectedPriority === 'all'}
                onPress={() => setSelectedPriority('all')}
              />
              <FilterChip
                label="Critical"
                active={selectedPriority === 'critical'}
                onPress={() => setSelectedPriority('critical')}
                color="#FF0000"
              />
              <FilterChip
                label="High"
                active={selectedPriority === 'high'}
                onPress={() => setSelectedPriority('high')}
                color="#FF4500"
              />
              <FilterChip
                label="Medium"
                active={selectedPriority === 'medium'}
                onPress={() => setSelectedPriority('medium')}
                color={AMBER_PRIMARY}
              />
              <FilterChip
                label="Low"
                active={selectedPriority === 'low'}
                onPress={() => setSelectedPriority('low')}
                color={POLICE_BLUE}
              />
            </View>
          </View>

          <TouchableOpacity
            style={styles.applyFilterButton}
            onPress={() => setShowFilterModal(false)}
          >
            <Text style={styles.applyFilterText}>Show Results</Text>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );

  // Loading State
  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={AMBER_PRIMARY} />
          <Text style={styles.centeredText}>Loading your alerts...</Text>
        </View>
      </SafeAreaView>
    );
  }

  // Error State
  if (error) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centered}>
          <MaterialCommunityIcons
            name="alert-circle-outline"
            size={50}
            color={DANGER_RED}
          />
          <Text
            style={[styles.centeredText, { color: DANGER_RED, marginTop: 10 }]}
          >
            {error}
          </Text>
          <TouchableOpacity style={styles.retryButton} onPress={fetchMyAlerts}>
            <Text style={styles.retryButtonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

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
          <Text style={styles.headerTitle}>My Alerts</Text>
          <View style={styles.headerStats}>
            <Text style={styles.headerStatsText}>{filteredAlerts.length}</Text>
          </View>
        </View>

        {/* Siren Bar */}
        <View style={styles.sirenBar}>
          <View
            style={[styles.sirenStripe, { backgroundColor: AMBER_PRIMARY }]}
          />
          <View
            style={[styles.sirenStripe, { backgroundColor: POLICE_BLUE }]}
          />
          <View
            style={[styles.sirenStripe, { backgroundColor: AMBER_PRIMARY }]}
          />
        </View>

        {/* Search and Filter Bar */}
        <View style={styles.searchContainer}>
          <View style={styles.searchBox}>
            <Icon
              name="search"
              size={16}
              color={AMBER_PRIMARY}
              style={styles.searchIcon}
            />
            <TextInput
              style={styles.searchInput}
              placeholder="Search by name, case ID, location..."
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

          <TouchableOpacity
            style={styles.filterButton}
            onPress={() => setShowFilterModal(true)}
          >
            <MaterialCommunityIcons
              name="filter-variant"
              size={20}
              color={AMBER_PRIMARY}
            />
          </TouchableOpacity>
        </View>

        {/* Quick Stats */}
        {alerts.length > 0 && (
          <View style={styles.quickStats}>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{stats.total}</Text>
              <Text style={styles.statLabel}>Total</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{stats.active}</Text>
              <Text style={styles.statLabel}>Active</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{stats.resolved}</Text>
              <Text style={styles.statLabel}>Resolved</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: DANGER_RED }]}>
                {stats.high}
              </Text>
              <Text style={styles.statLabel}>High Risk</Text>
            </View>
          </View>
        )}

        {/* Alerts List */}
        <FlatList
          data={filteredAlerts}
          renderItem={({ item }) => <AlertCard alert={item} />}
          keyExtractor={item => item._id}
          contentContainerStyle={styles.alertsList}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={AMBER_PRIMARY}
              colors={[AMBER_PRIMARY]}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <MaterialCommunityIcons
                name="bell-off-outline"
                size={60}
                color="rgba(255,255,255,0.3)"
              />
              <Text style={styles.emptyText}>No alerts found</Text>
              <Text style={styles.emptySubtext}>
                {searchQuery ||
                selectedStatus !== 'all' ||
                selectedPriority !== 'all'
                  ? 'Try adjusting your filters'
                  : "You haven't created any alerts yet"}
              </Text>
            </View>
          }
        />

        {/* Filter Modal */}
        <FilterModal />
      </SafeAreaView>
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BACKGROUND_DARK,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  centeredText: {
    color: TEXT_LIGHT,
    fontSize: 16,
    marginTop: 10,
    textAlign: 'center',
  },
  retryButton: {
    marginTop: 20,
    backgroundColor: AMBER_PRIMARY,
    paddingHorizontal: 30,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: {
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
  sirenBar: {
    flexDirection: 'row',
    height: 4,
  },
  sirenStripe: {
    flex: 1,
    height: '100%',
  },
  searchContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 15,
    gap: 10,
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: INPUT_BACKGROUND,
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
  filterButton: {
    width: 48,
    height: 48,
    backgroundColor: INPUT_BACKGROUND,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: INPUT_BORDER,
  },
  quickStats: {
    flexDirection: 'row',
    backgroundColor: CARD_BACKGROUND,
    marginHorizontal: 20,
    marginBottom: 15,
    borderRadius: 12,
    padding: 15,
    borderWidth: 1,
    borderColor: 'rgba(255, 143, 0, 0.2)',
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    color: AMBER_PRIMARY,
    fontSize: 20,
    fontWeight: '700',
  },
  statLabel: {
    color: TEXT_LIGHT,
    fontSize: 11,
    opacity: 0.7,
    marginTop: 4,
  },
  statDivider: {
    width: 1,
    backgroundColor: 'rgba(255, 143, 0, 0.3)',
  },
  alertsList: {
    paddingHorizontal: 20,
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
  alertHeaderLeft: {
    flexDirection: 'row',
    gap: 6,
  },
  priorityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
  },
  priorityText: {
    color: TEXT_DARK,
    fontSize: 9,
    fontWeight: '700',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 9,
    fontWeight: '700',
  },
  alertCaseId: {
    color: TEXT_LIGHT,
    fontSize: 11,
    opacity: 0.6,
  },
  alertCardContent: {
    flexDirection: 'row',
    gap: 12,
  },
  alertImageContainer: {
    width: 70,
    height: 70,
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
    backgroundColor: 'rgba(255, 143, 0, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  alertInfo: {
    flex: 1,
    gap: 4,
  },
  alertChildName: {
    color: TEXT_LIGHT,
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 2,
  },
  alertDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  alertDetailText: {
    color: TEXT_LIGHT,
    fontSize: 11,
    opacity: 0.8,
    flex: 1,
  },
  alertCardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 143, 0, 0.2)',
  },
  footerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  footerText: {
    color: 'rgba(255,255,255,0.4)',
    fontSize: 10,
  },
  tipsCount: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,143,0,0.1)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
  },
  tipsCountText: {
    color: AMBER_PRIMARY,
    fontSize: 10,
    fontWeight: '600',
  },
  additionalImagesBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
  },
  additionalImagesText: {
    color: TEXT_LIGHT,
    fontSize: 9,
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
    textAlign: 'center',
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
  resetText: {
    color: AMBER_PRIMARY,
    fontSize: 14,
    fontWeight: '600',
  },
  modalBody: {
    flex: 1,
    padding: 20,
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
  filterOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 143, 0, 0.3)',
  },
  filterChipActive: {
    backgroundColor: AMBER_PRIMARY,
  },
  filterChipText: {
    color: TEXT_LIGHT,
    fontSize: 12,
  },
  filterChipTextActive: {
    color: TEXT_DARK,
    fontWeight: '600',
  },
  applyFilterButton: {
    backgroundColor: AMBER_PRIMARY,
    paddingVertical: 15,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 20,
  },
  applyFilterText: {
    color: TEXT_DARK,
    fontSize: 16,
    fontWeight: '700',
  },
});

export default MyAlerts;
