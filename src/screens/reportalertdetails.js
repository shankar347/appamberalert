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
  FlatList,
  StatusBar,
  ActivityIndicator,
  Modal,
  TextInput,
  Alert,
  RefreshControl,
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
const WARNING_YELLOW = '#FFC107';
const INFO_BLUE = '#17A2B8';

// Tip status colors
const TIP_STATUS_COLOR = {
  new: { bg: 'rgba(23,162,184,0.15)', text: INFO_BLUE, label: 'NEW' },
  verified: {
    bg: 'rgba(76,175,80,0.15)',
    text: SUCCESS_GREEN,
    label: 'VERIFIED',
  },
  actioned: {
    bg: 'rgba(255,143,0,0.15)',
    text: AMBER_PRIMARY,
    label: 'ACTIONED',
  },
  dismissed: {
    bg: 'rgba(220,53,69,0.15)',
    text: DANGER_RED,
    label: 'DISMISSED',
  },
};

const AlertDetailsReport = ({ navigation, route }) => {
  const { alertId, alert: initialAlert } = route.params || {};

  const [alert, setAlert] = useState(initialAlert || null);
  const [tips, setTips] = useState([]);
  const [filteredTips, setFilteredTips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  // UI State
  const [activeTab, setActiveTab] = useState('details'); // 'details' or 'tips'
  const [selectedImage, setSelectedImage] = useState(null);
  const [showImageModal, setShowImageModal] = useState(false);
  const [tipFilter, setTipFilter] = useState('all'); // 'all', 'new', 'verified', 'actioned', 'dismissed'
  const [showFilterDropdown, setShowFilterDropdown] = useState(false);

  // Stats
  const [tipStats, setTipStats] = useState({
    total: 0,
    new: 0,
    verified: 0,
    actioned: 0,
    dismissed: 0,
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

  // Fetch alert details
  const fetchAlertDetails = async () => {
    try {
      const token = await getToken();
      if (!token) {
        setError('Not authenticated');
        return;
      }

      const response = await fetch(`${apiUrl}/police/alerts/${alertId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      const json = await response.json();

      if (json.success) {
        setAlert(json.data);
      } else {
        setError(json.message || 'Failed to load alert details');
      }
    } catch (error) {
      console.error('Fetch alert details error:', error);
      setError('Network error. Please try again.');
    }
  };

  // Fetch tips for this alert
  const fetchTips = async () => {
    try {
      const token = await getToken();
      if (!token) {
        setError('Not authenticated');
        return;
      }

      const response = await fetch(`${apiUrl}/police/alerts/${alertId}/tips`, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      const json = await response.json();

      if (json.success) {
        const tipsData = json.data || [];
        setTips(tipsData);
        filterTips(tipsData, tipFilter);

        // Calculate tip stats
        const stats = {
          total: tipsData.length,
          new: tipsData.filter(t => t.status === 'new').length,
          verified: tipsData.filter(t => t.status === 'verified').length,
          actioned: tipsData.filter(t => t.status === 'actioned').length,
          dismissed: tipsData.filter(t => t.status === 'dismissed').length,
        };
        setTipStats(stats);
      } else {
        console.error('Failed to load tips:', json.message);
      }
    } catch (error) {
      console.error('Fetch tips error:', error);
    }
  };

  // Filter tips based on status
  const filterTips = (tipsList, filter) => {
    if (filter === 'all') {
      setFilteredTips(tipsList);
    } else {
      setFilteredTips(tipsList.filter(tip => tip.status === filter));
    }
  };

  // Initial load
  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      if (!initialAlert) {
        await fetchAlertDetails();
      }
      await fetchTips();
      setLoading(false);
    };
    loadData();
  }, [alertId]);

  // Apply filter when tipFilter changes
  useEffect(() => {
    filterTips(tips, tipFilter);
  }, [tipFilter, tips]);

  // Handle refresh
  const onRefresh = async () => {
    setRefreshing(true);
    await fetchAlertDetails();
    await fetchTips();
    setRefreshing(false);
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

  // Format datetime
  const formatDateTime = dateString => {
    const date = new Date(dateString);
    return `${formatDate(dateString)} at ${formatTime(dateString)}`;
  };

  // Get priority color
  const getPriorityColor = priority => {
    switch (priority?.toLowerCase()) {
      case 'critical':
        return DANGER_RED;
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
    switch (status?.toLowerCase()) {
      case 'active':
        return {
          bg: 'rgba(255,143,0,0.15)',
          text: AMBER_PRIMARY,
          label: 'ACTIVE',
        };
      case 'resolved':
        return {
          bg: 'rgba(76,175,80,0.15)',
          text: SUCCESS_GREEN,
          label: 'RESOLVED',
        };
      case 'closed':
        return {
          bg: 'rgba(108,117,125,0.15)',
          text: '#6C757D',
          label: 'CLOSED',
        };
      default:
        return {
          bg: 'rgba(255,143,0,0.15)',
          text: AMBER_PRIMARY,
          label: 'ACTIVE',
        };
    }
  };

  // Get tip status details
  const getTipStatusDetails = status => {
    switch (status?.toLowerCase()) {
      case 'new':
        return TIP_STATUS_COLOR.new;
      case 'verified':
        return TIP_STATUS_COLOR.verified;
      case 'actioned':
        return TIP_STATUS_COLOR.actioned;
      case 'dismissed':
        return TIP_STATUS_COLOR.dismissed;
      default:
        return TIP_STATUS_COLOR.new;
    }
  };

  // Handle update tip status
  const updateTipStatus = (tipId, newStatus) => {
    Alert.alert('Update Tip Status', `Mark this tip as ${newStatus}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Confirm',
        onPress: async () => {
          try {
            const token = await getToken();
            const response = await fetch(
              `${apiUrl}/police/tips/${tipId}/status`,
              {
                method: 'PUT',
                headers: {
                  Authorization: `Bearer ${token}`,
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify({ status: newStatus }),
              },
            );

            const json = await response.json();
            if (json.success) {
              // Refresh tips
              await fetchTips();
            } else {
              Alert.alert(
                'Error',
                json.message || 'Failed to update tip status',
              );
            }
          } catch (error) {
            Alert.alert('Error', 'Network error. Please try again.');
          }
        },
      },
    ]);
  };

  // Image Modal Component
  const ImageViewerModal = () => (
    <Modal
      visible={showImageModal}
      transparent={true}
      animationType="fade"
      onRequestClose={() => setShowImageModal(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.imageModalContent}>
          <TouchableOpacity
            style={styles.closeModalButton}
            onPress={() => setShowImageModal(false)}
          >
            <AntDesign name="close" size={24} color={TEXT_LIGHT} />
          </TouchableOpacity>

          {selectedImage && (
            <Image
              source={{ uri: selectedImage }}
              style={styles.fullScreenImage}
              resizeMode="contain"
            />
          )}
        </View>
      </View>
    </Modal>
  );

  // Filter Dropdown Component
  const FilterDropdown = () => (
    <View style={styles.filterDropdownContainer}>
      <TouchableOpacity
        style={styles.filterDropdownButton}
        onPress={() => setShowFilterDropdown(!showFilterDropdown)}
      >
        <Text style={styles.filterDropdownButtonText}>
          {tipFilter === 'all'
            ? 'All Tips'
            : `${tipFilter.charAt(0).toUpperCase() + tipFilter.slice(1)} Tips`}
        </Text>
        <AntDesign
          name={showFilterDropdown ? 'up' : 'down'}
          size={14}
          color={AMBER_PRIMARY}
        />
      </TouchableOpacity>

      {showFilterDropdown && (
        <View style={styles.filterDropdownMenu}>
          <TouchableOpacity
            style={[
              styles.filterOption,
              tipFilter === 'all' && styles.filterOptionActive,
            ]}
            onPress={() => {
              setTipFilter('all');
              setShowFilterDropdown(false);
            }}
          >
            <Text
              style={[
                styles.filterOptionText,
                tipFilter === 'all' && styles.filterOptionTextActive,
              ]}
            >
              All Tips ({tipStats.total})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.filterOption,
              tipFilter === 'new' && styles.filterOptionActive,
            ]}
            onPress={() => {
              setTipFilter('new');
              setShowFilterDropdown(false);
            }}
          >
            <Text
              style={[
                styles.filterOptionText,
                tipFilter === 'new' && styles.filterOptionTextActive,
              ]}
            >
              New ({tipStats.new})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.filterOption,
              tipFilter === 'verified' && styles.filterOptionActive,
            ]}
            onPress={() => {
              setTipFilter('verified');
              setShowFilterDropdown(false);
            }}
          >
            <Text
              style={[
                styles.filterOptionText,
                tipFilter === 'verified' && styles.filterOptionTextActive,
              ]}
            >
              Verified ({tipStats.verified})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.filterOption,
              tipFilter === 'actioned' && styles.filterOptionActive,
            ]}
            onPress={() => {
              setTipFilter('actioned');
              setShowFilterDropdown(false);
            }}
          >
            <Text
              style={[
                styles.filterOptionText,
                tipFilter === 'actioned' && styles.filterOptionTextActive,
              ]}
            >
              Actioned ({tipStats.actioned})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.filterOption,
              tipFilter === 'dismissed' && styles.filterOptionActive,
            ]}
            onPress={() => {
              setTipFilter('dismissed');
              setShowFilterDropdown(false);
            }}
          >
            <Text
              style={[
                styles.filterOptionText,
                tipFilter === 'dismissed' && styles.filterOptionTextActive,
              ]}
            >
              Dismissed ({tipStats.dismissed})
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );

  // Tip Card Component
  const TipCard = ({ tip }) => {
    const statusDetails = getTipStatusDetails(tip.status);
    const reportedDate = new Date(tip.createdAt);
    const seenDate = new Date(tip.seenTime);

    return (
      <View style={styles.tipCard}>
        {/* Header */}
        <View style={styles.tipCardHeader}>
          <View style={styles.tipReporterInfo}>
            <View style={styles.tipReporterAvatar}>
              <Text style={styles.tipReporterInitial}>
                {tip.reportedBy?.name?.charAt(0) || 'U'}
              </Text>
            </View>
            <View>
              <Text style={styles.tipReporterName}>
                {tip.reportedBy?.name || 'Anonymous'}
              </Text>
              <Text style={styles.tipReporterPhone}>
                {tip.reportedBy?.phoneno || tip.contactNumber || 'No contact'}
              </Text>
            </View>
          </View>

          <TouchableOpacity
            style={[
              styles.tipStatusBadge,
              { backgroundColor: statusDetails.bg },
            ]}
            onPress={() => {
              Alert.alert('Update Status', 'Change tip status:', [
                { text: 'Cancel', style: 'cancel' },
                { text: 'New', onPress: () => updateTipStatus(tip._id, 'new') },
                {
                  text: 'Verified',
                  onPress: () => updateTipStatus(tip._id, 'verified'),
                },
                {
                  text: 'Actioned',
                  onPress: () => updateTipStatus(tip._id, 'actioned'),
                },
                {
                  text: 'Dismissed',
                  onPress: () => updateTipStatus(tip._id, 'dismissed'),
                },
              ]);
            }}
          >
            <Text style={[styles.tipStatusText, { color: statusDetails.text }]}>
              {statusDetails.label}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Location and Time */}
        <View style={styles.tipLocationContainer}>
          <View style={styles.tipDetailRow}>
            <Icon name="map-marker" size={12} color={AMBER_PRIMARY} />
            <Text style={styles.tipDetailText}>
              {tip.seenLocation || 'Location not specified'}
            </Text>
          </View>

          <View style={styles.tipDetailRow}>
            <Icon name="clock-o" size={12} color={AMBER_PRIMARY} />
            <Text style={styles.tipDetailText}>
              {formatDateTime(tip.seenTime)}
            </Text>
          </View>

          {tip.locationCoordinates && (
            <View style={styles.tipDetailRow}>
              <Icon name="crosshairs" size={12} color={SUCCESS_GREEN} />
              <Text style={styles.tipDetailText}>Coordinates available</Text>
            </View>
          )}
        </View>

        {/* Description */}
        {tip.description && (
          <View style={styles.tipDescriptionContainer}>
            <Text style={styles.tipDescriptionLabel}>Description:</Text>
            <Text style={styles.tipDescriptionText}>{tip.description}</Text>
          </View>
        )}

        {/* Images */}
        {tip.images && tip.images.length > 0 && (
          <View style={styles.tipImagesContainer}>
            <Text style={styles.tipImagesLabel}>
              Images ({tip.images.length}):
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.tipImagesScroll}
            >
              {tip.images.map((image, index) => (
                <TouchableOpacity
                  key={image._id || index}
                  style={styles.tipImageThumb}
                  onPress={() => {
                    setSelectedImage(image.uri);
                    setShowImageModal(true);
                  }}
                >
                  <Image
                    source={{ uri: `${apiUrl}/${image.uri}` }}
                    style={styles.tipImage}
                  />
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

        {/* Footer */}
        <View style={styles.tipCardFooter}>
          <View style={styles.tipFooterLeft}>
            <MaterialCommunityIcons
              name="clock-outline"
              size={12}
              color="rgba(255,255,255,0.4)"
            />
            <Text style={styles.tipFooterText}>
              Reported {formatDateTime(tip.createdAt)}
            </Text>
          </View>
          <Text style={styles.tipId}>#{tip._id.slice(-6)}</Text>
        </View>
      </View>
    );
  };

  // Details Tab Component
  const DetailsTab = () => {
    if (!alert) return null;

    const statusDetails = getStatusDetails(alert.status);
    const priorityColor = getPriorityColor(alert.priority);
    const allImages = alert.childPhoto
      ? [alert.childPhoto, ...(alert.additionalImages || [])]
      : alert.additionalImages || [];

    return (
      <ScrollView style={styles.tabContent}>
        {/* Alert Status Banner */}
        <View style={styles.statusBanner}>
          <View
            style={[styles.priorityBadge, { backgroundColor: priorityColor }]}
          >
            <Text style={styles.priorityBadgeText}>
              {alert.priority?.toUpperCase() || 'HIGH'} PRIORITY
            </Text>
          </View>
          <View
            style={[styles.statusBadge, { backgroundColor: statusDetails.bg }]}
          >
            <Text
              style={[styles.statusBadgeText, { color: statusDetails.text }]}
            >
              {statusDetails.label}
            </Text>
          </View>
        </View>

        {/* Case ID */}
        <View style={styles.caseIdContainer}>
          <Text style={styles.caseIdLabel}>Case ID:</Text>
          <Text style={styles.caseIdValue}>#{alert.caseId}</Text>
        </View>

        {/* Child Information */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>CHILD INFORMATION</Text>
          <View style={styles.childInfoCard}>
            <View style={styles.childImageContainer}>
              {alert.childPhoto ? (
                <Image
                  source={{ uri: alert.childPhoto }}
                  style={styles.childImage}
                />
              ) : (
                <View style={styles.childImagePlaceholder}>
                  <Icon name="child" size={40} color={AMBER_PRIMARY} />
                </View>
              )}
            </View>

            <View style={styles.childDetails}>
              <Text style={styles.childName}>{alert.childName}</Text>

              <View style={styles.childDetailRow}>
                <Icon name="birthday-cake" size={14} color={AMBER_PRIMARY} />
                <Text style={styles.childDetailText}>
                  Age: {alert.age} years
                </Text>
              </View>

              <View style={styles.childDetailRow}>
                <Icon name="venus-mars" size={14} color={AMBER_PRIMARY} />
                <Text style={styles.childDetailText}>
                  Gender: {alert.gender || 'Not specified'}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Missing Details */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>MISSING DETAILS</Text>
          <View style={styles.detailsCard}>
            <View style={styles.detailItem}>
              <Icon name="map-marker" size={16} color={AMBER_PRIMARY} />
              <View style={styles.detailContent}>
                <Text style={styles.detailLabel}>Last Seen Location</Text>
                <Text style={styles.detailValue}>
                  {alert.lastSeenLocation || 'Not specified'}
                </Text>
              </View>
            </View>

            <View style={styles.detailItem}>
              <Icon name="calendar" size={16} color={AMBER_PRIMARY} />
              <View style={styles.detailContent}>
                <Text style={styles.detailLabel}>Last Seen Date & Time</Text>
                <Text style={styles.detailValue}>
                  {formatDateTime(alert.lastSeenDate)}
                </Text>
              </View>
            </View>

            {alert.lastSeenDescription && (
              <View style={styles.detailItem}>
                <Icon name="file-text" size={16} color={AMBER_PRIMARY} />
                <View style={styles.detailContent}>
                  <Text style={styles.detailLabel}>Description</Text>
                  <Text style={styles.detailValue}>
                    {alert.lastSeenDescription}
                  </Text>
                </View>
              </View>
            )}
          </View>
        </View>

        {/* Contact Information */}
        {(alert.contactInfo || alert.additionalContact) && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>CONTACT INFORMATION</Text>
            <View style={styles.contactCard}>
              {alert.contactInfo && (
                <View style={styles.contactItem}>
                  <Icon name="phone" size={16} color={SUCCESS_GREEN} />
                  <Text style={styles.contactText}>{alert.contactInfo}</Text>
                </View>
              )}
              {alert.additionalContact && (
                <View style={styles.contactItem}>
                  <Icon name="phone-square" size={16} color={SUCCESS_GREEN} />
                  <Text style={styles.contactText}>
                    {alert.additionalContact}
                  </Text>
                </View>
              )}
            </View>
          </View>
        )}

        {/* All Images */}
        {allImages.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>PHOTOS ({allImages.length})</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.imagesScroll}
            >
              {allImages.map((image, index) => (
                <TouchableOpacity
                  key={index}
                  style={styles.imageThumb}
                  onPress={() => {
                    setSelectedImage(image);
                    setShowImageModal(true);
                  }}
                >
                  <Image
                    source={{ uri: image }}
                    style={styles.thumbnailImage}
                  />
                  {index === 0 && (
                    <View style={styles.mainPhotoBadge}>
                      <Text style={styles.mainPhotoText}>Main</Text>
                    </View>
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

        {/* Timeline */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>TIMELINE</Text>
          <View style={styles.timelineCard}>
            <View style={styles.timelineItem}>
              <View style={styles.timelineDot} />
              <View style={styles.timelineContent}>
                <Text style={styles.timelineDate}>
                  {formatDateTime(alert.createdAt)}
                </Text>
                <Text style={styles.timelineText}>Alert created</Text>
              </View>
            </View>

            {alert.lastSeenDate && (
              <View style={styles.timelineItem}>
                <View
                  style={[styles.timelineDot, styles.timelineDotSecondary]}
                />
                <View style={styles.timelineContent}>
                  <Text style={styles.timelineDate}>
                    {formatDateTime(alert.lastSeenDate)}
                  </Text>
                  <Text style={styles.timelineText}>
                    Last seen at {alert.lastSeenLocation}
                  </Text>
                </View>
              </View>
            )}

            {alert.status === 'resolved' && alert.resolvedAt && (
              <View style={styles.timelineItem}>
                <View style={[styles.timelineDot, styles.timelineDotSuccess]} />
                <View style={styles.timelineContent}>
                  <Text style={styles.timelineDate}>
                    {formatDateTime(alert.resolvedAt)}
                  </Text>
                  <Text style={styles.timelineText}>Alert resolved</Text>
                </View>
              </View>
            )}
          </View>
        </View>

        {/* Tips Summary */}
        {tips.length > 0 && (
          <TouchableOpacity
            style={styles.tipsSummaryCard}
            onPress={() => setActiveTab('tips')}
          >
            <View style={styles.tipsSummaryHeader}>
              <MaterialCommunityIcons
                name="message-alert"
                size={24}
                color={AMBER_PRIMARY}
              />
              <Text style={styles.tipsSummaryTitle}>
                View All Tips ({tips.length})
              </Text>
              <AntDesign name="right" size={20} color={AMBER_PRIMARY} />
            </View>

            <View style={styles.tipsSummaryStats}>
              <View style={styles.tipsSummaryStat}>
                <Text style={styles.tipsSummaryStatValue}>{tipStats.new}</Text>
                <Text style={styles.tipsSummaryStatLabel}>New</Text>
              </View>
              <View style={styles.tipsSummaryStat}>
                <Text style={styles.tipsSummaryStatValue}>
                  {tipStats.verified}
                </Text>
                <Text style={styles.tipsSummaryStatLabel}>Verified</Text>
              </View>
              <View style={styles.tipsSummaryStat}>
                <Text style={styles.tipsSummaryStatValue}>
                  {tipStats.actioned}
                </Text>
                <Text style={styles.tipsSummaryStatLabel}>Actioned</Text>
              </View>
            </View>
          </TouchableOpacity>
        )}
      </ScrollView>
    );
  };

  // Tips Tab Component
  const TipsTab = () => (
    <View style={styles.tabContent}>
      {/* Tips Header with Filter */}
      <View style={styles.tipsHeader}>
        <Text style={styles.tipsHeaderTitle}>Tips & Sighting Reports</Text>
        <FilterDropdown />
      </View>

      {/* Tips Stats */}
      <View style={styles.tipsStatsContainer}>
        <View style={styles.tipsStatItem}>
          <Text style={styles.tipsStatValue}>{tipStats.total}</Text>
          <Text style={styles.tipsStatLabel}>Total</Text>
        </View>
        <View style={styles.tipsStatDivider} />
        <View style={styles.tipsStatItem}>
          <Text style={[styles.tipsStatValue, { color: INFO_BLUE }]}>
            {tipStats.new}
          </Text>
          <Text style={styles.tipsStatLabel}>New</Text>
        </View>
        <View style={styles.tipsStatDivider} />
        <View style={styles.tipsStatItem}>
          <Text style={[styles.tipsStatValue, { color: SUCCESS_GREEN }]}>
            {tipStats.verified}
          </Text>
          <Text style={styles.tipsStatLabel}>Verified</Text>
        </View>
      </View>

      {/* Tips List */}
      {filteredTips.length > 0 ? (
        <FlatList
          data={filteredTips}
          renderItem={({ item }) => <TipCard tip={item} />}
          keyExtractor={item => item._id}
          contentContainerStyle={styles.tipsList}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={AMBER_PRIMARY}
            />
          }
        />
      ) : (
        <View style={styles.emptyTipsContainer}>
          <MaterialCommunityIcons
            name="message-alert-outline"
            size={60}
            color="rgba(255,255,255,0.3)"
          />
          <Text style={styles.emptyTipsText}>
            {tipFilter === 'all'
              ? 'No tips reported yet'
              : `No ${tipFilter} tips found`}
          </Text>
          <Text style={styles.emptyTipsSubtext}>
            {tipFilter !== 'all' && 'Try changing the filter'}
          </Text>
        </View>
      )}
    </View>
  );

  // Loading State
  if (loading && !alert) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={AMBER_PRIMARY} />
          <Text style={styles.centeredText}>Loading alert details...</Text>
        </View>
      </SafeAreaView>
    );
  }

  // Error State
  if (error || !alert) {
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
            {error || 'Alert not found'}
          </Text>
          <TouchableOpacity
            style={styles.retryButton}
            onPress={() => navigation.goBack()}
          >
            <Text style={styles.retryButtonText}>Go Back</Text>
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
          <Text style={styles.headerTitle} numberOfLines={1}>
            Alert #{alert.caseId || alert._id.slice(-6)}
          </Text>
          <View style={styles.headerRight}>
            <TouchableOpacity style={styles.refreshButton} onPress={onRefresh}>
              <AntDesign name="reload1" size={20} color={AMBER_PRIMARY} />
            </TouchableOpacity>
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

        {/* Tab Navigation */}
        <View style={styles.tabBar}>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'details' && styles.activeTab]}
            onPress={() => setActiveTab('details')}
          >
            <Icon
              name="info-circle"
              size={16}
              color={
                activeTab === 'details'
                  ? AMBER_PRIMARY
                  : 'rgba(255,255,255,0.5)'
              }
            />
            <Text
              style={[
                styles.tabText,
                activeTab === 'details' && styles.activeTabText,
              ]}
            >
              Details
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tab, activeTab === 'tips' && styles.activeTab]}
            onPress={() => setActiveTab('tips')}
          >
            <MaterialCommunityIcons
              name="message-alert"
              size={16}
              color={
                activeTab === 'tips' ? AMBER_PRIMARY : 'rgba(255,255,255,0.5)'
              }
            />
            <Text
              style={[
                styles.tabText,
                activeTab === 'tips' && styles.activeTabText,
              ]}
            >
              Tips ({tips.length})
            </Text>
            {tipStats.new > 0 && (
              <View style={styles.tabBadge}>
                <Text style={styles.tabBadgeText}>{tipStats.new}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        {/* Content */}
        {activeTab === 'details' ? <DetailsTab /> : <TipsTab />}

        {/* Image Viewer Modal */}
        <ImageViewerModal />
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
    fontSize: 18,
    fontWeight: '700',
    color: TEXT_LIGHT,
    flex: 1,
    marginHorizontal: 10,
  },
  headerRight: {
    flexDirection: 'row',
    gap: 10,
  },
  refreshButton: {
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
  },
  sirenStripe: {
    flex: 1,
    height: '100%',
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: 'rgba(0,0,0,0.3)',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,143,0,0.3)',
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    marginHorizontal: 5,
    borderRadius: 8,
    gap: 8,
    position: 'relative',
  },
  activeTab: {
    backgroundColor: 'rgba(255,143,0,0.15)',
  },
  tabText: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.5)',
    fontWeight: '500',
  },
  activeTabText: {
    color: AMBER_PRIMARY,
  },
  tabBadge: {
    position: 'absolute',
    top: -2,
    right: 20,
    backgroundColor: DANGER_RED,
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  tabBadgeText: {
    color: TEXT_LIGHT,
    fontSize: 10,
    fontWeight: '700',
  },
  tabContent: {
    flex: 1,
  },

  // Details Tab Styles
  statusBanner: {
    flexDirection: 'row',
    padding: 20,
    gap: 10,
  },
  priorityBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  priorityBadgeText: {
    color: TEXT_DARK,
    fontSize: 12,
    fontWeight: '700',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  statusBadgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  caseIdContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,143,0,0.3)',
  },
  caseIdLabel: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 14,
    marginRight: 10,
  },
  caseIdValue: {
    color: AMBER_PRIMARY,
    fontSize: 16,
    fontWeight: '700',
  },
  section: {
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,143,0,0.3)',
  },
  sectionTitle: {
    color: AMBER_PRIMARY,
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 15,
    letterSpacing: 1,
  },
  childInfoCard: {
    flexDirection: 'row',
    gap: 15,
  },
  childImageContainer: {
    width: 80,
    height: 80,
    borderRadius: 12,
    overflow: 'hidden',
  },
  childImage: {
    width: '100%',
    height: '100%',
  },
  childImagePlaceholder: {
    width: '100%',
    height: '100%',
    backgroundColor: 'rgba(255,143,0,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  childDetails: {
    flex: 1,
    justifyContent: 'center',
  },
  childName: {
    color: TEXT_LIGHT,
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 5,
  },
  childDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  childDetailText: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 13,
  },
  detailsCard: {
    backgroundColor: CARD_BACKGROUND,
    borderRadius: 12,
    padding: 15,
    gap: 15,
  },
  detailItem: {
    flexDirection: 'row',
    gap: 12,
  },
  detailContent: {
    flex: 1,
  },
  detailLabel: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 11,
    marginBottom: 2,
  },
  detailValue: {
    color: TEXT_LIGHT,
    fontSize: 14,
  },
  contactCard: {
    backgroundColor: CARD_BACKGROUND,
    borderRadius: 12,
    padding: 15,
    gap: 10,
  },
  contactItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  contactText: {
    color: TEXT_LIGHT,
    fontSize: 14,
  },
  imagesScroll: {
    flexDirection: 'row',
  },
  imageThumb: {
    width: 100,
    height: 100,
    borderRadius: 8,
    marginRight: 10,
    overflow: 'hidden',
    position: 'relative',
  },
  thumbnailImage: {
    width: '100%',
    height: '100%',
  },
  mainPhotoBadge: {
    position: 'absolute',
    top: 5,
    left: 5,
    backgroundColor: AMBER_PRIMARY,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  mainPhotoText: {
    color: TEXT_DARK,
    fontSize: 8,
    fontWeight: '700',
  },
  timelineCard: {
    backgroundColor: CARD_BACKGROUND,
    borderRadius: 12,
    padding: 15,
  },
  timelineItem: {
    flexDirection: 'row',
    marginBottom: 15,
    position: 'relative',
  },
  timelineDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: AMBER_PRIMARY,
    marginRight: 15,
    marginTop: 2,
  },
  timelineDotSecondary: {
    backgroundColor: POLICE_BLUE,
  },
  timelineDotSuccess: {
    backgroundColor: SUCCESS_GREEN,
  },
  timelineContent: {
    flex: 1,
  },
  timelineDate: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 11,
    marginBottom: 2,
  },
  timelineText: {
    color: TEXT_LIGHT,
    fontSize: 13,
  },
  tipsSummaryCard: {
    backgroundColor: CARD_BACKGROUND,
    margin: 20,
    marginTop: 0,
    borderRadius: 12,
    padding: 15,
    borderWidth: 1,
    borderColor: 'rgba(255,143,0,0.3)',
  },
  tipsSummaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
  },
  tipsSummaryTitle: {
    flex: 1,
    color: TEXT_LIGHT,
    fontSize: 16,
    fontWeight: '600',
  },
  tipsSummaryStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 10,
  },
  tipsSummaryStat: {
    alignItems: 'center',
  },
  tipsSummaryStatValue: {
    color: AMBER_PRIMARY,
    fontSize: 18,
    fontWeight: '700',
  },
  tipsSummaryStatLabel: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 11,
    marginTop: 2,
  },

  // Tips Tab Styles
  tipsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
  },
  tipsHeaderTitle: {
    color: TEXT_LIGHT,
    fontSize: 16,
    fontWeight: '600',
  },
  filterDropdownContainer: {
    position: 'relative',
    zIndex: 1000,
  },
  filterDropdownButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: CARD_BACKGROUND,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: INPUT_BORDER,
    gap: 8,
  },
  filterDropdownButtonText: {
    color: TEXT_LIGHT,
    fontSize: 13,
  },
  filterDropdownMenu: {
    position: 'absolute',
    top: '100%',
    right: 0,
    marginTop: 5,
    backgroundColor: BACKGROUND_DARK,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: INPUT_BORDER,
    width: 150,
    zIndex: 1001,
  },
  filterOption: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,143,0,0.3)',
  },
  filterOptionActive: {
    backgroundColor: 'rgba(255,143,0,0.15)',
  },
  filterOptionText: {
    color: TEXT_LIGHT,
    fontSize: 13,
  },
  filterOptionTextActive: {
    color: AMBER_PRIMARY,
    fontWeight: '600',
  },
  tipsStatsContainer: {
    flexDirection: 'row',
    backgroundColor: CARD_BACKGROUND,
    marginHorizontal: 20,
    marginBottom: 15,
    borderRadius: 12,
    padding: 15,
  },
  tipsStatItem: {
    flex: 1,
    alignItems: 'center',
  },
  tipsStatValue: {
    color: AMBER_PRIMARY,
    fontSize: 18,
    fontWeight: '700',
  },
  tipsStatLabel: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 11,
    marginTop: 2,
  },
  tipsStatDivider: {
    width: 1,
    backgroundColor: 'rgba(255,143,0,0.3)',
  },
  tipsList: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  tipCard: {
    backgroundColor: CARD_BACKGROUND,
    borderRadius: 12,
    padding: 15,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: 'rgba(255,143,0,0.2)',
  },
  tipCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  tipReporterInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  tipReporterAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,143,0,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  tipReporterInitial: {
    color: AMBER_PRIMARY,
    fontSize: 14,
    fontWeight: '700',
  },
  tipReporterName: {
    color: TEXT_LIGHT,
    fontSize: 13,
    fontWeight: '600',
  },
  tipReporterPhone: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 10,
  },
  tipStatusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  tipStatusText: {
    fontSize: 10,
    fontWeight: '700',
  },
  tipLocationContainer: {
    backgroundColor: 'rgba(0,0,0,0.2)',
    borderRadius: 8,
    padding: 10,
    marginBottom: 10,
    gap: 6,
  },
  tipDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  tipDetailText: {
    flex: 1,
    color: TEXT_LIGHT,
    fontSize: 12,
  },
  tipDescriptionContainer: {
    marginBottom: 10,
  },
  tipDescriptionLabel: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 11,
    marginBottom: 4,
  },
  tipDescriptionText: {
    color: TEXT_LIGHT,
    fontSize: 12,
    lineHeight: 18,
  },
  tipImagesContainer: {
    marginBottom: 10,
  },
  tipImagesLabel: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 11,
    marginBottom: 8,
  },
  tipImagesScroll: {
    flexDirection: 'row',
  },
  tipImageThumb: {
    width: 60,
    height: 60,
    borderRadius: 6,
    marginRight: 8,
    overflow: 'hidden',
  },
  tipImage: {
    width: '100%',
    height: '100%',
  },
  tipCardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,143,0,0.2)',
  },
  tipFooterLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  tipFooterText: {
    color: 'rgba(255,255,255,0.4)',
    fontSize: 9,
  },
  tipId: {
    color: 'rgba(255,255,255,0.2)',
    fontSize: 9,
  },
  emptyTipsContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyTipsText: {
    color: TEXT_LIGHT,
    fontSize: 16,
    fontWeight: '600',
    marginTop: 15,
  },
  emptyTipsSubtext: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 13,
    marginTop: 5,
  },

  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.9)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  imageModalContent: {
    width: width,
    height: height,
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeModalButton: {
    position: 'absolute',
    top: 50,
    right: 20,
    zIndex: 10,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  fullScreenImage: {
    width: width,
    height: height * 0.8,
  },
});

export default AlertDetailsReport;
