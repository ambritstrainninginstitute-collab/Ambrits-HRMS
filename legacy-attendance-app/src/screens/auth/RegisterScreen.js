import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, Switch,
  StyleSheet, ScrollView, KeyboardAvoidingView,
  Platform, Alert, ActivityIndicator,
} from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { COLORS } from '../../utils/constants';
import { validatePassword } from '../../utils/helpers';
import { getSafeErrorMessage } from '../../utils/errorHelpers';

const RegisterScreen = ({ navigation }) => {
  const { register } = useAuth();
  const [name, setName]           = useState('');
  const [email, setEmail]         = useState('');
  const [password, setPassword]   = useState('');
  const [phone, setPhone]         = useState('');
  const [jobTitle, setJobTitle]   = useState('');
  const [department, setDepartment] = useState('');
  const [isAdmin, setIsAdmin]     = useState(false);
  const [adminCode, setAdminCode] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showAdminCode, setShowAdminCode] = useState(false);
  const [loading, setLoading]     = useState(false);

  const handleRegister = async () => {
    if (!name.trim() || !email.trim() || !password) {
      Alert.alert('Missing fields', 'Please fill in your name, email and password.');
      return;
    }
    
    // Validate password strength
    const pwValidation = validatePassword(password);
    if (!pwValidation.valid) {
      Alert.alert('Weak password', pwValidation.message);
      return;
    }
    
    setLoading(true);
    try {
      await register({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
        phone: phone.trim(),
        jobTitle: jobTitle.trim(),
        department: department.trim(),
        isAdmin,
        adminCode,
      });
    } catch (err) {
      console.error(err);
      Alert.alert('Registration failed', getSafeErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        {/* Back */}
        <TouchableOpacity style={styles.back} onPress={() => navigation.goBack()}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>

        <View style={styles.card}>
          <Text style={styles.title}>Create Account</Text>
          <Text style={styles.subtitle}>Fill in your details below</Text>

          <Text style={styles.label}>Full Name *</Text>
          <TextInput style={styles.input} placeholder="John Doe"
            placeholderTextColor={COLORS.textSecondary}
            value={name} onChangeText={setName} />

          <Text style={styles.label}>Email *</Text>
          <TextInput style={styles.input} placeholder="you@company.com"
            placeholderTextColor={COLORS.textSecondary}
            value={email} onChangeText={setEmail}
            keyboardType="email-address" autoCapitalize="none" autoCorrect={false} />

          <Text style={styles.label}>Password *</Text>
          <View style={styles.passwordContainer}>
            <TextInput
              style={styles.inputFlex}
              placeholder="Min. 8 chars, 1 uppercase, 1 number, 1 symbol"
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


          <Text style={styles.label}>Phone Number</Text>
          <TextInput style={styles.input} placeholder="+1 234 567 8900"
            placeholderTextColor={COLORS.textSecondary}
            value={phone} onChangeText={setPhone}
            keyboardType="phone-pad" />

          <Text style={styles.label}>Job Title / Role</Text>
          <TextInput style={styles.input} placeholder="e.g. Software Engineer"
            placeholderTextColor={COLORS.textSecondary}
            value={jobTitle} onChangeText={setJobTitle} />

          <Text style={styles.label}>Department</Text>
          <TextInput style={styles.input} placeholder="e.g. Engineering"
            placeholderTextColor={COLORS.textSecondary}
            value={department} onChangeText={setDept} />

          {/* Admin toggle */}
          <View style={styles.row}>
            <Text style={styles.label}>Register as Admin</Text>
            <Switch
              value={isAdmin}
              onValueChange={setIsAdmin}
              trackColor={{ false: COLORS.border, true: COLORS.primary }}
              thumbColor={COLORS.white}
            />
          </View>

          {isAdmin && (
            <>
              <Text style={styles.label}>Admin Registration Code</Text>
              <View style={styles.passwordContainer}>
                <TextInput
                  style={styles.inputFlex}
                  placeholder="Enter admin code"
                  placeholderTextColor={COLORS.textSecondary}
                  value={adminCode}
                  onChangeText={setAdminCode}
                  secureTextEntry={!showAdminCode}
                />
                <TouchableOpacity
                  style={styles.eyeBtn}
                  onPress={() => setShowAdminCode(!showAdminCode)}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                  <Text style={styles.eyeIcon}>{showAdminCode ? '👁️' : '🔒'}</Text>
                </TouchableOpacity>
              </View>
              <Text style={styles.hint}>
                Contact your IT department for the admin registration code.
              </Text>
            </>
          )}

          <TouchableOpacity
            style={[styles.btn, loading && styles.btnDisabled]}
            onPress={handleRegister}
            disabled={loading}
            activeOpacity={0.85}
          >
            {loading
              ? <ActivityIndicator color={COLORS.white} />
              : <Text style={styles.btnText}>Create Account</Text>
            }
          </TouchableOpacity>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>Already have an account? </Text>
          <TouchableOpacity onPress={() => navigation.navigate('Login')}>
            <Text style={styles.link}>Sign In</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: COLORS.background },
  container: { flexGrow: 1, padding: 24, paddingTop: 60 },
  back: { marginBottom: 20 },
  backText: { fontSize: 15, color: COLORS.primary, fontWeight: '600' },
  card: {
    backgroundColor: COLORS.card, borderRadius: 20, padding: 24,
    shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 }, elevation: 3,
  },
  title: { fontSize: 22, fontWeight: '700', color: COLORS.text, marginBottom: 4 },
  subtitle: { fontSize: 14, color: COLORS.textSecondary, marginBottom: 20 },
  label: { fontSize: 13, fontWeight: '600', color: COLORS.text, marginBottom: 6 },
  input: {
    borderWidth: 1.5, borderColor: COLORS.border, borderRadius: 12,
    paddingHorizontal: 14, fontSize: 15,
    color: COLORS.text, marginBottom: 16, backgroundColor: COLORS.background,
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
  row: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: 16,
  },
  hint: { fontSize: 12, color: COLORS.textSecondary, marginTop: -10, marginBottom: 16 },
  btn: {
    backgroundColor: COLORS.primary, borderRadius: 12,
    paddingVertical: 15, alignItems: 'center', marginTop: 4,
  },
  btnDisabled: { opacity: 0.6 },
  btnText: { color: COLORS.white, fontSize: 16, fontWeight: '700' },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: 24 },
  footerText: { fontSize: 14, color: COLORS.textSecondary },
  link: { fontSize: 14, fontWeight: '700', color: COLORS.primary },
});

export default RegisterScreen;
