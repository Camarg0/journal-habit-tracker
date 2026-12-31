import { initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth } from 'firebase/auth';
import {
  connectFirestoreEmulator,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
} from 'firebase/firestore';
import { lerConfiguracao } from './configuracao';

function iniciar() {
  const config = lerConfiguracao(import.meta.env.VITE_FIREBASE_CONFIG);
  if (!config) return null;
  const app = initializeApp(config);
  const auth = getAuth(app);
  auth.languageCode = 'pt-BR';
  // Guarda uma cópia no aparelho para as marcações não se perderem quando a internet falha.
  const db = initializeFirestore(app, {
    localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
  });
  if (import.meta.env.VITE_EMULADORES) {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
    connectFirestoreEmulator(db, '127.0.0.1', 8080);
  }
  return { auth, db };
}

/** null quando o site foi publicado sem a configuração do Firebase. */
export const firebase = iniciar();
export type Firebase = NonNullable<typeof firebase>;
