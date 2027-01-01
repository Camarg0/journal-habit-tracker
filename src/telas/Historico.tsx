import { useEffect, useRef, type ReactNode } from 'react';
import { partesDaData, type DataISO } from '../lib/datas';

interface Props<T> {
  titulo: string;
  vazio: string;
  ano: number;
  /** null enquanto carrega. */
  grupos: { dia: DataISO; itens: T[] }[] | null;
  temMais: boolean;
  aoPedirMais: () => void;
  aoAbrirDia?: (dia: DataISO) => void;
  aoFechar: () => void;
  children: (item: T) => ReactNode;
}

/** Uma janela com anotações separadas por dia, do mais recente para o mais antigo. */
export function Historico<T>({ grupos, ...p }: Props<T>) {
  const dialogo = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = dialogo.current!;
    if (!d.open) d.showModal();
    return () => d.close();
  }, []);

  return (
    <dialog
      ref={dialogo}
      className="dialogo historico"
      aria-label={p.titulo}
      onCancel={(e) => {
        e.preventDefault();
        p.aoFechar();
      }}
      onClick={(e) => e.target === dialogo.current && p.aoFechar()}
    >
      <div className="up historico-dentro">
        <div className="historico-topo">
          <h2>{p.titulo}</h2>
          <button className="pill ghost small" onClick={p.aoFechar}>
            Fechar
          </button>
        </div>
        <div className="historico-lista">
          {!grupos && <p>Abrindo...</p>}
          {grupos?.length === 0 && <p>{p.vazio}</p>}
          {grupos?.map(({ dia, itens }) => {
            const { semana, data } = partesDaData(dia, p.ano);
            return (
              <section key={dia}>
                <div className="historico-dia">
                  <h3>
                    {data}
                    <span>{semana}</span>
                  </h3>
                  {p.aoAbrirDia && (
                    <button className="pill link" aria-label={`Abrir ${data}`} onClick={() => p.aoAbrirDia!(dia)}>
                      Abrir
                    </button>
                  )}
                </div>
                <ul>{itens.map(p.children)}</ul>
              </section>
            );
          })}
          {p.temMais && (
            <button className="pill ghost" onClick={p.aoPedirMais}>
              Mostrar mais antigas
            </button>
          )}
        </div>
      </div>
    </dialog>
  );
}
