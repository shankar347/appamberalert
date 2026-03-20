import React, { useState, useContext } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  SafeAreaView,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { AuthContext } from '../context/AuthContext';
import { apiUrl } from '../utils/tools';
import useNotification from '../hooks/useNotification';
import Notification from '../components/Notification';

const AMBER_PRIMARY = '#FF8F00';
const BACKGROUND_DARK = '#1A1A2E';
const TEXT_LIGHT = '#FFFFFF';
const TEXT_MUTED = 'rgba(255,255,255,0.6)';

const LoginScreen = ({ navigation }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const { login } = useContext(AuthContext);
  const { notification, showNotification, hideNotification } =
    useNotification();

  const handleLogin = async () => {
    // Validation
    if (!email.trim()) {
      showNotification('error', 'Email is required');
      return;
    }
    if (!password.trim()) {
      showNotification('error', 'Password is required');
      return;
    }

    setLoading(true);
    showNotification('info', 'Logging in...');

    try {
      const response = await fetch(`${apiUrl}/user/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: email.trim(),
          password: password,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        showNotification('error', data.message || 'Login failed');
        setLoading(false);
        return;
      }

      // Save user data in context
      await login(data.data);

      showNotification('success', 'Login successful!');

      // Navigate after short delay
      setTimeout(() => {
        navigation.navigate('Home');
      }, 1500);
    } catch (error) {
      showNotification(
        'error',
        error.message || 'Network error. Please try again.',
      );
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.scrollContent}>
          {/* Back Button */}
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Icon name="arrow-left" size={26} color={TEXT_LIGHT} />
          </TouchableOpacity>

          {/* Header */}
          <View style={styles.header}>
            <Icon name="shield-lock" size={60} color={AMBER_PRIMARY} />
            <Text style={styles.title}>Secure Login</Text>
            <Text style={styles.subtitle}>Access the AMBER Alert system</Text>
          </View>

          {/* Form */}
          <View style={styles.form}>
            {/* Email Field - Changed from Username to Email */}
            <View style={styles.inputContainer}>
              <Icon
                name="email-outline"
                size={20}
                color={AMBER_PRIMARY}
                style={styles.inputIcon}
              />
              <TextInput
                style={styles.input}
                placeholder="Email"
                placeholderTextColor={TEXT_MUTED}
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                keyboardType="email-address"
                editable={!loading}
              />
            </View>

            {/* Password Field */}
            <View style={styles.inputContainer}>
              <Icon
                name="lock-outline"
                size={20}
                color={AMBER_PRIMARY}
                style={styles.inputIcon}
              />
              <TextInput
                style={styles.input}
                placeholder="Password"
                placeholderTextColor={TEXT_MUTED}
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                editable={!loading}
              />
            </View>

            {/* Login Button */}
            <TouchableOpacity
              style={[
                styles.loginButton,
                loading && styles.loginButtonDisabled,
              ]}
              onPress={handleLogin}
              activeOpacity={0.8}
              disabled={loading}
            >
              <Icon name="login" size={20} color="#000" />
              <Text style={styles.loginButtonText}>
                {loading ? 'LOGGING IN...' : 'LOGIN'}
              </Text>
            </TouchableOpacity>

            {/* Register Link */}
            <View style={styles.footer}>
              <Text style={styles.footerText}>Don't have an account?</Text>
              <TouchableOpacity onPress={() => navigation.navigate('Welcome')}>
                <Text style={styles.footerLink}> Register</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <Notification
        visible={notification.visible}
        type={notification.type}
        message={notification.message}
        onClose={hideNotification}
        duration={3000}
        position="top"
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BACKGROUND_DARK,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 25,
    paddingTop: 40,
  },
  backButton: {
    marginBottom: 20,
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: TEXT_LIGHT,
    marginTop: 15,
    letterSpacing: 1,
  },
  subtitle: {
    fontSize: 14,
    color: TEXT_MUTED,
    marginTop: 6,
  },
  form: {
    width: '100%',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
    borderRadius: 12,
    paddingHorizontal: 15,
    marginBottom: 20,
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  inputIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    color: TEXT_LIGHT,
    fontSize: 16,
    paddingVertical: 14,
  },
  forgotPassword: {
    alignSelf: 'flex-end',
    marginBottom: 25,
  },
  forgotPasswordText: {
    color: AMBER_PRIMARY,
    fontSize: 14,
  },
  loginButton: {
    flexDirection: 'row',
    backgroundColor: AMBER_PRIMARY,
    paddingVertical: 16,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    marginBottom: 30,
  },
  loginButtonDisabled: {
    opacity: 0.6,
  },
  loginButtonText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#000',
    marginLeft: 6,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 15,
  },
  footerText: {
    color: TEXT_MUTED,
    fontSize: 14,
  },
  footerLink: {
    color: AMBER_PRIMARY,
    fontSize: 14,
    fontWeight: '700',
  },
  policeLogin: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 10,
  },
  policeLoginText: {
    color: AMBER_PRIMARY,
    fontSize: 14,
    fontWeight: '500',
  },
});

export default LoginScreen;
