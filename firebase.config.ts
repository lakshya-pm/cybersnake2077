import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { getDatabase, ref, set, get, query, orderByChild, limitToLast, push, Database } from 'firebase/database';
import { getAnalytics, logEvent as firebaseLogEvent, isSupported, Analytics } from 'firebase/analytics';
import { 
  getAuth, 
  signInAnonymously, 
  onAuthStateChanged,
  User,
  Auth
} from 'firebase/auth';
import { 
  getFirestore, 
  collection, 
  addDoc, 
  getDocs, 
  query as firestoreQuery,
  orderBy,
  limit,
  Timestamp,
  Firestore
} from 'firebase/firestore';
import { getStorage, ref as storageRef, uploadString, FirebaseStorage } from 'firebase/storage';
import { getPerformance, trace, FirebasePerformance } from 'firebase/performance';
import { validateScore, sanitizeUsername } from './utils/security';

const firebaseConfig = {
  apiKey: (import.meta as any).env?.VITE_FIREBASE_API_KEY || "AIzaSyDEMO_KEY",
  authDomain: (import.meta as any).env?.VITE_FIREBASE_AUTH_DOMAIN || "cybersnake-2077.firebaseapp.com",
  projectId: (import.meta as any).env?.VITE_FIREBASE_PROJECT_ID || "cybersnake-2077",
  storageBucket: (import.meta as any).env?.VITE_FIREBASE_STORAGE_BUCKET || "cybersnake-2077.firebasestorage.app",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:abc123def456",
  measurementId: "G-DEMO123",
  databaseURL: (import.meta as any).env?.VITE_FIREBASE_DATABASE_URL || "https://cybersnake-2077-default-rtdb.firebaseio.com"
};

// --- ROBUST INITIALIZATION ---
let app: FirebaseApp | undefined;
let database: Database | undefined;
let auth: Auth | undefined;
let firestore: Firestore | undefined;
let storage: FirebaseStorage | undefined;
let analytics: Analytics | null = null;
let performance: FirebasePerformance | null = null;
let currentUser: User | null = null;

try {
  // Prevent duplicate initialization
  app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
  
  // Initialize services safely
  database = getDatabase(app);
  auth = getAuth(app);
  firestore = getFirestore(app);
  storage = getStorage(app);

  // Initialize Analytics & Performance (Async)
  isSupported().then(yes => {
    if (yes && app) {
      analytics = getAnalytics(app);
      performance = getPerformance(app);
      console.log('[Firebase] Analytics and Performance initialized');
    }
  }).catch(e => console.warn('[Firebase] Analytics not supported:', e));

  // Initialize Auth
  signInAnonymously(auth)
    .then(() => console.log('[Firebase Auth] Anonymous sign-in successful'))
    .catch(err => console.error('[Firebase Auth] Anonymous sign-in failed:', err));

  onAuthStateChanged(auth, (user) => {
    currentUser = user;
    console.log('[Firebase Auth] User state changed:', user?.uid || 'No user');
  });

} catch (error) {
  console.error('[Firebase] Initialization failed (running in OFFLINE mode):', error);
  // App continues running; GoogleServicesAPI handles missing services gracefully.
}

// ===== GOOGLE CLOUD SERVICES API =====

export class GoogleServicesAPI {
  /**
   * Save score to Firebase Realtime Database with security validation
   */
  static async saveScore(username: string, score: number): Promise<{ success: boolean; message: string }> {
    // Check if services are available
    if (!database || !auth || !firestore) {
      console.warn('[GoogleServicesAPI] Offline mode: Cannot save score to cloud.');
      return { success: false, message: 'Offline mode: Score saved locally only.' };
    }

    const t = performance ? trace(performance, 'save_score') : null;
    t?.start();

    try {
      // Security validation
      const sanitizedUsername = sanitizeUsername(username);
      if (!sanitizedUsername) {
        throw new Error('Invalid username');
      }

      if (!validateScore(score)) {
        throw new Error('Invalid score detected - possible tampering');
      }

      if (!currentUser) {
        // Retry auth or fail
        throw new Error('Authentication required');
      }

      const timestamp = Date.now();
      const scoreData = {
        username: sanitizedUsername,
        score,
        timestamp,
        date: new Date().toISOString(),
        userId: currentUser.uid,
        verified: true
      };

      // Save to Realtime Database
      const scoreRef = push(ref(database, 'leaderboard'));
      await set(scoreRef, scoreData);

      // Also save to Firestore for redundancy and advanced querying
      await addDoc(collection(firestore, 'scores'), {
        ...scoreData,
        createdAt: Timestamp.now()
      });

      console.log('[Firebase] Score saved successfully to both RTDB and Firestore');
      t?.stop();
      
      return { success: true, message: `Score ${score} saved to Google Cloud!` };
    } catch (error) {
      console.error('[Firebase] Error saving score:', error);
      t?.stop();
      return { success: false, message: error instanceof Error ? error.message : 'Failed to save score' };
    }
  }

  /**
   * Get leaderboard from Firebase Realtime Database
   */
  static async getLeaderboard(limitCount: number = 10): Promise<Array<{ username: string; score: number; date: string }>> {
    if (!database) return [];

    const t = performance ? trace(performance, 'get_leaderboard') : null;
    t?.start();

    try {
      const leaderboardRef = ref(database, 'leaderboard');
      const topScoresQuery = query(leaderboardRef, orderByChild('score'), limitToLast(limitCount));
      const snapshot = await get(topScoresQuery);
      
      if (!snapshot.exists()) {
        t?.stop();
        return [];
      }
      
      const scores: Array<{ username: string; score: number; date: string }> = [];
      snapshot.forEach(child => {
        const data = child.val();
        if (data && validateScore(data.score)) {
          scores.push({ 
            username: sanitizeUsername(data.username), 
            score: data.score, 
            date: data.date 
          });
        }
      });
      
      t?.stop();
      return scores.sort((a, b) => b.score - a.score);
    } catch (error) {
      console.error('[Firebase] Leaderboard fetch error:', error);
      t?.stop();
      return [];
    }
  }

  /**
   * Get leaderboard from Firestore (alternative with better querying)
   */
  static async getLeaderboardFromFirestore(limitCount: number = 10): Promise<Array<{ username: string; score: number; date: string }>> {
    if (!firestore) return [];

    try {
      const scoresRef = collection(firestore, 'scores');
      const q = firestoreQuery(scoresRef, orderBy('score', 'desc'), limit(limitCount));
      const querySnapshot = await getDocs(q);
      
      const scores: Array<{ username: string; score: number; date: string }> = [];
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        if (data && validateScore(data.score)) {
          scores.push({
            username: sanitizeUsername(data.username),
            score: data.score,
            date: data.date
          });
        }
      });
      
      return scores;
    } catch (error) {
      console.error('[Firestore] Leaderboard fetch error:', error);
      return [];
    }
  }

  /**
   * Save game state snapshot to Cloud Storage
   */
  static async saveGameSnapshot(gameState: object): Promise<boolean> {
    if (!storage || !currentUser) return false;

    try {
      const snapshotRef = storageRef(storage, `snapshots/${currentUser.uid}/${Date.now()}.json`);
      const jsonData = JSON.stringify(gameState);
      
      await uploadString(snapshotRef, jsonData, 'raw', {
        contentType: 'application/json'
      });

      console.log('[Cloud Storage] Game snapshot saved');
      return true;
    } catch (error) {
      console.error('[Cloud Storage] Error saving snapshot:', error);
      return false;
    }
  }

  /**
   * Log analytics event with enhanced tracking
   */
  static logAnalyticsEvent(eventName: string, params: Record<string, unknown>) {
    if (analytics) {
      // Add user context
      const enhancedParams = {
        ...params,
        userId: currentUser?.uid || 'anonymous',
        timestamp: Date.now(),
        platform: 'web'
      };
      
      firebaseLogEvent(analytics, eventName, enhancedParams);
      console.log(`[Firebase Analytics] Event: ${eventName}`, enhancedParams);
    } else {
      // Quietly fail or log to console in dev
      // console.warn('[Firebase Analytics] Not initialized, event not logged:', eventName);
    }
  }

  /**
   * Get current authenticated user
   */
  static getCurrentUser(): User | null {
    return currentUser;
  }

  /**
   * Check if services are initialized
   */
  static isInitialized(): boolean {
    return currentUser !== null && analytics !== null;
  }
}

// Export for testing
export { app, auth, database, firestore, storage, analytics, performance };