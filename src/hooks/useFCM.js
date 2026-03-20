import { useEffect, useState, useCallback } from 'react';
import {
  initializeFirebase,
  requestNotificationPermission,
  getFCMToken,
  checkNotificationPermission,
  deleteFCMToken,
  onMessageListener,
  onNotificationOpenedListener,
  getInitialNotification,
} from '../config/firebase';

export const useFCM = () => {
  const [fcmToken, setFcmToken] = useState(null);
  const [hasPermission, setHasPermission] = useState(false);
  const [initializing, setInitializing] = useState(true);
  const [foregroundMessage, setForegroundMessage] = useState(null);

  // Initialize and check permission
  useEffect(() => {
    const init = async () => {
      try {
        setInitializing(true);
        await initializeFirebase();
        const permission = await checkNotificationPermission();
        setHasPermission(permission);

        if (permission) {
          const token = await getFCMToken();
          setFcmToken(token);
        }
      } catch (error) {
        console.error('Error initializing FCM:', error);
      } finally {
        setInitializing(false);
      }
    };

    init();
  }, []);

  // Set up message listeners
  useEffect(() => {
    // Listen to foreground messages
    const unsubscribeForeground = onMessageListener(remoteMessage => {
      setForegroundMessage(remoteMessage);
    });

    // Listen to notification opened events
    const unsubscribeOpened = onNotificationOpenedListener(remoteMessage => {
      console.log('Notification opened:', remoteMessage);
      // Handle navigation or other actions here
    });

    // Check for initial notification
    getInitialNotification().then(remoteMessage => {
      if (remoteMessage) {
        console.log('App opened from notification:', remoteMessage);
        // Handle navigation or other actions here
      }
    });

    return () => {
      unsubscribeForeground();
      unsubscribeOpened();
    };
  }, []);

  // Request permission and get token
  const requestPermission = useCallback(async () => {
    try {
      const granted = await requestNotificationPermission();
      setHasPermission(granted);

      if (granted) {
        const token = await getFCMToken();
        setFcmToken(token);
        return { success: true, token };
      }
      return { success: false, error: 'Permission denied' };
    } catch (error) {
      console.error('Error requesting permission:', error);
      return { success: false, error: error.message };
    }
  }, []);

  // Remove token
  const removeToken = useCallback(async () => {
    try {
      await deleteFCMToken();
      setFcmToken(null);
      return { success: true };
    } catch (error) {
      console.error('Error removing token:', error);
      return { success: false, error: error.message };
    }
  }, []);

  return {
    fcmToken,
    hasPermission,
    initializing,
    foregroundMessage,
    requestPermission,
    removeToken,
  };
};
