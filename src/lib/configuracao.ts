import type { FirebaseOptions } from 'firebase/app';

const CAMPOS = ['apiKey', 'authDomain', 'projectId', 'storageBucket', 'messagingSenderId', 'appId'] as const;

/**
 * Lê o bloco `firebaseConfig` do jeito que o console do Firebase mostra (ou em JSON).
 * O texto nunca é executado. Devolve null se faltar algo essencial.
 */
export function lerConfiguracao(texto: string | undefined): FirebaseOptions | null {
  if (!texto) return null;
  const config: Partial<Record<(typeof CAMPOS)[number], string>> = {};
  for (const campo of CAMPOS) {
    const valor = new RegExp(`["']?\\b${campo}\\b["']?\\s*:\\s*["']([^"']+)["']`).exec(texto)?.[1];
    if (valor) config[campo] = valor;
  }
  return config.apiKey && config.authDomain && config.projectId && config.appId ? config : null;
}
