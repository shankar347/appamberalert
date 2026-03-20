// src/config/firebase.js
import messaging from '@react-native-firebase/messaging';
import { Platform } from 'react-native';
import { PermissionsAndroid } from 'react-native';

let initialized = false;

/**
 * Initialize Firebase and check if everything is working
 */
export const initializeFirebase = async () => {
  if (!initialized) {
    try {
      // Check if messaging is available
      if (!messaging) {
        throw new Error('Firebase messaging not available');
      }

      // Register for remote messages (required for iOS)
      if (Platform.OS === 'ios') {
        await messaging().registerDeviceForRemoteMessages();
      }

      initialized = true;
      console.log('✅ Firebase initialized successfully');
      return true;
    } catch (error) {
      console.error('❌ Error initializing Firebase:', error);
      throw error;
    }
  }
  return true;
};

/**
 * Request notification permissions (Android & iOS)
 */
export const requestNotificationPermission = async () => {
  try {
    await initializeFirebase();

    // For Android 13+ (API 33+), we need to request notification permission
    if (Platform.OS === 'android' && Platform.Version >= 33) {
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
      );

      if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
        console.log('❌ Notification permission denied on Android');
        return false;
      }
    }

    // Request FCM permission
    const authStatus = await messaging().requestPermission();
    const enabled =
      authStatus === messaging.AuthorizationStatus.AUTHORIZED ||
      authStatus === messaging.AuthorizationStatus.PROVISIONAL;

    if (enabled) {
      console.log('✅ Notification permission granted:', authStatus);
    } else {
      console.log('❌ Notification permission denied:', authStatus);
    }

    return enabled;
  } catch (error) {
    console.error('❌ Error requesting notification permission:', error);
    return false;
  }
};

/**
 * Get FCM token
 */
// In src/config/firebase.js
export const getFCMToken = async () => {
  try {
    await initializeFirebase();

    // Register for remote messages (especially important for iOS)
    if (Platform.OS === 'ios') {
      await messaging().registerDeviceForRemoteMessages();
    }

    // Get the token
    const token = await messaging().getToken();

    if (token) {
      console.log('✅ FCM Token obtained');
      return token;
    } else {
      console.log('❌ No FCM token available');
      return null;
    }
  } catch (error) {
    console.error('❌ Error getting FCM token:', error);
    return null;
  }
};

/**
 * Check if we have notification permission
 */
export const checkNotificationPermission = async () => {
  try {
    await initializeFirebase();

    // Check Android 13+ permission
    if (Platform.OS === 'android' && Platform.Version >= 33) {
      const hasPermission = await PermissionsAndroid.check(
        PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
      );
      if (!hasPermission) return false;
    }

    // Check FCM permission
    const hasPermission = await messaging().hasPermission();
    return hasPermission;
  } catch (error) {
    console.error('❌ Error checking notification permission:', error);
    return false;
  }
};

/**
 * Delete FCM token (when user logs out or disables notifications)
 */
export const deleteFCMToken = async () => {
  try {
    await initializeFirebase();
    await messaging().deleteToken();
    await messaging().setAutoInitEnabled(false);
    console.log('✅ FCM token deleted in firebase');
    return true;
  } catch (error) {
    console.error('❌ Error deleting FCM token:', error);
    throw error;
  }
};

/**
 * Set up foreground message handler
 * @param {Function} callback - Function to call when message is received
 */
export const onMessageListener = callback => {
  return messaging().onMessage(async remoteMessage => {
    console.log('📨 Foreground message received:', remoteMessage);
    callback(remoteMessage);
  });
};

/**
 * Set up background message handler
 */
export const setupBackgroundMessageHandler = () => {
  messaging().setBackgroundMessageHandler(async remoteMessage => {
    console.log('📨 Background message received:', remoteMessage);
    // Handle background message here
    return Promise.resolve();
  });
};

/**
 * Set up notification opened handler (when user taps notification)
 * @param {Function} callback - Function to call when notification is opened
 */
export const onNotificationOpenedListener = callback => {
  return messaging().onNotificationOpenedApp(remoteMessage => {
    console.log('📨 Notification opened from background state:', remoteMessage);
    callback(remoteMessage);
  });
};

/**
 * Get initial notification (when app is opened from quit state by tapping notification)
 */
export const getInitialNotification = async () => {
  try {
    await initializeFirebase();
    const remoteMessage = await messaging().getInitialNotification();
    console.log(
      '📨 Initial notification (opened from quit state):',
      remoteMessage,
    );
    return remoteMessage;
  } catch (error) {
    console.error('❌ Error getting initial notification:', error);
    return null;
  }
};

/**
 * Complete setup for notifications (call this once in your App.js)
 */
export const setupNotifications = async () => {
  try {
    await initializeFirebase();

    // Set up background handler
    setupBackgroundMessageHandler();

    // Get any initial notification
    const initialNotification = await getInitialNotification();

    return {
      success: true,
      initialNotification,
    };
  } catch (error) {
    console.error('❌ Error setting up notifications:', error);
    return {
      success: false,
      error: error.message,
    };
  }
};

export default {
  initializeFirebase,
  requestNotificationPermission,
  getFCMToken,
  checkNotificationPermission,
  deleteFCMToken,
  onMessageListener,
  setupBackgroundMessageHandler,
  onNotificationOpenedListener,
  getInitialNotification,
  setupNotifications,
};
