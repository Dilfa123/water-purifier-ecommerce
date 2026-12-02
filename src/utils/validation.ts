const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_DIGITS_MIN = 10;

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function normalizePhone(phone: string): string {
  return phone.trim();
}

export function validateEmail(email: string): string | null {
  const cleaned = normalizeEmail(email);
  if (!cleaned) {
    return 'Email address is required.';
  }
  if (!EMAIL_REGEX.test(cleaned)) {
    return 'Enter a valid email address.';
  }
  return null;
}

export function validatePassword(password: string, isRegistration = false): string | null {
  if (!password) {
    return 'Password is required.';
  }
  if (isRegistration && password.length < 6) {
    return 'Password must be at least 6 characters.';
  }
  return null;
}

export function validateRequiredText(value: string, label: string): string | null {
  if (!value.trim()) {
    return `${label} is required.`;
  }
  if (value.trim().length < 2) {
    return `${label} must be at least 2 characters.`;
  }
  return null;
}

export function validatePhone(phone: string): string | null {
  const digits = phone.replace(/\D/g, '');
  if (!digits) {
    return 'Phone number is required.';
  }
  if (digits.length < PHONE_DIGITS_MIN) {
    return 'Enter a valid 10-digit phone number.';
  }
  return null;
}

export function extractErrorCode(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    return String((error as { code?: unknown }).code ?? '');
  }
  return '';
}

export function mapFirebaseErrorMessage(error: unknown): string {
  const code = extractErrorCode(error);

  switch (code) {
    case 'auth/email-already-in-use':
      return 'An account with this email already exists.';
    case 'auth/invalid-email':
      return 'The email address format is invalid.';
    case 'auth/weak-password':
      return 'Password is too weak. Use at least 6 characters.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email or password.';
    case 'auth/too-many-requests':
      return 'Too many failed attempts. Please wait and try again.';
    case 'auth/network-request-failed':
      return 'Network error. Check your internet connection.';
    case 'auth/operation-not-allowed':
    case 'auth/configuration-not-found':
      return 'Email/Password sign-in is not enabled in Firebase Console.';
    case 'permission-denied':
      return 'Permission denied by Firestore security rules. Ensure updated firestore.rules are published.';
    case 'unavailable':
      return 'Firestore service is temporarily unavailable.';
    default:
      if (error instanceof Error && error.message) {
        return error.message;
      }
      return 'An unexpected error occurred. Please try again.';
  }
}
