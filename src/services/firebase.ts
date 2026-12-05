import AsyncStorage from "@react-native-async-storage/async-storage"
import { getApp, getApps, initializeApp } from "firebase/app"
import * as firebaseAuth from "firebase/auth"
import { Firestore, getFirestore, initializeFirestore } from "firebase/firestore"

const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID
}

// Reuse the app on fast refresh instead of initializing twice
const app = getApps().length ? getApp() : initializeApp(firebaseConfig)

// The React Native build of firebase/auth exports getReactNativePersistence,
// but its TypeScript types don't declare it, so we read it through a cast.
const getReactNativePersistence = (firebaseAuth as any)
  .getReactNativePersistence as (storage: typeof AsyncStorage) => any

let auth: firebaseAuth.Auth
try {
  // Keeps the user logged in after the app is closed
  auth = firebaseAuth.initializeAuth(app, {
    persistence: getReactNativePersistence(AsyncStorage)
  })
} catch {
  // initializeAuth throws if it already ran (fast refresh)
  auth = firebaseAuth.getAuth(app)
}

let db: Firestore
try {
  db = initializeFirestore(app, {
    // Helps on networks where the default Firestore connection is blocked
    experimentalAutoDetectLongPolling: true,
    ignoreUndefinedProperties: true
  })
} catch {
  // initializeFirestore throws if it already ran (fast refresh)
  db = getFirestore(app)
}

export { auth, db }