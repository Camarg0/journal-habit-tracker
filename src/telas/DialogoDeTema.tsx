import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { NovoTema } from '../lib/diario';
import type { Nota, Tema, Tipo } from '../lib/notas';

interface Props {
  /** O tema em edição, ou null para criar um novo. */
  tema: Tema | null;
  arquivados: Tema[];
  aoCriar: (novo: NovoTema) => void;
  aoRenomear: (nome: string) => void;
  aoArquivar: () => void;
  aoRestaurar: (id: string) => void;
  aoFechar: () => void;
}

const TIPOS: { tipo: Tipo; nome: string; texto: string; cores: (Nota | 'vazio')[] }[] = [
  { tipo: 'como-foi', nome: 'Como foi', texto: 'De incrível a péssimo, em cinco cores.', cores: [5, 1, 2, 3, 4] },
  { tipo: 'feito', nome: 'Fiz ou não fiz', texto: 'Verde quando fiz, vazio quando não.', cores: [1, 'vazio'] },
];

export function DialogoDeTema({ tema, arquivados, ...p }: Props) {
  const [nome, setNome] = useState(tema?.nome ?? '');
  const [tipo, setTipo] = useState<Tipo>('como-foi');
  const dialogo = useRef<HTMLDialogElement>(null);
  const titulo = tema ? 'Editar tema' : 'Novo tema';

  useEffect(() => {
    const d = dialogo.current!;
    if (!d.open) d.showModal();
    return () => d.close();
  }, []);

  function salvar(e: FormEvent) {
    e.preventDefault();
    const limpo = nome.trim();
    if (!limpo) return;
    if (tema) p.aoRenomear(limpo);
    else p.aoCriar({ nome: limpo, tipo });
  }

  return (
    <dialog
      ref={dialogo}
      className="dialogo"
      aria-label={titulo}
      onCancel={(e) => {
        e.preventDefault();
        p.aoFechar();
      }}
    >
      <form className="up" onSubmit={salvar}>
        <h2>{titulo}</h2>
        <label>
          <b>Nome</b>
          <input className="fld" autoFocus required maxLength={32} placeholder="Leitura, sono, água..." value={nome} onChange={(e) => setNome(e.target.value)} />
        </label>
        {!tema && (
          <div className="linha" role="group" aria-label="Tipo de página">
            {TIPOS.map((t) => (
              <button key={t.tipo} type="button" className={t.tipo === tipo ? 'opt on' : 'opt'} aria-pressed={t.tipo === tipo} onClick={() => setTipo(t.tipo)}>
                <span className="amostras">
                  {t.cores.map((c) => (
                    <i key={c} className={c === 'vazio' ? 'vazio' : `v${c}`} />
                  ))}
                </span>
                <b>{t.nome}</b>
                <br />
                {t.texto}
              </button>
            ))}
          </div>
        )}
        <div className="linha">
          <button className="pill solid">{tema ? 'Salvar' : 'Criar tema'}</button>
          <button type="button" className="pill" onClick={p.aoFechar}>
            Cancelar
          </button>
          {tema && (
            <button type="button" className="pill link fim" onClick={p.aoArquivar}>
              Arquivar
            </button>
          )}
        </div>
        {tema && <p className="nota">Arquivar tira o tema da tela sem apagar o que você marcou.</p>}
        {!tema && arquivados.length > 0 && (
          <div>
            <b>Arquivados</b>
            {arquivados.map((a) => (
              <div key={a.id} className="arquivado">
                <span>{a.nome}</span>
                <button type="button" className="pill link" onClick={() => p.aoRestaurar(a.id)} aria-label={`Trazer ${a.nome} de volta`}>
                  Trazer de volta
                </button>
              </div>
            ))}
          </div>
        )}
      </form>
    </dialog>
  );
}
