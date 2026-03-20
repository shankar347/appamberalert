import { StatusBar, StyleSheet, View, Alert, AppState, Linking } from 'react-native';
import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useEffect, useRef, useContext, useState } from 'react';
import notifee, { EventType } from '@notifee/react-native';
import messaging from '@react-native-firebase/messaging';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform as RNPlatform } from 'react-native';
import DeviceInfo from 'react-native-device-info';

import Appnavigation from './src/utils/appnavigation';
import { AuthProvider, AuthContext } from './src/context/AuthContext';
import { NotificationProvider } from './src/context/NotificationContext';
import NotificationService from './src/services/notificationService';
import { apiUrl } from './src/utils/tools';

const BACKGROUND_DARK = '#1A1A2E';
const NOTIFICATION_PREFERENCES_KEY = 'notificationPreferences';
const NOTIFICATION_PERMISSION_KEY = 'notificationPermissionAsked';

// Function to get auth token from AsyncStorage
const getToken = async () => {
  try {
    const raw = await AsyncStorage.getItem('user');
    return raw ? JSON.parse(raw).token : null;
  } catch {
    return null;
  }
};

// Function to check if user has enabled notifications in the app
const checkUserNotificationPreference = async (userId) => {
  try {
    const savedPrefs = await AsyncStorage.getItem(NOTIFICATION_PREFERENCES_KEY);
    if (savedPrefs) {
      const prefs = JSON.parse(savedPrefs);
      return prefs.userId === userId && prefs.enabled === true;
    }
    return false;
  } catch (error) {
    console.error('Error checking user preference:', error);
    return false;
  }
};

// Inner component to access Auth context
const AppContent = () => {
  const { user } = useContext(AuthContext);
  const navigationRef = useRef();
  const appState = useRef(AppState.currentState);
  const [permissionGranted, setPermissionGranted] = useState(false);
  const [permissionAsked, setPermissionAsked] = useState(false);
  const [setupComplete, setSetupComplete] = useState(false);
  const [userPreference, setUserPreference] = useState(false);

  // Set navigation reference in NotificationService
  useEffect(() => {
    if (navigationRef.current) {
      NotificationService.setNavigationRef(navigationRef.current);
    }
  }, [navigationRef.current]);

  // Check permission status on mount
  useEffect(() => {
    const checkInitialPermission = async () => {
      const asked = await AsyncStorage.getItem(NOTIFICATION_PERMISSION_KEY);
      setPermissionAsked(!!asked);

      const hasPermission = await NotificationService.checkPermission();
      setPermissionGranted(hasPermission);
    };

    checkInitialPermission();
  }, []);

  // Check user preference when user changes
  useEffect(() => {
    const checkPreference = async () => {
      if (user?._id) {
        const enabled = await checkUserNotificationPreference(user._id);
        setUserPreference(enabled);
      } else {
        setUserPreference(false);
      }
    };

    checkPreference();
  }, [user]);

  // Initialize notifications - NOW HONORS USER PREFERENCE
  useEffect(() => {
    const initializeNotifications = async () => {
      try {
        // Check if user has enabled notifications
        let shouldEnable = false;

        if (user?._id) {
          shouldEnable = await checkUserNotificationPreference(user._id);
        }

        console.log('Notification initialization:', {
          userLoggedIn: !!user?._id,
          userPreference: shouldEnable,
          permissionAsked,
          permissionGranted
        });

        // Only proceed with full setup if user has enabled notifications
        if (shouldEnable) {
          // User wants notifications enabled
          if (!permissionAsked) {
            // First time - ask for permission
            const granted = await NotificationService.requestUserPermission();
            setPermissionGranted(granted);
            setPermissionAsked(true);

            if (!granted) {
              console.log('User denied notification permission');
              return;
            }
          } else if (!permissionGranted) {
            // User previously denied but now wants notifications
            console.log('User wants notifications but permission was denied');
            // You might want to show a prompt asking them to enable in settings
            // Alert.alert(
            //   'Enable Notifications',
            //   'Please enable notifications in your device settings to receive AMBER alerts.',
            //   [
            //     { text: 'Cancel', style: 'cancel' },
            //     {
            //       text: 'Open Settings',
            //       onPress: () => {
            //         if (RNPlatform.OS === 'ios') {
            //           Linking.openURL('app-settings:');
            //         } else {
            //           Linking.openSettings();
            //         }
            //       }
            //     }
            //   ]
            // );
            return;
          }

          // If we reach here, permission is granted and user wants notifications
          if (permissionGranted) {
            // Create notification channels (Android)
            await NotificationService.createNotificationChannels();

            // Set up message handlers
            const unsubscribeForeground = NotificationService.onMessage(async remoteMessage => {
              console.log('📨 Foreground message received');
              // The service handles displaying notifications
            });

            // Set up background handler
            NotificationService.onBackgroundMessage();

            // Set up notification opened handler
            const unsubscribeOpened = NotificationService.onNotificationOpened(remoteMessage => {
              console.log('📨 Notification opened');
            });

            // Check initial notification
            const initialNotification = await NotificationService.getInitialNotification();
            if (initialNotification) {
              console.log('📨 Initial notification:', initialNotification);
              // Handle navigation after a short delay to ensure navigation is ready
              setTimeout(() => {
                if (navigationRef.current) {
                  const { data } = initialNotification;
                  if (data?.type === 'AMBER_ALERT' || data?.type === 'new_alert') {
                    navigationRef.current.navigate('AlertDetails', {
                      alertId: data.alertId || data.id,
                    });
                  } else if (data?.type === 'tip_update') {
                    navigationRef.current.navigate('AlertDetails', {
                      alertId: data.alertId,
                      activeTab: 'tips',
                    });
                  }
                }
              }, 1000);
            }

            // Save token to backend
            const token = await NotificationService.getFCMToken();
            if (token && user?._id) {
              await NotificationService.registerTokenWithBackend(token, user._id);
            }

            return () => {
              unsubscribeForeground();
              unsubscribeOpened();
            };
          }
        } else {
          // User has disabled notifications - clean up any existing registrations
          console.log('Notifications disabled by user preference - cleaning up');

          // Remove token from backend
          const token = await AsyncStorage.getItem('fcmToken');
          if (token && user?._id) {
            await NotificationService.removeTokenFromBackend(token);
          }

          // Clear local registration flag
          await AsyncStorage.removeItem('notification_registered');
        }
      } catch (error) {
        console.error('Error in notification setup:', error);
      } finally {
        setSetupComplete(true);
      }
    };

    initializeNotifications();
  }, [permissionAsked, permissionGranted, user, userPreference]);

  // Set up Notifee event listeners
  useEffect(() => {
    // Set up foreground event listener
    const unsubscribeForeground = notifee.onForegroundEvent(({ type, detail }) => {
      console.log('Notifee foreground event:', type, detail);

      switch (type) {
        case EventType.DISMISSED:
          console.log('User dismissed notification', detail.notification);
          break;
        case EventType.PRESS:
          console.log('User pressed notification', detail.notification);
          // Handle notification press
          if (detail.notification?.data && navigationRef.current) {
            const { data } = detail.notification;
            setTimeout(() => {
              if (data?.type === 'AMBER_ALERT' || data?.type === 'new_alert') {
                navigationRef.current.navigate('AlertDetails', {
                  alertId: data.alertId || data.id,
                });
              } else if (data?.type === 'tip_update') {
                navigationRef.current.navigate('AlertDetails', {
                  alertId: data.alertId,
                  activeTab: 'tips',
                });
              }
            }, 500);
          }
          break;
        case EventType.ACTION_PRESS:
          console.log('User pressed an action', detail);
          break;
      }
    });

    // Set up background event listener
    notifee.onBackgroundEvent(async ({ type, detail }) => {
      console.log('Notifee background event:', type, detail);

      if (type === EventType.PRESS) {
        // Handle background press - you might want to store this for when app opens
        if (detail.notification?.data) {
          await AsyncStorage.setItem('pendingNotification', JSON.stringify(detail.notification.data));
        }
      }
    });

    return () => {
      unsubscribeForeground();
    };
  }, [navigationRef.current]);

  // Check for pending notification from background
  useEffect(() => {
    const checkPendingNotification = async () => {
      const pendingStr = await AsyncStorage.getItem('pendingNotification');
      if (pendingStr) {
        const pending = JSON.parse(pendingStr);
        await AsyncStorage.removeItem('pendingNotification');

        // Navigate to the alert
        setTimeout(() => {
          if (navigationRef.current) {
            if (pending?.type === 'AMBER_ALERT' || pending?.type === 'new_alert') {
              navigationRef.current.navigate('AlertDetails', {
                alertId: pending.alertId || pending.id,
              });
            } else if (pending?.type === 'tip_update') {
              navigationRef.current.navigate('AlertDetails', {
                alertId: pending.alertId,
                activeTab: 'tips',
              });
            }
          }
        }, 1000);
      }
    };

    if (navigationRef.current) {
      checkPendingNotification();
    }
  }, [navigationRef.current]);

  // This component needs to render something - children are passed from parent
  return null; // This is fine as it's a wrapper component
};

function App() {
  const navigationRef = useRef();

  return (
    <>
      <StatusBar
        barStyle="light-content"
        backgroundColor={BACKGROUND_DARK}
        translucent={false}
      />
      <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
        <AuthProvider>
          <NotificationProvider>
            <NavigationContainer ref={navigationRef}>
              <View style={{ flex: 1 }}>
                <AppContent />
                <Appnavigation />
              </View>
            </NavigationContainer>
          </NotificationProvider>
        </AuthProvider>
      </SafeAreaView>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BACKGROUND_DARK,
  },
});

export default App;