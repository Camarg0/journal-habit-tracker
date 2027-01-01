import type { Firestore } from 'firebase/firestore';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  apagar,
  gravar,
  levarPara,
  mudar,
  novoId,
  ouvirAnteriores,
  ouvirConcluidas,
  ouvirDias,
  ouvirGerais,
  pendentes,
  porDia,
  type Anotacao,
  type AnotacaoDoDia,
  type Caderno,
} from '../lib/anotacoes';
import { isoDoMomento, partesDaData, somarDias, type DataISO } from '../lib/datas';
import { Folha } from './Folha';
import { Historico } from './Historico';
import { Anterior, Certo, Proximo } from './Icones';

/** Quantos dias à frente já dá para escrever. */
const DIAS_A_FRENTE = 7;
const POR_VEZ = 200;
/** Duração da animação de saída, igual à do CSS. */
const SAIDA_MS = 650;

interface Props {
  db: Firestore;
  uid: string;
  hoje: DataISO;
  aoFalhar: (erro: unknown) => void;
}

type Desfazer = { texto: string; voltar: () => void };

export function Cadernos({ db, uid, hoje, aoFalhar }: Props) {
  const [desfazer, setDesfazer] = useState<Desfazer | null>(null);
  useEffect(() => {
    if (!desfazer) return;
    const relogio = setTimeout(() => setDesfazer(null), 7000);
    return () => clearTimeout(relogio);
  }, [desfazer]);

  const comum = { db, uid, hoje, aoFalhar, aoPoderDesfazer: setDesfazer };
  return (
    <section className="cadernos" aria-label="Anotações">
      <CadernoDoDia {...comum} />
      <CadernoGeral {...comum} />
      {desfazer && (
        <div className="desfazer up" role="status">
          {desfazer.texto}
          <button
            className="pill link"
            onClick={() => {
              desfazer.voltar();
              setDesfazer(null);
            }}
          >
            Desfazer
          </button>
        </div>
      )}
    </section>
  );
}

type CadernoProps = Props & { aoPoderDesfazer: (d: Desfazer) => void };

/** As gravações que os dois cadernos têm em comum. */
function useGravacoes({ db, uid, aoFalhar, aoPoderDesfazer }: CadernoProps, qual: Caderno) {
  return {
    novoId: () => novoId(db, uid, qual),
    gravar: (a: Anotacao | AnotacaoDoDia) =>
      void (a.texto.trim() ? gravar(db, uid, qual, a) : apagar(db, uid, qual, a.id)).catch(aoFalhar),
    reescrever: (id: string, texto: string) => {
      // Vazia, a linha só se apaga quando você sai dela.
      if (texto.trim()) mudar(db, uid, qual, id, { texto }).catch(aoFalhar);
    },
    marcar: (id: string, feitaEm: number | null) => void mudar(db, uid, qual, id, { feitaEm }).catch(aoFalhar),
    apagar: (a: Anotacao | AnotacaoDoDia) => {
      apagar(db, uid, qual, a.id).catch(aoFalhar);
      aoPoderDesfazer({ texto: 'Anotação apagada.', voltar: () => void gravar(db, uid, qual, a).catch(aoFalhar) });
    },
  };
}

const emOrdem = <T extends Anotacao>(lista: T[]) => [...lista].sort((a, b) => a.ordem - b.ordem);

function CadernoDoDia(p: CadernoProps) {
  const { db, uid, hoje, aoFalhar } = p;
  const g = useGravacoes(p, 'anotacoes');
  // null acompanha o dia de hoje, então a página vira sozinha.
  const [escolhido, setEscolhido] = useState<DataISO | null>(null);
  const [semana, setSemana] = useState<AnotacaoDoDia[]>([]);
  const [antigo, setAntigo] = useState<AnotacaoDoDia[]>([]);
  const [historico, setHistorico] = useState(false);

  const ontem = somarDias(hoje, -1);
  const ultimo = somarDias(hoje, DIAS_A_FRENTE);
  const dia = escolhido ?? hoje;
  const ano = Number(hoje.slice(0, 4));
  const irPara = (d: DataISO) => setEscolhido(d === hoje ? null : d);
  useEffect(() => setEscolhido(null), [hoje]);

  const falha = useRef(aoFalhar);
  falha.current = aoFalhar;
  useEffect(
    () => ouvirDias(db, uid, [ontem, ultimo], setSemana, (e) => falha.current(e)),
    [db, uid, ontem, ultimo],
  );
  const diaAntigo = dia < ontem ? dia : null;
  useEffect(() => {
    if (!diaAntigo) return;
    setAntigo([]);
    return ouvirDias(db, uid, [diaAntigo, diaAntigo], setAntigo, (e) => falha.current(e));
  }, [db, uid, diaAntigo]);

  const doDia = (d: DataISO) => emOrdem((d < ontem ? antigo : semana).filter((a) => a.dia === d));
  const deOntem = pendentes(doDia(ontem));
  const { semana: nomeDaSemana, data } = partesDaData(dia, ano);
  const relativo = { [hoje]: ', hoje', [ontem]: ', ontem', [somarDias(hoje, 1)]: ', amanhã' }[dia] ?? '';

  return (
    <article className="caderno" aria-label="Caderno do dia">
      <div className="espiral" aria-hidden="true" />
      <div className="topo-do-dia">
        <button className="arrow" onClick={() => irPara(somarDias(dia, -1))} aria-label="Caderno do dia anterior">
          <Anterior />
        </button>
        <h2>
          <span>
            {nomeDaSemana}
            {relativo}
          </span>
          {data}
        </h2>
        <button
          className="arrow"
          onClick={() => irPara(somarDias(dia, 1))}
          disabled={dia >= ultimo}
          aria-label="Caderno do próximo dia"
        >
          <Proximo />
        </button>
      </div>
      <div className="marcadores" role="group" aria-label="Próximos dias">
        {Array.from({ length: DIAS_A_FRENTE + 1 }, (_, i) => somarDias(hoje, i)).map((d) => {
          const partes = partesDaData(d, ano);
          const tem = d !== hoje && doDia(d).length > 0;
          return (
            <button
              key={d}
              className={`${d === dia ? 'on' : ''}${tem ? ' tem' : ''}`}
              aria-pressed={d === dia}
              aria-label={`${partes.semana}, ${partes.data}${tem ? ', com anotações' : ''}`}
              onClick={() => irPara(d)}
            >
              <small>{partes.semana.slice(0, 3).toLowerCase()}</small>
              {partes.dia}
            </button>
          );
        })}
      </div>
      {dia === hoje && deOntem.length > 0 && (
        <div className="pendentes up">
          <button className="link" onClick={() => irPara(ontem)}>
            {deOntem.length === 1 ? '1 pendente de ontem' : `${deOntem.length} pendentes de ontem`}
          </button>
          <button className="pill ghost small" onClick={() => levarPara(db, uid, deOntem, hoje).catch(aoFalhar)}>
            Trazer para hoje
          </button>
        </div>
      )}
      <div key={dia} className="virada">
        <Folha
          nome={data}
          linhas={9}
          anotacoes={doDia(dia)}
          novoId={g.novoId}
          aoGravar={(id, texto, ordem) => g.gravar({ id, texto: texto.trim(), ordem, dia, feitaEm: null })}
          aoReescrever={g.reescrever}
          aoMarcar={(a) => g.marcar(a.id, a.feitaEm ? null : Date.now())}
          aoApagar={g.apagar}
          detalhe={(a) => a.levadaPara && <small>Levada para {partesDaData(a.levadaPara, ano).data}</small>}
        />
      </div>
      <div className="pe-do-caderno">
        <button className="link" onClick={() => setHistorico(true)}>
          Dias anteriores
        </button>
        {dia !== hoje && (
          <button className="pill ghost small" onClick={() => setEscolhido(null)}>
            Voltar para hoje
          </button>
        )}
      </div>
      {historico && (
        <DiasAnteriores
          {...p}
          ano={ano}
          aoAbrirDia={(d) => {
            irPara(d);
            setHistorico(false);
          }}
          aoFechar={() => setHistorico(false)}
        />
      )}
    </article>
  );
}

function DiasAnteriores(p: Props & { ano: number; aoAbrirDia: (dia: DataISO) => void; aoFechar: () => void }) {
  const { db, uid, hoje } = p;
  const [limite, setLimite] = useState(POR_VEZ);
  const [lista, setLista] = useState<AnotacaoDoDia[] | null>(null);
  const falha = useRef(p.aoFalhar);
  falha.current = p.aoFalhar;
  useEffect(
    () => ouvirAnteriores(db, uid, hoje, limite, setLista, (e) => falha.current(e)),
    [db, uid, hoje, limite],
  );
  const temMais = lista?.length === limite;
  const grupos = lista && porDia(lista, (a) => a.dia).map((x) => ({ ...x, itens: emOrdem(x.itens) }));
  // O limite pode cortar o último dia no meio. Nesse caso, ele só aparece inteiro, em "Mostrar mais".
  if (temMais && grupos && grupos.length > 1) grupos.pop();

  return (
    <Historico
      titulo="Dias anteriores"
      vazio="As anotações de cada dia vão ficar guardadas aqui."
      ano={p.ano}
      grupos={grupos}
      temMais={temMais}
      aoPedirMais={() => setLimite((n) => n + POR_VEZ)}
      aoAbrirDia={p.aoAbrirDia}
      aoFechar={p.aoFechar}
    >
      {(a) => (
        <li key={a.id} className={a.feitaEm ? 'feita' : ''}>
          <span className="marca" role="img" aria-label={a.feitaEm ? 'Concluída' : 'Sem check'}>
            <i>
              <Certo />
            </i>
          </span>
          <span>
            <span className={a.feitaEm ? 'riscada' : ''}>{a.texto}</span>
            {a.levadaPara && <small>Levada para {partesDaData(a.levadaPara, p.ano).data}</small>}
          </span>
        </li>
      )}
    </Historico>
  );
}

function CadernoGeral(p: CadernoProps) {
  const { db, uid, hoje } = p;
  const g = useGravacoes(p, 'gerais');
  const [abertas, setAbertas] = useState<Anotacao[]>([]);
  const [concluidas, setConcluidas] = useState<Anotacao[] | null>(null);
  const [limite, setLimite] = useState(POR_VEZ);
  const [saindo, setSaindo] = useState<Anotacao[]>([]);
  const [historico, setHistorico] = useState(false);

  const falha = useRef(p.aoFalhar);
  falha.current = p.aoFalhar;
  useEffect(() => ouvirGerais(db, uid, setAbertas, (e) => falha.current(e)), [db, uid]);
  useEffect(
    () => ouvirConcluidas(db, uid, limite, setConcluidas, (e) => falha.current(e)),
    [db, uid, limite],
  );

  const idsSaindo = useMemo(() => new Set(saindo.map((a) => a.id)), [saindo]);
  const naFolha = emOrdem([...abertas.filter((a) => !idsSaindo.has(a.id)), ...saindo]);
  const temMais = concluidas?.length === limite;

  function concluir(a: Anotacao) {
    // Grava na hora e deixa a linha na tela só pelo tempo da animação.
    g.marcar(a.id, Date.now());
    setSaindo((s) => [...s, a]);
    setTimeout(() => setSaindo((s) => s.filter((x) => x.id !== a.id)), SAIDA_MS);
    p.aoPoderDesfazer({ texto: 'Anotação concluída.', voltar: () => g.marcar(a.id, null) });
  }

  return (
    <article className="caderno geral" aria-label="Anotações gerais">
      <div className="espiral" aria-hidden="true" />
      <h2>
        <span>Ficam até você concluir</span>
        Anotações gerais
      </h2>
      <Folha
        nome="Anotações gerais"
        linhas={10}
        anotacoes={naFolha}
        saindo={idsSaindo}
        novoId={g.novoId}
        aoGravar={(id, texto, ordem) => g.gravar({ id, texto: texto.trim(), ordem, feitaEm: null })}
        aoReescrever={g.reescrever}
        aoMarcar={concluir}
        aoApagar={g.apagar}
      />
      <div className="pe-do-caderno">
        <button className="link" onClick={() => setHistorico(true)}>
          Concluídas{concluidas?.length ? ` (${concluidas.length}${temMais ? '+' : ''})` : ''}
        </button>
      </div>
      {historico && (
        <Historico
          titulo="Concluídas"
          vazio="O que você concluir em Anotações gerais aparece aqui."
          ano={Number(hoje.slice(0, 4))}
          grupos={concluidas && porDia(concluidas, (a) => isoDoMomento(a.feitaEm!))}
          temMais={temMais}
          aoPedirMais={() => setLimite((n) => n + POR_VEZ)}
          aoFechar={() => setHistorico(false)}
        >
          {(a) => (
            <li key={a.id} className="feita">
              <span className="marca" aria-hidden="true">
                <i>
                  <Certo />
                </i>
              </span>
              <span>{a.texto}</span>
              <button className="link" aria-label={`Trazer de volta: ${a.texto}`} onClick={() => g.marcar(a.id, null)}>
                Trazer de volta
              </button>
            </li>
          )}
        </Historico>
      )}
    </article>
  );
}
