export function getSafeErrorMessage(err) {
  if (!err) {
    return 'Something went wrong, please try again.';
  }

  const code = err.code || '';
  if (code.startsWith('auth/')) {
    switch (code) {
      case 'auth/user-not-found':
      case 'auth/wrong-password':
      case 'auth/invalid-credential':
        return 'Invalid email or password.';
      case 'auth/email-already-in-use':
        return 'This email is already registered.';
      case 'auth/weak-password':
        return 'Password is too weak. Must be at least 6 characters.';
      case 'auth/invalid-email':
        return 'Please enter a valid email address.';
      case 'auth/too-many-requests':
        return 'Too many login attempts. Please try again later.';
      default:
        return 'Authentication failed. Please check your credentials.';
    }
  }

  switch (code) {
    case 'permission-denied':
      return 'You do not have permission to perform this action.';
    case 'unavailable':
      return 'Service is temporarily unavailable. Check your network connection.';
    case 'not-found':
      return 'Requested resource could not be found.';
    case 'already-exists':
      return 'The resource already exists.';
    case 'resource-exhausted':
      return 'Rate limit or quota exceeded. Please try again later.';
    default:
      break;
  }

  const msg = err.message || '';
  const lower = msg.toLowerCase();
  if (lower.includes('invalid credentials') || lower.includes('wrong-password') || lower.includes('user-not-found')) {
    return 'Invalid credentials';
  }
  if (lower.includes('weak password')) {
    return 'Password is too weak. Must be at least 6 characters.';
  }
  if (lower.includes('email already in use') || lower.includes('email-already-in-use')) {
    return 'This email is already registered.';
  }
  if (lower.includes('registration failed')) {
    return 'Registration failed. Please check your inputs and try again.';
  }

  return 'Something went wrong, please try again.';
}

export function sanitizeInput(str) {
  if (typeof str !== 'string') return str;
  return str.replace(/<[^>]*>/g, '').trim();
}

