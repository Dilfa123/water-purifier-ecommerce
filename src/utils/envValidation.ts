import { FirebaseEnvConfig } from '../config/env';

const REQUIRED_ENV_ENTRIES: ReadonlyArray<{
  field: keyof FirebaseEnvConfig;
  envName: string;
}> = [
  { field: 'apiKey', envName: 'EXPO_PUBLIC_FIREBASE_API_KEY' },
  { field: 'authDomain', envName: 'EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN' },
  { field: 'projectId', envName: 'EXPO_PUBLIC_FIREBASE_PROJECT_ID' },
  { field: 'storageBucket', envName: 'EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET' },
  { field: 'messagingSenderId', envName: 'EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID' },
  { field: 'appId', envName: 'EXPO_PUBLIC_FIREBASE_APP_ID' },
];

export function isPlaceholderOrEmpty(value: string): boolean {
  const trimmed = value.trim();
  return trimmed.length === 0 || trimmed.startsWith('your_');
}

export function getMissingFirebaseEnvKeys(config: FirebaseEnvConfig): string[] {
  return REQUIRED_ENV_ENTRIES
    .filter(({ field }) => isPlaceholderOrEmpty(config[field]))
    .map(({ envName }) => envName);
}

