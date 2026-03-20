// services/notificationService.js
import messaging from '@react-native-firebase/messaging';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import notifee, {
  AndroidImportance,
  AndroidStyle,
  EventType,
} from '@notifee/react-native';
import { apiUrl } from '../utils/tools';

class NotificationService {
  constructor() {
    this.onMessageListeners = [];
    this.onNotificationOpenedListeners = [];
    this.permissionGranted = false;
    this.permissionChecked = false;
    this.displayedNotifications = new Map(); // Track displayed notifications
    this.pendingNotifications = new Map(); // Track pending notifications
    this.navigationRef = null; // Navigation reference
    this.processingNotifications = new Set(); // Track notifications being processed
  }

  // Set navigation reference
  setNavigationRef(ref) {
    this.navigationRef = ref;
  }

  // Initialize the service
  async initialize() {
    try {
      // Check permission
      await this.checkPermission();

      // Create channels
      await this.createNotificationChannels();

      // Set up listeners
      this.onBackgroundMessage();

      console.log('✅ Notification service initialized');
    } catch (error) {
      console.error('Error initializing notification service:', error);
    }
  }

  // Check if we have permission without requesting
  async checkPermission() {
    try {
      const authStatus = await messaging().hasPermission();
      this.permissionGranted =
        authStatus === messaging.AuthorizationStatus.AUTHORIZED ||
        authStatus === messaging.AuthorizationStatus.PROVISIONAL;
      this.permissionChecked = true;
      console.log('Permission status:', this.permissionGranted);
      return this.permissionGranted;
    } catch (error) {
      console.error('Error checking permission:', error);
      return false;
    }
  }

  // Request permissions only when needed
  async requestUserPermission(force = false) {
    try {
      // First check if we already have permission
      const hasPermission = await this.checkPermission();

      if (hasPermission) {
        console.log('Already have notification permission');
        return true;
      }

      // Check if we've asked before and user denied
      const askedBefore = await AsyncStorage.getItem(
        'notification_permission_asked',
      );

      // If we've asked before and user denied, don't ask again unless forced
      if (askedBefore === 'true' && !force) {
        console.log('User previously denied permission, not asking again');
        return false;
      }

      // Request permission
      const authStatus = await messaging().requestPermission();
      const enabled =
        authStatus === messaging.AuthorizationStatus.AUTHORIZED ||
        authStatus === messaging.AuthorizationStatus.PROVISIONAL;

      // Save that we've asked for permission
      await AsyncStorage.setItem('notification_permission_asked', 'true');

      this.permissionGranted = enabled;
      this.permissionChecked = true;

      if (enabled) {
        console.log('Notification permission granted:', authStatus);
        await this.createNotificationChannels();
      } else {
        console.log('Notification permission denied by user');
      }

      return enabled;
    } catch (error) {
      console.error('Error requesting permission:', error);
      return false;
    }
  }

  // Create notification channels for Android
  async createNotificationChannels() {
    if (Platform.OS === 'android') {
      try {
        // Critical alerts channel
        await notifee.createChannel({
          id: 'amber_alerts_critical',
          name: 'Critical AMBER Alerts',
          importance: AndroidImportance.HIGH,
          sound: 'default',
          vibration: true,
          lights: true,
          bypassDnd: true,
          lockScreenVisibility: 1,
        });

        // Regular alerts channel
        await notifee.createChannel({
          id: 'amber_alerts',
          name: 'AMBER Alerts',
          importance: AndroidImportance.HIGH,
          sound: 'default',
          vibration: true,
          lights: true,
        });

        // General notifications channel
        await notifee.createChannel({
          id: 'general_notifications',
          name: 'General Notifications',
          importance: AndroidImportance.DEFAULT,
          sound: 'default',
          vibration: true,
        });

        console.log('✅ Notification channels created');
      } catch (error) {
        console.error('Error creating channels:', error);
      }
    }
  }

  // Get FCM token - only if permission is granted
  async getFCMToken() {
    try {
      // Check if we have permission
      const hasPermission = await this.checkPermission();

      if (!hasPermission) {
        console.log('Cannot get FCM token: No permission');
        return null;
      }

      // Register for remote messages (required for iOS)
      if (Platform.OS === 'ios') {
        await messaging().registerDeviceForRemoteMessages();
      }

      const token = await messaging().getToken();

      if (token) {
        await AsyncStorage.setItem('fcmToken', token);
        console.log(
          '✅ FCM token obtained successfully:',
          token.substring(0, 20) + '...',
        );
      }

      return token;
    } catch (error) {
      console.error('Error getting FCM token:', error);
      return null;
    }
  }

  // Generate or get device ID
  async getDeviceId() {
    try {
      let deviceId = await AsyncStorage.getItem('deviceId');
      if (!deviceId) {
        deviceId =
          Platform.OS +
          '_' +
          Date.now() +
          '_' +
          Math.random().toString(36).substring(7);
        await AsyncStorage.setItem('deviceId', deviceId);
      }
      return deviceId;
    } catch (error) {
      console.error('Error getting device ID:', error);
      return Platform.OS + '_' + Date.now();
    }
  }

  // Send token to backend - only if permission is granted
  async registerTokenWithBackend(token) {
    try {
      // Double-check permission before API call
      const hasPermission = await this.checkPermission();

      if (!hasPermission) {
        console.log('Cannot register token: No notification permission');
        return false;
      }

      const userToken = await AsyncStorage.getItem('user');
      if (!userToken) {
        console.log('No user token available');
        return false;
      }

      const parsed = JSON.parse(userToken);

      // Get or create device ID
      const deviceId = await this.getDeviceId();

      const payload = {
        token: token,
        deviceType: Platform.OS,
        deviceId: deviceId,
        enabled: true,
      };

      console.log('Registering token with backend:', {
        deviceId,
        deviceType: Platform.OS,
      });

      const response = await fetch(`${apiUrl}/notification/fcm-token`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${parsed.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const result = await response.json();

      if (result.success) {
        console.log('✅ FCM token registered successfully');
        await AsyncStorage.setItem('notification_registered', 'true');
        return true;
      } else {
        console.log('❌ Failed to register FCM token:', result.message);
        return false;
      }
    } catch (error) {
      console.error('Error registering FCM token:', error);
      return false;
    }
  }

  // Remove token from backend
  async removeTokenFromBackend(token) {
    try {
      const userToken = await AsyncStorage.getItem('user');
      if (!userToken) return false;

      const parsed = JSON.parse(userToken);
      const deviceId = await AsyncStorage.getItem('deviceId');

      const response = await fetch(`${apiUrl}/notification/fcm-token`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${parsed.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          token,
          deviceId,
        }),
      });

      const result = await response.json();

      if (result.success) {
        console.log('✅ FCM token removed successfully');
        await AsyncStorage.removeItem('notification_registered');
        return true;
      }

      return false;
    } catch (error) {
      console.error('Error removing FCM token:', error);
      return false;
    }
  }

  // Handle foreground messages - with deduplication
  onMessage(callback) {
    this.onMessageListeners.push(callback);

    return messaging().onMessage(async remoteMessage => {
      // Check permission before showing notification
      const hasPermission = await this.checkPermission();

      if (!hasPermission) {
        console.log('Permission denied, not showing notification');
        return;
      }

      console.log('📱 Foreground message received');

      // Display notification with deduplication
      await this.displayLocalNotification(remoteMessage);

      // Call all listeners
      this.onMessageListeners.forEach(listener => listener(remoteMessage));
    });
  }

  // Handle background messages - with deduplication
  onBackgroundMessage() {
    messaging().setBackgroundMessageHandler(async remoteMessage => {
      console.log('📱 Background message received');

      // Display notification with deduplication
      await this.displayLocalNotification(remoteMessage);

      return Promise.resolve();
    });
  }

  // Handle notification open
  onNotificationOpened(callback) {
    this.onNotificationOpenedListeners.push(callback);

    return messaging().onNotificationOpenedApp(remoteMessage => {
      console.log('📱 Notification opened from background');
      this.onNotificationOpenedListeners.forEach(listener =>
        listener(remoteMessage),
      );
    });
  }

  // Handle notification actions
  async onActionPress(actionId, notification) {
    console.log('Action pressed:', actionId);

    if (actionId === 'VIEW_MORE' || actionId === 'default') {
      const { data } = notification;
      if (data && data.alertId && this.navigationRef) {
        console.log('Navigating to alert:', data.alertId);

        // Small delay to ensure navigation is ready
        setTimeout(() => {
          if (data?.type === 'AMBER_ALERT') {
            this.navigationRef.navigate('AlertDetails', {
              alertId: data.alertId,
            });
          }
        }, 500);
      }
    }
  }

  // Check initial notification
  async getInitialNotification() {
    try {
      const remoteMessage = await messaging().getInitialNotification();
      if (remoteMessage) {
        console.log('📱 Notification opened from quit state');
        return remoteMessage;
      }
      return null;
    } catch (error) {
      console.error('Error getting initial notification:', error);
      return null;
    }
  }

  // Display local notification with STRICT deduplication
  async displayLocalNotification(remoteMessage) {
    try {
      // Check permission
      const hasPermission = await this.checkPermission();
      if (!hasPermission) {
        console.log('Cannot display notification: No permission');
        return;
      }

      // Extract data
      const { notification, data } = remoteMessage;
      const alertId = data?.alertId || data?.id;

      if (!alertId) {
        console.log('No alert ID found, skipping');
        return;
      }

      // CRITICAL: Check if we're already processing this notification
      const processingKey = `processing_${alertId}`;
      if (this.processingNotifications.has(processingKey)) {
        console.log(
          `⚠️ Already processing notification for alert ${alertId}, skipping`,
        );
        return;
      }

      // Check if we've already displayed this notification recently (10 second debounce)
      const now = Date.now();
      const lastDisplayed = this.displayedNotifications.get(alertId);

      if (lastDisplayed && now - lastDisplayed < 10000) {
        console.log(
          `⚠️ Notification for alert ${alertId} was shown ${
            (now - lastDisplayed) / 1000
          }s ago, skipping duplicate`,
        );
        return;
      }

      // Check pending notifications
      if (this.pendingNotifications.has(alertId)) {
        console.log(
          `⚠️ Notification for alert ${alertId} is pending, skipping`,
        );
        return;
      }

      // Mark as processing
      this.processingNotifications.add(processingKey);
      this.pendingNotifications.set(alertId, now);

      // Get notification content
      const title = notification?.title || data?.title || 'AMBER Alert';
      const body = notification?.body || data?.body || 'New notification';
      const imageUrl = data?.image || data?.childPhoto || null;

      const channelId =
        data?.priority === 'critical'
          ? 'amber_alerts_critical'
          : 'amber_alerts';

      console.log('Displaying notification:', {
        alertId,
        title: title.substring(0, 30),
        hasImage: !!imageUrl,
      });

      // Cancel any existing notification for this alert
      await notifee.cancelNotification(alertId);

      // Build Android notification
      const androidConfig = {
        channelId,
        pressAction: { id: 'default' },
        color: data?.priority === 'critical' ? '#FF4444' : '#FF8F00',
        importance:
          data?.priority === 'critical'
            ? AndroidImportance.HIGH
            : AndroidImportance.DEFAULT,
        sound: 'default',
        smallIcon: 'ic_launcher',
        showTimestamp: true,
        actions: [
          {
            title: 'View More',
            pressAction: { id: 'VIEW_MORE' },
          },
        ],
      };

      // Add big picture style if image exists
      if (imageUrl) {
        androidConfig.style = {
          type: AndroidStyle.BIGPICTURE,
          picture: imageUrl,
          title: title,
          summary: body,
        };
      }

      // Display notification
      const notificationId = await notifee.displayNotification({
        id: alertId, // Use alertId as ID to replace existing
        title: title,
        body: body,
        data: data,
        android: androidConfig,
        ios: {
          sound: 'default',
          foregroundPresentationOptions: {
            alert: true,
            badge: true,
            sound: true,
          },
          attachments: imageUrl ? [{ url: imageUrl }] : [],
          categoryId: 'AMBER_ALERT',
        },
      });

      console.log('✅ Notification displayed with ID:', notificationId);

      // Update tracking maps
      this.displayedNotifications.set(alertId, now);

      // Clean up after delay
      setTimeout(() => {
        this.pendingNotifications.delete(alertId);
        this.processingNotifications.delete(processingKey);
      }, 5000);

      // Clean up old entries (keep last 20)
      if (this.displayedNotifications.size > 20) {
        const oldestKeys = Array.from(this.displayedNotifications.keys())
          .sort(
            (a, b) =>
              this.displayedNotifications.get(a) -
              this.displayedNotifications.get(b),
          )
          .slice(0, this.displayedNotifications.size - 20);

        oldestKeys.forEach(key => this.displayedNotifications.delete(key));
      }
    } catch (error) {
      console.error('❌ Error displaying notification:', error);
      // Clean up processing flag on error
      if (remoteMessage?.data?.alertId) {
        this.processingNotifications.delete(
          `processing_${remoteMessage.data.alertId}`,
        );
      }
    }
  }

  // Set up event listeners for notification actions
  setupActionListeners() {
    // Foreground events
    const foregroundUnsubscribe = notifee.onForegroundEvent(
      ({ type, detail }) => {
        console.log('Foreground event type:', type);

        if (
          type === EventType.ACTION_PRESS &&
          detail.pressAction.id === 'VIEW_MORE'
        ) {
          this.onActionPress(detail.pressAction.id, detail.notification);
        } else if (type === EventType.PRESS) {
          this.onActionPress('default', detail.notification);
        }
      },
    );

    // Background events
    notifee.onBackgroundEvent(async ({ type, detail }) => {
      console.log('Background event type:', type);

      if (
        type === EventType.ACTION_PRESS &&
        detail.pressAction.id === 'VIEW_MORE'
      ) {
        // Store for when app opens
        if (detail.notification?.data) {
          await AsyncStorage.setItem(
            'pendingNotification',
            JSON.stringify(detail.notification.data),
          );
        }
      } else if (type === EventType.PRESS) {
        if (detail.notification?.data) {
          await AsyncStorage.setItem(
            'pendingNotification',
            JSON.stringify(detail.notification.data),
          );
        }
      }
    });

    return foregroundUnsubscribe;
  }

  // Update notification preferences
  async updateNotificationPreferences(preferences) {
    try {
      const hasPermission = await this.checkPermission();

      if (!hasPermission) {
        console.log('Cannot update preferences: No permission');
        return null;
      }

      const userToken = await AsyncStorage.getItem('user');
      if (!userToken) return null;

      const parsed = JSON.parse(userToken);
      const response = await fetch(`${apiUrl}/notification/preferences`, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${parsed.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(preferences),
      });

      const result = await response.json();
      if (result.success) {
        await AsyncStorage.setItem(
          'notificationPreferences',
          JSON.stringify(result.data),
        );
      }
      return result;
    } catch (error) {
      console.error('Error updating preferences:', error);
      return null;
    }
  }

  // Check if notifications are fully enabled
  async isNotificationEnabled() {
    try {
      const hasPermission = await this.checkPermission();
      const registered = await AsyncStorage.getItem('notification_registered');
      return hasPermission && registered === 'true';
    } catch (error) {
      console.error('Error checking notification enabled:', error);
      return false;
    }
  }

  // Reset permission state (useful for logout)
  async resetState() {
    this.permissionGranted = false;
    this.permissionChecked = false;
    this.onMessageListeners = [];
    this.onNotificationOpenedListeners = [];
    this.displayedNotifications.clear();
    this.pendingNotifications.clear();
    this.processingNotifications.clear();
  }

  // Cleanup
  cleanup() {
    this.onMessageListeners = [];
    this.onNotificationOpenedListeners = [];
    this.displayedNotifications.clear();
    this.pendingNotifications.clear();
    this.processingNotifications.clear();
  }
}

export default new NotificationService();
