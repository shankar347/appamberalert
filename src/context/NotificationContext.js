// context/NotificationContext.js
import React, { createContext, useContext, useEffect, useState } from 'react';
import NotificationService from '../services/notificationService';
import { Alert, Platform } from 'react-native';

const NotificationContext = createContext();

export const useNotification = () => useContext(NotificationContext);

export const NotificationProvider = ({ children }) => {
  const [fcmToken, setFcmToken] = useState(null);
  const [hasPermission, setHasPermission] = useState(false);
  const [lastNotification, setLastNotification] = useState(null);
  const [preferences, setPreferences] = useState({
    amberAlerts: true,
    criticalAlerts: true,
    soundEnabled: true,
    vibrationEnabled: true,
  });

  useEffect(() => {
    initializeNotifications();
    return () => {
      NotificationService.cleanup();
    };
  }, []);

  const initializeNotifications = async () => {
    try {
      // Request permission
      const granted = await NotificationService.requestUserPermission();
      setHasPermission(granted);

      if (granted) {
        // Get FCM token
        const token = await NotificationService.getFCMToken();
        setFcmToken(token);

        // Register token with backend
        if (token) {
          await NotificationService.registerTokenWithBackend(token);
        }

        // Setup message handlers
        setupMessageHandlers();

        // Check for initial notification
        const initialNotification =
          await NotificationService.getInitialNotification();
        if (initialNotification) {
          handleNotification(initialNotification);
        }
      }
    } catch (error) {
      console.error('Error initializing notifications:', error);
    }
  };

  const setupMessageHandlers = () => {
    // Foreground messages
    NotificationService.onMessage(handleNotification);

    // Background messages opened
    NotificationService.onNotificationOpened(handleNotification);
  };

  const handleNotification = remoteMessage => {
    setLastNotification(remoteMessage);

    const { data } = remoteMessage;
    if (data?.type === 'AMBER_ALERT') {
      // Show in-app alert for critical messages
      if (data.priority === 'critical') {
        Alert.alert(
          '🚨 CRITICAL AMBER ALERT',
          remoteMessage.notification?.body || 'New AMBER Alert issued',
          [
            { text: 'Dismiss', style: 'cancel' },
            {
              text: 'View Details',
              onPress: () => navigateToAlert(data.alertId),
            },
          ],
        );
      }
    }
  };

  const navigateToAlert = alertId => {
    // Use your navigation service to navigate to alert details
    console.log('Navigate to alert:', alertId);
  };

  const updatePreferences = async newPreferences => {
    const result = await NotificationService.updateNotificationPreferences(
      newPreferences,
    );
    if (result?.success) {
      setPreferences(prev => ({ ...prev, ...newPreferences }));
    }
  };

  const value = {
    fcmToken,
    hasPermission,
    lastNotification,
    preferences,
    updatePreferences,
    refreshToken: () => initializeNotifications(),
  };

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
};
