import { initializeApp } from 'firebase/app'
import { getAuth, connectAuthEmulator } from 'firebase/auth'
import { getFirestore, connectFirestoreEmulator } from 'firebase/firestore'

const env = import.meta.env

const config = {
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  appId: env.VITE_FIREBASE_APP_ID,
}

// Sem o .env preenchido o site continua abrindo, com os produtos de exemplo e sem login.
export const firebaseConfigurado = Boolean(config.apiKey && config.projectId)

const app = firebaseConfigurado ? initializeApp(config) : null
export const auth = app ? getAuth(app) : null
export const db = app ? getFirestore(app) : null

if (app && env.DEV && env.VITE_FIREBASE_EMULADOR === '1') {
  connectAuthEmulator(auth, 'http://127.0.0.1:19199', { disableWarnings: true })
  connectFirestoreEmulator(db, '127.0.0.1', 18180)
}
