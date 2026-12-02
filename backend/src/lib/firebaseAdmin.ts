import admin from 'firebase-admin';
import fs from 'node:fs';

let initialized = false;

export function getFirebaseAdmin() {
  if (!initialized && admin.apps.length === 0) {
    const rawJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
    const credPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;

    if (rawJson && rawJson.trim().startsWith('{')) {
      const parsed = JSON.parse(rawJson) as admin.ServiceAccount;
      admin.initializeApp({
        credential: admin.credential.cert(parsed),
        projectId: process.env.FIREBASE_PROJECT_ID,
      });
    } else if (credPath && fs.existsSync(credPath)) {
      const parsed = JSON.parse(
        fs.readFileSync(credPath, 'utf8')
      ) as admin.ServiceAccount;
      admin.initializeApp({
        credential: admin.credential.cert(parsed),
        projectId: process.env.FIREBASE_PROJECT_ID,
      });
    } else {
      throw new Error(
        'Missing Firebase Admin credentials. Set FIREBASE_SERVICE_ACCOUNT_JSON or GOOGLE_APPLICATION_CREDENTIALS.'
      );
    }
    initialized = true;
  }

  return {
    auth: admin.auth(),
    db: admin.firestore(),
    FieldValue: admin.firestore.FieldValue,
  };
}
