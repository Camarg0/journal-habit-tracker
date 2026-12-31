import type { Firestore } from 'firebase/firestore';
import { copiarTudo } from './diario';

/** Entrega todos os registros em um arquivo JSON. */
export async function baixarCopia(db: Firestore, uid: string) {
  const agora = new Date();
  const conteudo = JSON.stringify({ geradoEm: agora.toISOString(), temas: await copiarTudo(db, uid) }, null, 2);
  const arquivo = new File([conteudo], `diario-${agora.toISOString().slice(0, 10)}.json`, { type: 'application/json' });

  // No iPhone, um site aberto pela tela de início não baixa arquivos direito, mas pode compartilhar.
  const celular = matchMedia('(pointer: coarse)').matches;
  if (celular && navigator.canShare?.({ files: [arquivo] })) {
    await navigator.share({ files: [arquivo] }).catch((e: Error) => {
      if (e.name !== 'AbortError') throw e;
    });
    return;
  }
  const link = document.createElement('a');
  link.href = URL.createObjectURL(arquivo);
  link.download = arquivo.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
}
