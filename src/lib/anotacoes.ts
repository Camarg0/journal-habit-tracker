import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Firestore,
  type Query,
} from 'firebase/firestore';
import type { DataISO } from './datas';

export interface Anotacao {
  id: string;
  texto: string;
  ordem: number;
  /** Momento do check, em milissegundos, ou null enquanto está aberta. */
  feitaEm: number | null;
}
export interface AnotacaoDoDia extends Anotacao {
  dia: DataISO;
  /** Para que dia foi levada, se ficou pendente e você a trouxe para a frente. */
  levadaPara?: DataISO;
}
/** "anotacoes" guarda as dos dias e "gerais", as que ficam até o check. */
export type Caderno = 'anotacoes' | 'gerais';

type Falha = (erro: Error) => void;

const caderno = (db: Firestore, uid: string, qual: Caderno) => collection(db, 'usuarios', uid, qual);

function ouvir<T extends Anotacao>(q: Query, aoMudar: (lista: T[]) => void, aoFalhar: Falha) {
  return onSnapshot(q, (s) => aoMudar(s.docs.map((d) => ({ ...d.data(), id: d.id }) as T)), aoFalhar);
}

export const ouvirDias = (
  db: Firestore,
  uid: string,
  [de, ate]: readonly [DataISO, DataISO],
  aoMudar: (lista: AnotacaoDoDia[]) => void,
  aoFalhar: Falha,
) => ouvir(query(caderno(db, uid, 'anotacoes'), where('dia', '>=', de), where('dia', '<=', ate)), aoMudar, aoFalhar);

/** Os dias antes de `dia`, do mais recente para o mais antigo. */
export const ouvirAnteriores = (
  db: Firestore,
  uid: string,
  dia: DataISO,
  quantas: number,
  aoMudar: (lista: AnotacaoDoDia[]) => void,
  aoFalhar: Falha,
) =>
  ouvir(
    query(caderno(db, uid, 'anotacoes'), where('dia', '<', dia), orderBy('dia', 'desc'), limit(quantas)),
    aoMudar,
    aoFalhar,
  );

export const ouvirGerais = (db: Firestore, uid: string, aoMudar: (lista: Anotacao[]) => void, aoFalhar: Falha) =>
  ouvir(query(caderno(db, uid, 'gerais'), where('feitaEm', '==', null)), aoMudar, aoFalhar);

export const ouvirConcluidas = (
  db: Firestore,
  uid: string,
  quantas: number,
  aoMudar: (lista: Anotacao[]) => void,
  aoFalhar: Falha,
) =>
  ouvir(
    query(caderno(db, uid, 'gerais'), where('feitaEm', '>', 0), orderBy('feitaEm', 'desc'), limit(quantas)),
    aoMudar,
    aoFalhar,
  );

export const novoId = (db: Firestore, uid: string, qual: Caderno) => doc(caderno(db, uid, qual)).id;

export const gravar = (db: Firestore, uid: string, qual: Caderno, { id, ...dados }: Anotacao | AnotacaoDoDia) =>
  setDoc(doc(caderno(db, uid, qual), id), dados);

export const mudar = (
  db: Firestore,
  uid: string,
  qual: Caderno,
  id: string,
  mudanca: Partial<Pick<Anotacao, 'texto' | 'feitaEm'>>,
) => updateDoc(doc(caderno(db, uid, qual), id), mudanca);

export const apagar = (db: Firestore, uid: string, qual: Caderno, id: string) =>
  deleteDoc(doc(caderno(db, uid, qual), id));

/** O que ficou aberto em um dia e ainda não foi levado para outro. */
export const pendentes = (lista: AnotacaoDoDia[]) => lista.filter((a) => !a.feitaEm && !a.levadaPara);

/**
 * Copia as pendentes para `dia`. As originais continuam no dia delas, para o histórico ficar completo.
 * O id da cópia é sempre o mesmo, então tocar duas vezes não duplica nada.
 */
export function levarPara(db: Firestore, uid: string, lista: AnotacaoDoDia[], dia: DataISO) {
  const lote = writeBatch(db);
  const agora = Date.now();
  lista.forEach(({ id, texto }, i) => {
    const copia: Omit<AnotacaoDoDia, 'id'> = { texto, dia, ordem: agora + i, feitaEm: null };
    lote.set(doc(caderno(db, uid, 'anotacoes'), `${id.split('_')[0]}_${dia}`), copia);
    lote.update(doc(caderno(db, uid, 'anotacoes'), id), { levadaPara: dia });
  });
  return lote.commit();
}

/** Junta itens seguidos do mesmo dia, mantendo a ordem em que vieram. */
export function porDia<T>(lista: T[], diaDe: (item: T) => DataISO): { dia: DataISO; itens: T[] }[] {
  const grupos: { dia: DataISO; itens: T[] }[] = [];
  for (const item of lista) {
    const dia = diaDe(item);
    const ultimo = grupos.at(-1);
    if (ultimo?.dia === dia) ultimo.itens.push(item);
    else grupos.push({ dia, itens: [item] });
  }
  return grupos;
}
