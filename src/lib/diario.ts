import {
  collection,
  deleteField,
  doc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
  writeBatch,
  type Firestore,
} from 'firebase/firestore';
import type { Marcas, Nota, Tema, Tipo } from './notas';

const temasDe = (db: Firestore, uid: string) => collection(db, 'usuarios', uid, 'temas');
const temaRef = (db: Firestore, uid: string, id: string) => doc(temasDe(db, uid), id);
const anoRef = (db: Firestore, uid: string, id: string, ano: number) =>
  doc(temaRef(db, uid, id), 'anos', String(ano));

export function ouvirTemas(
  db: Firestore,
  uid: string,
  aoMudar: (temas: Tema[]) => void,
  aoFalhar: (erro: Error) => void,
) {
  return onSnapshot(
    temasDe(db, uid),
    { includeMetadataChanges: true },
    (s) => {
      // Uma lista vazia vinda só do aparelho não prova que o diário está vazio.
      if (s.empty && s.metadata.fromCache) return;
      const temas = s.docs.map((d) => ({ ...(d.data() as Omit<Tema, 'id'>), id: d.id }));
      aoMudar(temas.sort((a, b) => a.ordem - b.ordem));
    },
    aoFalhar,
  );
}

export function ouvirAno(
  db: Firestore,
  uid: string,
  id: string,
  ano: number,
  aoMudar: (marcas: Marcas) => void,
  aoFalhar: (erro: Error) => void,
) {
  return onSnapshot(
    anoRef(db, uid, id, ano),
    (d) => aoMudar((d.data()?.dias as Marcas | undefined) ?? {}),
    aoFalhar,
  );
}

/** Grava só o dia tocado. Com `nota` nula, o quadradinho volta a ficar vazio. */
export const marcar = (db: Firestore, uid: string, id: string, ano: number, dia: string, nota: Nota | null) =>
  setDoc(anoRef(db, uid, id, ano), { dias: { [dia]: nota ?? deleteField() } }, { merge: true });

export type NovoTema = { nome: string; tipo: Tipo };

/** Cria os temas de uma vez e devolve o id do primeiro. */
export function criarTemas(db: Firestore, uid: string, novos: NovoTema[], ordem: number, desde: number) {
  const lote = writeBatch(db);
  const refs = novos.map((novo, i) => {
    const ref = doc(temasDe(db, uid));
    lote.set(ref, { ...novo, ordem: ordem + i, arquivado: false, desde } satisfies Omit<Tema, 'id'>);
    return ref;
  });
  return { id: refs[0]!.id, gravado: lote.commit() };
}

export const mudarTema = (
  db: Firestore,
  uid: string,
  id: string,
  mudanca: Partial<Pick<Tema, 'nome' | 'arquivado'>>,
) => updateDoc(temaRef(db, uid, id), mudanca);

/** Tudo o que existe no banco, inclusive temas arquivados, anos anteriores e anotações concluídas. */
export async function copiarTudo(db: Firestore, uid: string) {
  const [temas, anotacoes, gerais] = await Promise.all([
    getDocs(temasDe(db, uid)),
    getDocs(query(collection(db, 'usuarios', uid, 'anotacoes'), orderBy('dia'))),
    getDocs(query(collection(db, 'usuarios', uid, 'gerais'), orderBy('ordem'))),
  ]);
  const comAnos = await Promise.all(
    temas.docs.map(async (t) => {
      const anos = await getDocs(collection(t.ref, 'anos'));
      return {
        ...(t.data() as Omit<Tema, 'id'>),
        id: t.id,
        anos: Object.fromEntries(anos.docs.map((a) => [a.id, (a.data().dias ?? {}) as Marcas])),
      };
    }),
  );
  const comId = (x: typeof gerais) => x.docs.map((d) => ({ ...d.data(), id: d.id }));
  return { temas: comAnos, anotacoesDosDias: comId(anotacoes), anotacoesGerais: comId(gerais) };
}
