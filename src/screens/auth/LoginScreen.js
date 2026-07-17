import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, Image,
  StyleSheet, ScrollView, KeyboardAvoidingView,
  Platform, Alert, ActivityIndicator, Modal,
} from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { COLORS } from '../../utils/constants';
import { getSafeErrorMessage } from '../../utils/errorHelpers';

const LoginScreen = () => {
  const { login, resetPassword } = useAuth();
  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading]   = useState(false);

  // Forgot password modal state
  const [fpVisible, setFpVisible]   = useState(false);
  const [fpEmail, setFpEmail]       = useState('');
  const [fpLoading, setFpLoading]   = useState(false);
  const [fpSent, setFpSent]         = useState(false);

  const handleLogin = async () => {
    if (!email.trim() || !password) {
      Alert.alert('Missing fields', 'Please enter your email and password.');
      return;
    }
    setLoading(true);
    try {
      await login(email.trim().toLowerCase(), password);
    } catch (err) {
      console.error(err);
      Alert.alert('Login failed', getSafeErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const openForgotPassword = () => {
    setFpEmail(email.trim()); // pre-fill with whatever was typed
    setFpSent(false);
    setFpVisible(true);
  };

  const handleResetPassword = async () => {
    if (!fpEmail.trim()) {
      Alert.alert('Required', 'Please enter your email address.');
      return;
    }
    setFpLoading(true);
    try {
      await resetPassword(fpEmail.trim());
      setFpSent(true);
    } catch (err) {
      console.error(err);
      Alert.alert('Error', getSafeErrorMessage(err));
    } finally {
      setFpLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        {/* Header */}
        <View style={styles.header}>
          <Image
            source={require('../../assets/ambrits_attendance_logo_1779281498186.png')}
            style={styles.logoImage}
          />
          <Text style={styles.appName}>Ambrits Attendance</Text>
          <Text style={styles.tagline}>Track presence. Effortlessly.</Text>
        </View>

        {/* Card */}
        <View style={styles.card}>
          <Text style={styles.title}>Welcome back</Text>
          <Text style={styles.subtitle}>Sign in to your account</Text>

          <Text style={styles.label}>Email</Text>
          <TextInput
            style={styles.input}
            placeholder="you@example.com"
            placeholderTextColor={COLORS.textSecondary}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
          />

          <Text style={styles.label}>Password</Text>
          <View style={styles.passwordContainer}>
            <TextInput
              style={styles.inputFlex}
              placeholder="••••••••"
              placeholderTextColor={COLORS.textSecondary}
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
            />
            <TouchableOpacity
              style={styles.eyeBtn}
              onPress={() => setShowPassword(!showPassword)}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Text style={styles.eyeIcon}>{showPassword ? '👁️' : '🔒'}</Text>
            </TouchableOpacity>
          </View>

          {/* Forgot Password link */}
          <TouchableOpacity style={styles.forgotWrap} onPress={openForgotPassword} activeOpacity={0.7}>
            <Text style={styles.forgotLink}>Forgot password?</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.btn, loading && styles.btnDisabled]}
            onPress={handleLogin}
            disabled={loading}
            activeOpacity={0.85}
          >
            {loading
              ? <ActivityIndicator color={COLORS.white} />
              : <Text style={styles.btnText}>Sign In</Text>
            }
          </TouchableOpacity>
        </View>

        {/* Info note — no public registration */}
        <View style={styles.infoBox}>
          <Text style={styles.infoIcon}>🔒</Text>
          <Text style={styles.infoText}>
            Account registration is managed by your administrator.
          </Text>
        </View>
      </ScrollView>

      {/* ── Forgot Password Modal ── */}
      <Modal
        visible={fpVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setFpVisible(false)}
      >
        <View style={styles.overlay}>
          <View style={styles.fpCard}>
            {/* Icon */}
            <View style={styles.fpIconWrap}>
              <Text style={styles.fpIconText}>🔑</Text>
            </View>

            {!fpSent ? (
              <>
                <Text style={styles.fpTitle}>Reset Password</Text>
                <Text style={styles.fpSubtitle}>
                  Enter the email address linked to your account and we'll send you a password reset link.
                </Text>

                <Text style={styles.fpLabel}>Email Address</Text>
                <TextInput
                  style={styles.fpInput}
                  placeholder="you@example.com"
                  placeholderTextColor={COLORS.textSecondary}
                  value={fpEmail}
                  onChangeText={setFpEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                />

                <TouchableOpacity
                  style={[styles.fpBtn, fpLoading && styles.btnDisabled]}
                  onPress={handleResetPassword}
                  disabled={fpLoading}
                  activeOpacity={0.85}
                >
                  {fpLoading
                    ? <ActivityIndicator color={COLORS.white} />
                    : <Text style={styles.fpBtnText}>Send Reset Link</Text>
                  }
                </TouchableOpacity>

                <TouchableOpacity style={styles.fpCancel} onPress={() => setFpVisible(false)} activeOpacity={0.7}>
                  <Text style={styles.fpCancelText}>Cancel</Text>
                </TouchableOpacity>
              </>
            ) : (
              <>
                <View style={styles.successIconWrap}>
                  <Text style={styles.successIcon}>✅</Text>
                </View>
                <Text style={styles.fpTitle}>Email Sent!</Text>
                <Text style={styles.fpSubtitle}>
                  A password reset link has been sent to{'\n'}
                  <Text style={styles.fpEmailBold}>{fpEmail}</Text>
                  {'\n\n'}Check your inbox (and spam folder) and follow the instructions to reset your password.
                </Text>
                <TouchableOpacity
                  style={styles.fpBtn}
                  onPress={() => setFpVisible(false)}
                  activeOpacity={0.85}
                >
                  <Text style={styles.fpBtnText}>Back to Sign In</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: COLORS.background },
  container: { flexGrow: 1, justifyContent: 'center', padding: 24 },
  header: { alignItems: 'center', marginBottom: 32 },
  logoImage: {
    width: 80,
    height: 80,
    resizeMode: 'contain',
    marginBottom: 12,
  },
  appName: { fontSize: 22, fontWeight: '700', color: COLORS.text, marginBottom: 4 },
  tagline: { fontSize: 14, color: COLORS.textSecondary },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 20,
    padding: 24,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  title: { fontSize: 20, fontWeight: '700', color: COLORS.text, marginBottom: 4 },
  subtitle: { fontSize: 14, color: COLORS.textSecondary, marginBottom: 20 },
  label: { fontSize: 13, fontWeight: '600', color: COLORS.text, marginBottom: 6 },
  input: {
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    fontSize: 15,
    color: COLORS.text,
    marginBottom: 16,
    backgroundColor: COLORS.background,
    height: 52,
  },
  passwordContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 12,
    marginBottom: 16,
    backgroundColor: COLORS.background,
    overflow: 'hidden',
    height: 52,
  },
  inputFlex: {
    flex: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: COLORS.text,
  },
  eyeBtn: {
    paddingHorizontal: 16,
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  eyeIcon: {
    fontSize: 18,
  },
  forgotWrap: { alignItems: 'flex-end', marginTop: -8, marginBottom: 20 },
  forgotLink: { fontSize: 13, fontWeight: '600', color: COLORS.primary },
  btn: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 4,
  },
  btnDisabled: { opacity: 0.6 },
  btnText: { color: COLORS.white, fontSize: 16, fontWeight: '700' },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.infoLight,
    borderRadius: 12,
    padding: 14,
    marginTop: 20,
    gap: 10,
  },
  infoIcon: { fontSize: 16 },
  infoText: { flex: 1, fontSize: 13, color: COLORS.info, fontWeight: '500' },

  // ── Forgot Password Modal ──
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  fpCard: {
    backgroundColor: COLORS.card,
    borderRadius: 24,
    padding: 28,
    width: '100%',
    maxWidth: 420,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
    alignItems: 'center',
  },
  fpIconWrap: {
    width: 64, height: 64, borderRadius: 32,
    backgroundColor: COLORS.primaryLight,
    justifyContent: 'center', alignItems: 'center',
    marginBottom: 16,
  },
  fpIconText: { fontSize: 30 },
  fpTitle: { fontSize: 20, fontWeight: '800', color: COLORS.text, marginBottom: 8, textAlign: 'center' },
  fpSubtitle: { fontSize: 14, color: COLORS.textSecondary, textAlign: 'center', lineHeight: 20, marginBottom: 24 },
  fpLabel: { fontSize: 13, fontWeight: '600', color: COLORS.text, marginBottom: 8, alignSelf: 'flex-start' },
  fpInput: {
    width: '100%',
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: COLORS.text,
    marginBottom: 20,
    backgroundColor: COLORS.background,
  },
  fpBtn: {
    width: '100%',
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingVertical: 15,
    alignItems: 'center',
  },
  fpBtnText: { color: COLORS.white, fontSize: 16, fontWeight: '700' },
  fpCancel: { marginTop: 14 },
  fpCancelText: { fontSize: 14, color: COLORS.textSecondary, fontWeight: '600' },
  successIconWrap: { marginBottom: 8 },
  successIcon: { fontSize: 40 },
  fpEmailBold: { fontWeight: '700', color: COLORS.text },
});

export default LoginScreen;
