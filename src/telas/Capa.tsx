import { GoogleAuthProvider, signInWithPopup, type Auth } from 'firebase/auth';
import { useState, type ReactNode } from 'react';
import { hojeDe } from '../lib/datas';

export function Capa({ children }: { children?: ReactNode }) {
  return (
    <main className="app dark capa">
      <div className="capa-livro up">
        <div>
          <h1>{hojeDe(new Date()).ano}</h1>
          <p className="capa-lema">Um quadradinho por dia.</p>
        </div>
        <div className="capa-pe">{children}</div>
      </div>
    </main>
  );
}

const ERROS: Record<string, string> = {
  'auth/popup-blocked': 'O navegador bloqueou a janela do Google. Libere as janelas deste site e tente de novo.',
  'auth/network-request-failed': 'Sem internet no momento. Tente de novo daqui a pouco.',
  'auth/unauthorized-domain': 'Este endereço não está nos domínios autorizados do Firebase.',
  'auth/operation-not-allowed': 'O login com Google não está ativado no Firebase.',
};
const DESISTIU = ['auth/popup-closed-by-user', 'auth/cancelled-popup-request'];

export function Entrada({ auth }: { auth: Auth }) {
  const [erro, setErro] = useState('');

  async function entrar() {
    setErro('');
    try {
      await signInWithPopup(auth, new GoogleAuthProvider());
    } catch (e) {
      const codigo = (e as { code?: string }).code ?? 'desconhecido';
      if (!DESISTIU.includes(codigo)) setErro(ERROS[codigo] ?? `Não foi possível entrar (${codigo}).`);
    }
  }

  return (
    <Capa>
      <button className="pill capa-botao" onClick={entrar}>
        Entrar com Google
      </button>
      <p role="status">
        {erro || 'Este diário tem um dono só. Quem quiser um igual pode copiar o projeto no GitHub.'}
      </p>
    </Capa>
  );
}

export function SemAcesso(props: { uid: string; aoTentarDeNovo: () => void; aoSair: () => void }) {
  const [copiado, setCopiado] = useState(false);
  return (
    <Capa>
      <p>
        Esta conta não tem acesso a este diário. Se ele é seu, crie no Firestore um documento na coleção{' '}
        <b>donos</b> com este código como ID:
      </p>
      <code className="capa-codigo">{props.uid}</code>
      <button
        className="pill capa-botao"
        onClick={() => navigator.clipboard.writeText(props.uid).then(() => setCopiado(true), () => undefined)}
      >
        {copiado ? 'Código copiado' : 'Copiar código'}
      </button>
      <div className="linha">
        <button className="pill ghost" onClick={props.aoTentarDeNovo}>
          Tentar de novo
        </button>
        <button className="pill" onClick={props.aoSair}>
          Sair
        </button>
      </div>
    </Capa>
  );
}
