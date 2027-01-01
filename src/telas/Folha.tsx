import { useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import type { Anotacao, AnotacaoDoDia } from '../lib/anotacoes';
import { useTextoSalvo } from '../lib/uso';
import { Apagar, Certo } from './Icones';

interface Props<T extends Anotacao> {
  nome: string;
  /** Quantas linhas a folha mostra, mesmo vazia. */
  linhas: number;
  anotacoes: T[];
  /** Ids que acabaram de receber o check e estão saindo da folha. */
  saindo?: ReadonlySet<string>;
  novoId: () => string;
  aoGravar: (id: string, texto: string, ordem: number) => void;
  aoReescrever: (id: string, texto: string) => void;
  aoMarcar: (anotacao: T) => void;
  aoApagar: (anotacao: T) => void;
  detalhe?: (anotacao: T) => ReactNode;
}

/** As linhas de um caderno: uma anotação por linha, e a última sempre pronta para escrever. */
export function Folha<T extends Anotacao | AnotacaoDoDia>(p: Props<T>) {
  const folha = useRef<HTMLUListElement>(null);
  const [rascunho, setRascunho] = useState(() => ({ id: p.novoId(), ordem: Date.now() }));
  // O rascunho já está salvo no banco, mas continua na linha de baixo até você terminar.
  const lista = p.anotacoes.filter((a) => a.id !== rascunho.id);

  const focar = (linha: number) => {
    const campos = folha.current?.querySelectorAll('textarea');
    const campo = campos?.[Math.max(0, Math.min(linha, campos.length - 1))];
    campo?.focus();
    campo?.setSelectionRange(campo.value.length, campo.value.length);
  };

  return (
    <ul className="folha-linhas" ref={folha} aria-label={p.nome}>
      {lista.map((a, i) => (
        <Linha
          key={a.id}
          anotacao={a}
          saindo={p.saindo?.has(a.id) ?? false}
          detalhe={p.detalhe?.(a)}
          aoReescrever={(texto) => p.aoReescrever(a.id, texto)}
          aoMarcar={() => p.aoMarcar(a)}
          aoApagar={() => p.aoApagar(a)}
          aoAvancar={() => focar(i + 1)}
          aoVoltar={() => focar(i - 1)}
        />
      ))}
      <Rascunho
        nome={p.nome}
        id={rascunho.id}
        aoSalvar={(texto) => p.aoGravar(rascunho.id, texto, rascunho.ordem)}
        aoTerminar={(textos) => {
          const agora = Date.now();
          textos.forEach((t, i) =>
            i === 0 ? p.aoGravar(rascunho.id, t, rascunho.ordem) : p.aoGravar(p.novoId(), t, agora + i),
          );
          setRascunho({ id: p.novoId(), ordem: agora + textos.length });
        }}
        aoVoltar={() => focar(lista.length - 1)}
      />
      {Array.from({ length: Math.max(2, p.linhas - 1 - lista.length) }, (_, i) => (
        <li key={i} className="vaga" aria-hidden="true" onClick={() => focar(lista.length)} />
      ))}
    </ul>
  );
}

interface LinhaProps {
  anotacao: Anotacao;
  saindo: boolean;
  detalhe: ReactNode;
  aoReescrever: (texto: string) => void;
  aoMarcar: () => void;
  aoApagar: () => void;
  aoAvancar: () => void;
  aoVoltar: () => void;
}

function Linha({ anotacao, saindo, ...p }: LinhaProps) {
  const { texto, digitar, salvarJa, esquecer } = useTextoSalvo(anotacao.texto, p.aoReescrever);
  const feita = Boolean(anotacao.feitaEm) || saindo;

  const apagar = () => {
    esquecer();
    p.aoApagar();
  };

  function teclar(e: KeyboardEvent) {
    if (e.nativeEvent.isComposing) return;
    if (e.key === 'Enter') {
      e.preventDefault();
      p.aoAvancar();
    } else if (e.key === 'Backspace' && texto === '') {
      e.preventDefault();
      p.aoVoltar(); // ao perder o foco vazia, a linha se apaga
    }
  }

  function sair() {
    const limpo = texto.trim();
    if (!limpo) return apagar();
    if (limpo !== texto) digitar(limpo);
    salvarJa();
  }

  return (
    <li className={`linha-viva${feita ? ' feita' : ''}${saindo ? ' saindo' : ''}`}>
      <div className="linha-dentro">
        <button
          className="marca"
          role="checkbox"
          aria-checked={feita}
          aria-label={`Concluir: ${anotacao.texto}`}
          disabled={saindo}
          onClick={() => {
            salvarJa();
            p.aoMarcar();
          }}
        >
          <i>
            <Certo />
          </i>
        </button>
        <div className="campo" data-texto={texto}>
          <textarea
            rows={1}
            value={texto}
            aria-label="Anotação"
            enterKeyHint="next"
            readOnly={saindo}
            onChange={(e) => {
              // Alguns teclados de celular não avisam do Enter, só inserem a quebra de linha.
              if ((e.nativeEvent as InputEvent).inputType === 'insertLineBreak') p.aoAvancar();
              else digitar(e.target.value.replace(/\s*\n\s*/g, ' '));
            }}
            onKeyDown={teclar}
            onBlur={sair}
          />
        </div>
        <button className="apagar" aria-label={`Apagar: ${anotacao.texto}`} title="Apagar" onClick={apagar}>
          <Apagar />
        </button>
        {p.detalhe}
      </div>
    </li>
  );
}

interface RascunhoProps {
  nome: string;
  id: string;
  aoSalvar: (texto: string) => void;
  aoTerminar: (textos: string[]) => void;
  aoVoltar: () => void;
}

function Rascunho({ nome, id, ...p }: RascunhoProps) {
  const { texto, digitar, esquecer, setTexto } = useTextoSalvo('', p.aoSalvar);
  const gravado = useRef(''); // id do rascunho que já tem texto no banco

  /** Cada quebra de linha encerra uma anotação. Vale para o Enter, para o teclado do celular e para colar. */
  function escrever(valor: string) {
    const linhas = valor.split(/\r?\n/);
    const resto = linhas.pop()!;
    const prontas = linhas.map((l) => l.trim()).filter(Boolean);
    if (prontas.length) {
      esquecer();
      p.aoTerminar(prontas);
    }
    if (prontas.length && !resto) setTexto('');
    else {
      if (!prontas.length) gravado.current = id;
      digitar(linhas.length ? resto.trimStart() : resto);
    }
  }

  function sair() {
    esquecer();
    const limpo = texto.trim();
    if (limpo) p.aoTerminar([limpo]);
    else if (gravado.current === id) p.aoSalvar('');
    setTexto('');
  }

  return (
    <li className="linha-viva nova">
      <div className="linha-dentro">
        <span className="marca" aria-hidden="true">
          <i />
        </span>
        <div className="campo" data-texto={texto || 'Escreva aqui...'}>
          <textarea
            rows={1}
            value={texto}
            placeholder="Escreva aqui..."
            aria-label={`Nova anotação em ${nome}`}
            enterKeyHint="enter"
            onChange={(e) => escrever(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Backspace' && !texto && !e.nativeEvent.isComposing) {
                e.preventDefault();
                p.aoVoltar();
              }
            }}
            onBlur={sair}
          />
        </div>
      </div>
    </li>
  );
}
