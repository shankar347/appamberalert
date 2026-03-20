// screens/NotificationSettings.js
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Switch,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { useNotification } from '../context/NotificationContext';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

const AMBER_PRIMARY = '#FF8F00';
const BACKGROUND_DARK = '#1A1A2E';
const TEXT_LIGHT = '#FFFFFF';
const CARD_BACKGROUND = 'rgba(255, 255, 255, 0.05)';

const NotificationSettings = () => {
  const { preferences, updatePreferences, hasPermission } = useNotification();
  const [localPrefs, setLocalPrefs] = useState(preferences);

  const togglePreference = async key => {
    const newValue = !localPrefs[key];
    setLocalPrefs(prev => ({ ...prev, [key]: newValue }));
    await updatePreferences({ [key]: newValue });
  };

  const SettingItem = ({
    icon,
    title,
    description,
    value,
    onToggle,
    disabled,
  }) => (
    <View style={styles.settingItem}>
      <View style={styles.settingIcon}>
        <MaterialCommunityIcons name={icon} size={24} color={AMBER_PRIMARY} />
      </View>
      <View style={styles.settingContent}>
        <Text style={styles.settingTitle}>{title}</Text>
        {description && (
          <Text style={styles.settingDescription}>{description}</Text>
        )}
      </View>
      <Switch
        value={value}
        onValueChange={onToggle}
        disabled={disabled}
        trackColor={{ false: '#767577', true: AMBER_PRIMARY }}
        thumbColor={value ? '#FFFFFF' : '#f4f3f4'}
      />
    </View>
  );

  return (
    <ScrollView style={styles.container}>
      {!hasPermission && (
        <View style={styles.warningBanner}>
          <MaterialCommunityIcons name="alert" size={24} color="#FF4444" />
          <Text style={styles.warningText}>
            Notification permissions not granted. Please enable them in
            settings.
          </Text>
        </View>
      )}

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Alert Types</Text>
        <SettingItem
          icon="alert"
          title="AMBER Alerts"
          description="Receive notifications for new AMBER alerts"
          value={localPrefs.amberAlerts}
          onToggle={() => togglePreference('amberAlerts')}
          disabled={!hasPermission}
        />
        <SettingItem
          icon="alert-decagram"
          title="Critical Alerts"
          description="Immediate notifications for critical cases"
          value={localPrefs.criticalAlerts}
          onToggle={() => togglePreference('criticalAlerts')}
          disabled={!hasPermission}
        />
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Alert Behavior</Text>
        <SettingItem
          icon="volume-high"
          title="Sound"
          description="Play sound for notifications"
          value={localPrefs.soundEnabled}
          onToggle={() => togglePreference('soundEnabled')}
          disabled={!hasPermission}
        />
        <SettingItem
          icon="vibrate"
          title="Vibration"
          description="Vibrate for notifications"
          value={localPrefs.vibrationEnabled}
          onToggle={() => togglePreference('vibrationEnabled')}
          disabled={!hasPermission}
        />
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BACKGROUND_DARK,
  },
  warningBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 68, 68, 0.1)',
    padding: 16,
    margin: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FF4444',
  },
  warningText: {
    color: TEXT_LIGHT,
    marginLeft: 12,
    flex: 1,
    fontSize: 14,
  },
  section: {
    padding: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: AMBER_PRIMARY,
    marginBottom: 16,
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: CARD_BACKGROUND,
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 143, 0, 0.2)',
  },
  settingIcon: {
    width: 40,
    alignItems: 'center',
  },
  settingContent: {
    flex: 1,
    marginLeft: 12,
  },
  settingTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: TEXT_LIGHT,
  },
  settingDescription: {
    fontSize: 12,
    color: TEXT_LIGHT,
    opacity: 0.7,
    marginTop: 2,
  },
});

export default NotificationSettings;
