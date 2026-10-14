import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, Image,
  StyleSheet, ScrollView, KeyboardAvoidingView,
  Platform, Alert, ActivityIndicator, Modal,
} from 'react-native';
import Svg, { Path, Rect, Circle } from 'react-native-svg';
import { useAuth } from '../../context/AuthContext';
import { COLORS } from '../../utils/constants';
import { getSafeErrorMessage } from '../../utils/errorHelpers';

/* ── Clean SVG Icons (no emojis) ─────────────────────────── */
const IconMail = ({ color = "#64748B" }) => (
  <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Rect x="2" y="4" width="20" height="16" rx="2" />
    <Path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
  </Svg>
);

const IconLock = ({ color = "#64748B" }) => (
  <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
    <Path d="M7 11V7a5 5 0 0 1 10 0v4" />
  </Svg>
);

const IconEye = ({ color = "#64748B" }) => (
  <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" />
    <Circle cx="12" cy="12" r="3" />
  </Svg>
);

const IconEyeOff = ({ color = "#64748B" }) => (
  <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49" />
    <Path d="M14.084 14.158a3 3 0 0 1-4.242-4.242" />
    <Path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143" />
    <Path d="m2 2 20 20" />
  </Svg>
);

const IconShieldCheck = ({ color = "#004AAD" }) => (
  <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
    <Path d="m9 12 2 2 4-4" />
  </Svg>
);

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
    setFpEmail(email.trim());
    setFpSent(false);
    setFpVisible(true);
  };

  const handleResetPassword = async () => {
    if (!fpEmail.trim()) {
      Alert.alert('Required', 'Please enter your email address or Employee ID.');
      return;
    }
    setFpLoading(true);
    try {
      const resolvedEmail = await resetPassword(fpEmail.trim());
      if (resolvedEmail) setFpEmail(resolvedEmail);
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
        
        {/* Brand Showcase Card (Web Parity) */}
        <View style={styles.brandCard}>
          <Image
            source={require('../../assets/ambrits_attendance_logo_1779281498186.png')}
            style={styles.brandLogo}
          />
          <View style={styles.appTagBadge}>
            <Text style={styles.appTagText}>AMBRITS ATTENDANCE HUB</Text>
          </View>
          <View style={styles.securityBadge}>
            <IconShieldCheck color="#004AAD" />
            <Text style={styles.securityText}>SECURE ENTERPRISE PORTAL</Text>
          </View>
        </View>

        {/* Clean Login Form Card */}
        <View style={styles.formCard}>
          <Text style={styles.formTitle}>Welcome Back</Text>
          <Text style={styles.formSubtitle}>Sign in to access your attendance account</Text>

          {/* Email Field */}
          <Text style={styles.fieldLabel}>EMAIL OR EMPLOYEE ID / NAME</Text>
          <View style={styles.inputWrap}>
            <IconMail color="#64748B" />
            <TextInput
              style={styles.input}
              placeholder="you@example.com or AMB-001 / Name"
              placeholderTextColor="#94A3B8"
              value={email}
              onChangeText={setEmail}
              keyboardType="default"
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>

          {/* Password Field */}
          <Text style={styles.fieldLabel}>PASSWORD</Text>
          <View style={styles.inputWrap}>
            <IconLock color="#64748B" />
            <TextInput
              style={styles.input}
              placeholder="••••••••"
              placeholderTextColor="#94A3B8"
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
            />
            <TouchableOpacity
              style={styles.eyeBtn}
              onPress={() => setShowPassword(!showPassword)}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              {showPassword ? <IconEyeOff color="#004AAD" /> : <IconEye color="#64748B" />}
            </TouchableOpacity>
          </View>

          {/* Forgot Password link */}
          <TouchableOpacity style={styles.forgotWrap} onPress={openForgotPassword} activeOpacity={0.7}>
            <Text style={styles.forgotLink}>Forgot password?</Text>
          </TouchableOpacity>

          {/* Submit Button */}
          <TouchableOpacity
            style={[styles.submitBtn, loading && styles.btnDisabled]}
            onPress={handleLogin}
            disabled={loading}
            activeOpacity={0.85}
          >
            {loading
              ? <ActivityIndicator color="#FFFFFF" />
              : <Text style={styles.submitBtnText}>Sign In</Text>
            }
          </TouchableOpacity>

          <View style={styles.infoNote}>
            <Text style={styles.infoNoteText}>
              Account registration is managed by your organization's administrator.
            </Text>
          </View>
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
            {!fpSent ? (
              <>
                <View style={styles.fpIconWrap}>
                  <IconMail color="#004AAD" />
                </View>
                <Text style={styles.fpTitle}>Reset Password</Text>
                <Text style={styles.fpSubtitle}>
                  Enter your email address and we'll send you a link to reset your account password.
                </Text>

                <Text style={styles.fpLabel}>EMAIL ADDRESS</Text>
                <View style={[styles.inputWrap, { marginBottom: 20 }]}>
                  <IconMail color="#64748B" />
                  <TextInput
                    style={styles.input}
                    placeholder="you@example.com"
                    placeholderTextColor="#94A3B8"
                    value={fpEmail}
                    onChangeText={setFpEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                  />
                </View>

                <TouchableOpacity
                  style={[styles.submitBtn, fpLoading && styles.btnDisabled]}
                  onPress={handleResetPassword}
                  disabled={fpLoading}
                  activeOpacity={0.85}
                >
                  {fpLoading
                    ? <ActivityIndicator color="#FFFFFF" />
                    : <Text style={styles.submitBtnText}>Send Reset Link</Text>
                  }
                </TouchableOpacity>

                <TouchableOpacity style={styles.fpCancel} onPress={() => setFpVisible(false)} activeOpacity={0.7}>
                  <Text style={styles.fpCancelText}>Cancel</Text>
                </TouchableOpacity>
              </>
            ) : (
              <>
                <View style={[styles.fpIconWrap, { backgroundColor: '#DCFCE7' }]}>
                  <IconShieldCheck color="#15803D" />
                </View>
                <Text style={styles.fpTitle}>Reset Link Sent</Text>
                <Text style={styles.fpSubtitle}>
                  A password reset link has been dispatched to{'\n'}
                  <Text style={styles.fpEmailBold}>{fpEmail}</Text>
                  {'\n\n'}Please check your inbox (including your Spam, Junk, or Updates folder) and follow the link to create a new password.
                </Text>
                <TouchableOpacity
                  style={styles.submitBtn}
                  onPress={() => setFpVisible(false)}
                  activeOpacity={0.85}
                >
                  <Text style={styles.submitBtnText}>Back to Sign In</Text>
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
  flex: { flex: 1, backgroundColor: '#0F172A' },
  container: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 20, paddingVertical: 40 },
  
  // Brand Card (Matching Web left showcase panel)
  brandCard: {
    backgroundColor: '#EBF3FC',
    borderColor: '#BFDBFE',
    borderWidth: 1,
    borderRadius: 24,
    paddingVertical: 28,
    paddingHorizontal: 20,
    alignItems: 'center',
    marginBottom: 20,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  brandLogo: {
    width: '100%',
    maxWidth: 240,
    height: 60,
    resizeMode: 'contain',
  },
  appTagBadge: {
    marginTop: 14,
    paddingHorizontal: 16,
    paddingVertical: 5,
    backgroundColor: 'rgba(0, 74, 173, 0.08)',
    borderColor: 'rgba(0, 74, 173, 0.2)',
    borderWidth: 1,
    borderRadius: 99,
  },
  appTagText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#004AAD',
    letterSpacing: 1.2,
  },
  securityBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 12,
    paddingHorizontal: 12,
    paddingVertical: 4,
    backgroundColor: '#EFF6FF',
    borderColor: '#DBEAFE',
    borderWidth: 1,
    borderRadius: 99,
  },
  securityText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#004AAD',
    letterSpacing: 0.5,
  },

  // Form Card (Matching Web right panel container)
  formCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 24,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
    elevation: 8,
  },
  formTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 4,
  },
  formSubtitle: {
    fontSize: 13,
    fontWeight: '500',
    color: '#64748B',
    marginBottom: 22,
  },
  fieldLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#475569',
    letterSpacing: 0.6,
    marginBottom: 6,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderColor: '#E2E8F0',
    borderWidth: 1.5,
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 48,
    marginBottom: 16,
  },
  input: {
    flex: 1,
    height: '100%',
    paddingLeft: 10,
    fontSize: 14,
    fontWeight: '600',
    color: '#0F172A',
  },
  eyeBtn: {
    paddingLeft: 10,
    height: '100%',
    justifyContent: 'center',
  },
  forgotWrap: {
    alignSelf: 'flex-end',
    marginTop: -4,
    marginBottom: 20,
  },
  forgotLink: {
    fontSize: 12,
    fontWeight: '700',
    color: '#004AAD',
  },
  submitBtn: {
    backgroundColor: '#004AAD',
    borderRadius: 12,
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 2,
  },
  btnDisabled: {
    opacity: 0.6,
  },
  submitBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  infoNote: {
    marginTop: 18,
    padding: 12,
    backgroundColor: '#F1F5F9',
    borderRadius: 10,
  },
  infoNoteText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 16,
  },

  // Modal
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  fpCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 24,
    width: '100%',
    maxWidth: 400,
    alignItems: 'center',
  },
  fpIconWrap: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#EFF6FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
  },
  fpTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 6,
    textAlign: 'center',
  },
  fpSubtitle: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 20,
  },
  fpLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#475569',
    letterSpacing: 0.6,
    marginBottom: 6,
    alignSelf: 'flex-start',
  },
  fpCancel: {
    marginTop: 14,
  },
  fpCancelText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#64748B',
  },
  fpEmailBold: {
    fontWeight: '800',
    color: '#0F172A',
  },
});

export default LoginScreen;
