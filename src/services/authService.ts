import {
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { auth, db } from '../config/firebase';
import { FIRESTORE_COLLECTIONS } from '../constants/collections';
import {
  ACCOUNT_STATUSES,
  APPROVAL_STATUSES,
  USER_ROLES,
} from '../constants/roles';
import {
  ApprovalStatus,
  CustomerRegistrationInput,
  DealerApplication,
  DealerRegistrationInput,
  LoginInput,
  ProfileUpdateInput,
  UserProfile,
  UserRole,
} from '../types';
import {
  mapFirebaseErrorMessage,
  normalizeEmail,
  normalizePhone,
} from '../utils/validation';

function requireClients() {
  if (!auth || !db) {
    throw new Error('Firebase is not initialized. Check .env configuration.');
  }
  return { auth, db };
}

export interface UserSessionData {
  profile: UserProfile;
  dealerApplication: DealerApplication | null;
}

async function rollbackCreatedAuthUser(user: User): Promise<void> {
  const { auth: firebaseAuth } = requireClients();
  await user.delete().catch(() => undefined);
  await signOut(firebaseAuth).catch(() => undefined);
}

export async function fetchUserSession(uid: string): Promise<UserSessionData | null> {
  const { db: firestore } = requireClients();
  const userSnap = await getDoc(doc(firestore, FIRESTORE_COLLECTIONS.USERS, uid));
  if (!userSnap.exists()) {
    return null;
  }

  const profile = userSnap.data() as UserProfile;
  let dealerApplication: DealerApplication | null = null;

  if (profile.role === USER_ROLES.DEALER) {
    const appSnap = await getDoc(
      doc(firestore, FIRESTORE_COLLECTIONS.DEALER_APPLICATIONS, uid)
    );
    if (appSnap.exists()) {
      dealerApplication = appSnap.data() as DealerApplication;
    }
  }

  return { profile, dealerApplication };
}

export async function registerCustomerAccount(
  input: CustomerRegistrationInput
): Promise<UserSessionData> {
  const { auth: firebaseAuth, db: firestore } = requireClients();
  const email = normalizeEmail(input.email);
  const name = input.name.trim();
  const phone = normalizePhone(input.phone);

  let createdUser: User | null = null;

  try {
    const credential = await createUserWithEmailAndPassword(
      firebaseAuth,
      email,
      input.password
    );
    createdUser = credential.user;

    await updateProfile(createdUser, { displayName: name });

    const batch = writeBatch(firestore);
    const userRef = doc(firestore, FIRESTORE_COLLECTIONS.USERS, createdUser.uid);
    batch.set(userRef, {
      uid: createdUser.uid,
      name,
      email,
      phone,
      role: USER_ROLES.CUSTOMER,
      accountStatus: ACCOUNT_STATUSES.ACTIVE,
      createdAt: serverTimestamp(),
    });
    await batch.commit();

    const session = await fetchUserSession(createdUser.uid);
    if (!session) {
      throw new Error('Customer profile was not found after registration.');
    }
    return session;
  } catch (error) {
    if (createdUser) {
      await rollbackCreatedAuthUser(createdUser);
    }
    throw new Error(mapFirebaseErrorMessage(error));
  }
}

export async function registerDealerAccount(
  input: DealerRegistrationInput
): Promise<UserSessionData> {
  const { auth: firebaseAuth, db: firestore } = requireClients();
  const email = normalizeEmail(input.email);
  const businessName = input.businessName.trim();
  const phone = normalizePhone(input.phone);

  let createdUser: User | null = null;

  try {
    const credential = await createUserWithEmailAndPassword(
      firebaseAuth,
      email,
      input.password
    );
    createdUser = credential.user;

    await updateProfile(createdUser, { displayName: businessName });

    const batch = writeBatch(firestore);
    const userRef = doc(firestore, FIRESTORE_COLLECTIONS.USERS, createdUser.uid);
    const appRef = doc(
      firestore,
      FIRESTORE_COLLECTIONS.DEALER_APPLICATIONS,
      createdUser.uid
    );

    batch.set(userRef, {
      uid: createdUser.uid,
      name: businessName,
      email,
      phone,
      role: USER_ROLES.DEALER,
      accountStatus: ACCOUNT_STATUSES.PENDING,
      createdAt: serverTimestamp(),
    });

    batch.set(appRef, {
      userId: createdUser.uid,
      businessName,
      phone,
      email,
      approvalStatus: APPROVAL_STATUSES.PENDING,
      createdAt: serverTimestamp(),
    });

    await batch.commit();

    const session = await fetchUserSession(createdUser.uid);
    if (!session) {
      throw new Error('Dealer profile was not found after registration.');
    }
    return session;
  } catch (error) {
    if (createdUser) {
      await rollbackCreatedAuthUser(createdUser);
    }
    throw new Error(mapFirebaseErrorMessage(error));
  }
}

export async function loginWithRole(
  input: LoginInput,
  expectedRole: UserRole
): Promise<UserSessionData> {
  const { auth: firebaseAuth } = requireClients();
  const email = normalizeEmail(input.email);

  try {
    const credential = await signInWithEmailAndPassword(
      firebaseAuth,
      email,
      input.password
    );
    const session = await fetchUserSession(credential.user.uid);

    if (!session) {
      await signOut(firebaseAuth);
      throw new Error(
        'Account profile not found in Firestore. Contact administrator.'
      );
    }

    if (session.profile.role !== expectedRole) {
      await signOut(firebaseAuth);
      throw new Error(
        `Access denied: this account is registered as ${session.profile.role}, not ${expectedRole}.`
      );
    }

    if (session.profile.accountStatus === ACCOUNT_STATUSES.SUSPENDED) {
      await signOut(firebaseAuth);
      throw new Error('This account has been suspended. Please contact support.');
    }

    if (
      expectedRole === USER_ROLES.ADMIN &&
      session.profile.accountStatus !== ACCOUNT_STATUSES.ACTIVE
    ) {
      await signOut(firebaseAuth);
      throw new Error('Administrator account is not active.');
    }

    return session;
  } catch (error) {
    throw new Error(mapFirebaseErrorMessage(error));
  }
}

export async function sendPasswordReset(email: string): Promise<void> {
  const { auth: firebaseAuth } = requireClients();
  try {
    await sendPasswordResetEmail(firebaseAuth, normalizeEmail(email));
  } catch (error) {
    throw new Error(mapFirebaseErrorMessage(error));
  }
}

export async function logoutAccount(): Promise<void> {
  const { auth: firebaseAuth } = requireClients();
  await signOut(firebaseAuth);
}

export async function updateOwnUserProfile(
  uid: string,
  input: ProfileUpdateInput
): Promise<UserSessionData> {
  const { auth: firebaseAuth, db: firestore } = requireClients();
  const name = input.name.trim();
  const phone = normalizePhone(input.phone);

  try {
    await updateDoc(doc(firestore, FIRESTORE_COLLECTIONS.USERS, uid), {
      name,
      phone,
    });

    if (firebaseAuth.currentUser && firebaseAuth.currentUser.uid === uid) {
      await updateProfile(firebaseAuth.currentUser, { displayName: name });
    }

    const updated = await fetchUserSession(uid);
    if (!updated) {
      throw new Error('Unable to reload updated profile.');
    }
    return updated;
  } catch (error) {
    throw new Error(mapFirebaseErrorMessage(error));
  }
}

export async function fetchAllDealerApplications(): Promise<DealerApplication[]> {
  const { db: firestore } = requireClients();
  try {
    const snapshot = await getDocs(
      collection(firestore, FIRESTORE_COLLECTIONS.DEALER_APPLICATIONS)
    );
    const list = snapshot.docs.map((docSnap) => docSnap.data() as DealerApplication);
    return list.sort((a, b) => {
      const aSec = a.createdAt?.seconds ?? 0;
      const bSec = b.createdAt?.seconds ?? 0;
      return bSec - aSec;
    });
  } catch (error) {
    throw new Error(mapFirebaseErrorMessage(error));
  }
}

export async function reviewDealerApplicationDecision(
  userId: string,
  decision: Extract<ApprovalStatus, 'APPROVED' | 'REJECTED'>
): Promise<void> {
  const { db: firestore } = requireClients();
  try {
    const batch = writeBatch(firestore);
    const appRef = doc(firestore, FIRESTORE_COLLECTIONS.DEALER_APPLICATIONS, userId);
    const userRef = doc(firestore, FIRESTORE_COLLECTIONS.USERS, userId);

    batch.update(appRef, { approvalStatus: decision });
    batch.update(userRef, {
      accountStatus:
        decision === APPROVAL_STATUSES.APPROVED
          ? ACCOUNT_STATUSES.ACTIVE
          : ACCOUNT_STATUSES.REJECTED,
    });

    await batch.commit();
  } catch (error) {
    throw new Error(mapFirebaseErrorMessage(error));
  }
}
