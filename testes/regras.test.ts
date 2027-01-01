import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { collection, doc, getDoc, getDocs, setDoc } from 'firebase/firestore';
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, it } from 'vitest';

let ambiente: RulesTestEnvironment;
const como = (uid: string) => ambiente.authenticatedContext(uid).firestore();

beforeAll(async () => {
  ambiente = await initializeTestEnvironment({
    projectId: 'demo-diario',
    firestore: { rules: readFileSync('firestore.rules', 'utf8') },
  });
  await ambiente.withSecurityRulesDisabled(async (c) => {
    await setDoc(doc(c.firestore(), 'donos/dono'), {});
    await setDoc(doc(c.firestore(), 'usuarios/dono/temas/t'), { nome: 'Trabalho' });
  });
});
afterAll(() => ambiente.cleanup());

it('o dono lê e grava o próprio diário', async () => {
  await assertSucceeds(getDocs(collection(como('dono'), 'usuarios/dono/temas')));
  await assertSucceeds(setDoc(doc(como('dono'), 'usuarios/dono/temas/t/anos/2027'), { dias: { '01-01': 5 } }));
});

it('outra conta não lê nem grava nada do dono', async () => {
  await assertFails(getDocs(collection(como('estranho'), 'usuarios/dono/temas')));
  await assertFails(getDoc(doc(como('estranho'), 'usuarios/dono/temas/t')));
  await assertFails(setDoc(doc(como('estranho'), 'usuarios/dono/temas/t'), { nome: 'x' }));
});

it('as anotações são só do dono', async () => {
  for (const caderno of ['anotacoes', 'gerais']) {
    await assertSucceeds(setDoc(doc(como('dono'), `usuarios/dono/${caderno}/a`), { texto: 'x' }));
    await assertFails(getDocs(collection(como('estranho'), `usuarios/dono/${caderno}`)));
    await assertFails(setDoc(doc(como('estranho'), `usuarios/dono/${caderno}/a`), { texto: 'y' }));
  }
});

it('outra conta não usa nem a própria pasta', async () => {
  await assertFails(getDocs(collection(como('estranho'), 'usuarios/estranho/temas')));
  await assertFails(setDoc(doc(como('estranho'), 'usuarios/estranho/temas/t'), { nome: 'x' }));
});

it('ninguém se torna dono nem lê a lista de donos pelo site', async () => {
  await assertFails(setDoc(doc(como('estranho'), 'donos/estranho'), {}));
  await assertFails(getDoc(doc(como('dono'), 'donos/dono')));
});

it('sem login, nada é lido nem gravado', async () => {
  const anonimo = ambiente.unauthenticatedContext().firestore();
  await assertFails(getDoc(doc(anonimo, 'usuarios/dono/temas/t')));
  await assertFails(setDoc(doc(anonimo, 'usuarios/dono/temas/t'), { nome: 'x' }));
});
