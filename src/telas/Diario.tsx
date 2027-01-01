import { signOut, type User } from 'firebase/auth';
import { clearIndexedDbPersistence, terminate, waitForPendingWrites } from 'firebase/firestore';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Cena } from '../cena/Cena';
import { baixarCopia } from '../lib/copia';
import { diasDoAno, hojeDe, isoDeHoje, periodoDe, porExtenso, SEMANA } from '../lib/datas';
import { criarTemas, marcar, mudarTema, ouvirAno, ouvirTemas, type NovoTema } from '../lib/diario';
import type { Firebase } from '../lib/firebase';
import { fraseDoDia } from '../lib/frases';
import { notasDo, rotulo, rotuloDaConta, type Marcas, type Nota, type Tema } from '../lib/notas';
import { useAgora, useChuva } from '../lib/uso';
import { Cadernos } from './Cadernos';
import { Capa, SemAcesso } from './Capa';
import { DialogoDeTema } from './DialogoDeTema';
import { Grade } from './Grade';
import { Anterior, Caderno, Clique, Lapis, Proximo, Quadriculado } from './Icones';

const SAUDACAO = { manha: 'Bom dia', tarde: 'Boa tarde', noite: 'Boa noite' };
const SUGERIDOS: NovoTema[] = [
  { nome: 'Qualidade do dia', tipo: 'como-foi' },
  { nome: 'Trabalho', tipo: 'como-foi' },
  { nome: 'Academia', tipo: 'feito' },
];

const TELAS = [
  { id: 'notas', nome: 'Notas', Icone: Caderno },
  { id: 'dia', nome: 'Dia', Icone: Lapis },
  { id: 'ano', nome: 'Ano', Icone: Quadriculado },
] as const;

interface Props {
  firebase: Firebase;
  usuario: User;
  aoTentarDeNovo: () => void;
}

const semMovimento = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** No celular a grade é comprida, então leva a tela até o dia escolhido. */
function mostrarEscolhido() {
  requestAnimationFrame(() => {
    const quadradinho = document.querySelector<HTMLElement>('.c.sel');
    if (!quadradinho?.offsetParent) return;
    const celular = matchMedia('(max-width: 759px)').matches;
    quadradinho.scrollIntoView({ block: celular ? 'center' : 'nearest', behavior: semMovimento() ? 'auto' : 'smooth' });
  });
}

export function Diario({ firebase: { auth, db }, usuario, aoTentarDeNovo }: Props) {
  const { uid } = usuario;
  const agora = useAgora();
  const hoje = hojeDe(agora);
  const periodo = periodoDe(agora);

  const [todos, setTodos] = useState<Tema[] | null>(null);
  const [marcas, setMarcas] = useState<Record<string, Marcas>>({});
  const [semAcesso, setSemAcesso] = useState(false);
  const [aviso, setAviso] = useState('');

  // null acompanha o dia de hoje, inclusive quando o dia vira com o site aberto.
  const [escolha, setEscolha] = useState<{ ano: number; indice: number } | null>(null);
  const [temaId, setTemaId] = useState('');
  const [tela, setTela] = useState<'notas' | 'dia' | 'ano'>('notas');
  const [viradas, setViradas] = useState(0);
  const [pulso, setPulso] = useState(0);
  const [dialogo, setDialogo] = useState<'novo' | 'editar' | null>(null);
  const [modo, setModo] = useState<'claro' | 'escuro' | null>(null);
  const [chuva, trocarChuva] = useChuva();

  const temas = useMemo(() => (todos ?? []).filter((t) => !t.arquivado), [todos]);
  const { ano, indice } = escolha ?? hoje;
  const dias = useMemo(() => diasDoAno(ano), [ano]);
  const limite = ano < hoje.ano ? dias.length - 1 : hoje.indice;
  const dia = dias[indice]!;
  const atual = temas.find((t) => t.id === temaId) ?? temas[0];
  const marcasDe = (id: string): Marcas => marcas[`${id}/${ano}`] ?? {};
  const primeiroAno = Math.min(hoje.ano, ...temas.map((t) => t.desde));

  const falhou = (e: unknown) => {
    console.error(e);
    setAviso('Não consegui falar com o banco de dados. Confira a internet e abra o site de novo.');
  };

  useEffect(
    () =>
      ouvirTemas(db, uid, setTodos, (e) => {
        if ((e as { code?: string }).code === 'permission-denied') setSemAcesso(true);
        else falhou(e);
      }),
    [db, uid],
  );

  const ids = temas.map((t) => t.id).join('/');
  useEffect(() => {
    if (!ids) return;
    const paradas = ids
      .split('/')
      .map((id) => ouvirAno(db, uid, id, ano, (m) => setMarcas((x) => ({ ...x, [`${id}/${ano}`]: m })), falhou));
    return () => paradas.forEach((parar) => parar());
  }, [db, uid, ids, ano]);

  const escuro = modo ? modo === 'escuro' : periodo === 'noite';
  const noite = escuro || periodo === 'noite';
  useEffect(() => {
    const chao = escuro ? '#0F1C38' : '#CBD0A6';
    document.body.style.background = chao;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', chao);
  }, [escuro]);

  async function sair() {
    // Só apaga a cópia do aparelho depois que tudo chegou ao banco.
    const enviado = await Promise.race([
      waitForPendingWrites(db).then(() => true, () => false),
      new Promise<boolean>((r) => setTimeout(() => r(false), 5000)),
    ]);
    if (!enviado) {
      setAviso('Ainda há coisas para enviar. Conecte-se à internet antes de sair.');
      return;
    }
    await signOut(auth);
    await terminate(db);
    await clearIndexedDbPersistence(db).catch(console.error); // falha se houver outra aba aberta
    location.reload();
  }

  if (semAcesso) return <SemAcesso uid={uid} aoTentarDeNovo={aoTentarDeNovo} aoSair={sair} />;
  if (!todos) {
    return (
      <Capa>
        <p role="status">{aviso || 'Abrindo o diário...'}</p>
      </Capa>
    );
  }

  const irPara = (i: number, a = ano) => {
    const novo = Math.max(0, Math.min(a < hoje.ano ? diasDoAno(a).length - 1 : hoje.indice, i));
    setEscolha(a === hoje.ano && novo === hoje.indice ? null : { ano: a, indice: novo });
  };
  const irParaHoje = () => {
    setEscolha(null);
    setPulso((n) => n + 1);
    mostrarEscolhido();
  };
  const verTela = (nova: typeof tela) => {
    setTela(nova);
    if (nova === 'ano') mostrarEscolhido();
    else scrollTo({ top: 0 });
  };
  const verTema = (id: string) => {
    if (id !== atual?.id) setViradas((n) => n + 1);
    setTemaId(id);
  };
  const tocar = (tema: Tema, nota: Nota) => {
    verTema(tema.id);
    const nova = marcasDe(tema.id)[dia.chave] === nota ? null : nota;
    marcar(db, uid, tema.id, ano, dia.chave, nova).catch(falhou);
  };
  const criar = (novos: NovoTema[]) => {
    const { id, gravado } = criarTemas(db, uid, novos, Math.max(0, ...todos.map((t) => t.ordem + 1)), hoje.ano);
    gravado.catch(falhou);
    verTema(id);
    setDialogo(null);
  };
  const mudar = (id: string, mudanca: Parameters<typeof mudarTema>[3]) => {
    mudarTema(db, uid, id, mudanca).catch(falhou);
    setDialogo(null);
  };

  const frase = fraseDoDia(hoje.ano, hoje.indice);
  const nomeCurto = usuario.displayName?.trim().split(/\s+/)[0];
  const semana = SEMANA[dia.semana];
  const ehHoje = hoje.real && ano === hoje.ano && indice === hoje.indice;

  const setaAnterior = (
    <button className="arrow" onClick={() => irPara(indice - 1)} disabled={indice === 0} aria-label="Dia anterior">
      <Anterior />
    </button>
  );
  const setaProximo = (
    <button className="arrow" onClick={() => irPara(indice + 1)} disabled={indice >= limite} aria-label="Próximo dia">
      <Proximo />
    </button>
  );
  const opcoes = (tema: Tema) => (
    <div className="opcoes" role="group" aria-label={tema.nome}>
      {notasDo(tema.tipo).map((nota) => {
        const ligado = marcasDe(tema.id)[dia.chave] === nota;
        return (
          <button
            key={nota}
            className={`sw v${nota}${tema.tipo === 'feito' ? ' f' : ''}${ligado ? ' on' : ''}`}
            aria-pressed={ligado}
            onClick={() => tocar(tema, nota)}
          >
            <i />
            {rotulo(tema.tipo, nota)}
          </button>
        );
      })}
    </div>
  );

  return (
    <div className={`app${escuro ? ' dark' : ''} v-${tela}`}>
      <header className={`scene${noite ? ' night' : ''}${chuva ? ' chove' : ''}`}>
        <Cena periodo={periodo} escuro={escuro} />
        <div className="wrap head">
          <div className="greet up">
            <h1>
              {SAUDACAO[periodo]}
              {nomeCurto && `, ${nomeCurto}`}
            </h1>
            <p className="frase">{frase.texto}</p>
            <p className="fonte">{frase.fonte}</p>
          </div>
          <div className="botoes">
            <button className={chuva ? 'pill ghost act' : 'pill ghost'} onClick={trocarChuva} aria-pressed={chuva}>
              Chuva
            </button>
            <button className="pill ghost" onClick={() => setModo(escuro ? 'claro' : 'escuro')}>
              {escuro ? 'Modo claro' : 'Modo escuro'}
            </button>
            <button className="pill" onClick={sair}>
              Sair
            </button>
          </div>
        </div>
      </header>

      <main className="main">
        <div className="wrap">
          {aviso && (
            <p className="aviso" role="status">
              {aviso}
              <button className="pill link" onClick={() => setAviso('')}>
                Fechar
              </button>
            </p>
          )}
          <Cadernos db={db} uid={uid} hoje={isoDeHoje(hoje)} aoFalhar={falhou} />
          {!atual ? (
            <section className="vazio-geral page up">
              <h2>Seu diário está em branco</h2>
              <p>Comece com Qualidade do dia, Trabalho e Academia, ou crie os seus próprios temas.</p>
              <div className="linha">
                <button className="pill solid" onClick={() => criar(SUGERIDOS)}>
                  Começar com esses três
                </button>
                <button className="pill ghost" onClick={() => setDialogo('novo')}>
                  + Novo tema
                </button>
              </div>
            </section>
          ) : (
            <>
              <div className="tabs">
                {temas.map((t) => (
                  <button key={t.id} className={t === atual ? 'tab on' : 'tab'} aria-pressed={t === atual} onClick={() => verTema(t.id)}>
                    <span>{t.nome}</span>
                  </button>
                ))}
                <button className="tab" onClick={() => setDialogo('novo')}>
                  <span>+ Novo tema</span>
                </button>
              </div>
              <div className="book">
                <section className="page pl">
                  <div className="topo-do-dia">
                    {setaAnterior}
                    <h2>
                      <span>
                        {semana}
                        {ehHoje && ', hoje'}
                      </span>
                      {porExtenso(dia)}
                    </h2>
                    {setaProximo}
                    <button className="pill small ghost solo" onClick={irParaHoje}>
                      Hoje
                    </button>
                  </div>
                  <div className="list">
                    {temas.map((t) => (
                      <div key={t.id} className={t === atual ? 'card on' : 'card'}>
                        <button
                          className="nm"
                          aria-pressed={t === atual}
                          title="Ver na grade"
                          onClick={() => {
                            verTema(t.id);
                            verTela('ano');
                          }}
                        >
                          <b>{t.nome}</b>
                          <span className="see">
                            <Clique />
                          </span>
                        </button>
                        {opcoes(t)}
                      </div>
                    ))}
                    <button className="pill ghost addm" onClick={() => setDialogo('novo')}>
                      + Novo tema
                    </button>
                  </div>
                </section>

                <section className="page pr">
                  <AbasDoCelular temas={temas} atual={atual} aoVer={verTema} aoCriar={() => setDialogo('novo')} />
                  <div className="folha-do-ano">
                    <div className="topo-do-ano">
                      <h2 key={viradas} className="ta">
                        {atual.nome}
                      </h2>
                      <div className="acoes">
                        {primeiroAno < hoje.ano && (
                          <select className="ano" aria-label="Ano" value={ano} onChange={(e) => irPara(Number(e.target.value) === hoje.ano ? hoje.indice : 0, Number(e.target.value))}>
                            {Array.from({ length: hoje.ano - primeiroAno + 1 }, (_, i) => hoje.ano - i).map((a) => (
                              <option key={a}>{a}</option>
                            ))}
                          </select>
                        )}
                        <button className="pill small ghost desk" onClick={irParaHoje}>
                          Hoje
                        </button>
                        <button className="pill link" onClick={() => setDialogo('editar')}>
                          Editar
                        </button>
                      </div>
                    </div>
                    <Grade
                      ano={ano}
                      dias={dias}
                      tipo={atual.tipo}
                      marcas={marcasDe(atual.id)}
                      escolhido={indice}
                      limite={limite}
                      pulso={escolha ? 0 : pulso}
                      onda={viradas > 0}
                      aoEscolher={irPara}
                    />
                    <div className="contas">
                      {notasDo(atual.tipo).map((nota) => {
                        const n = Object.values(marcasDe(atual.id)).filter((x) => x === nota).length;
                        return (
                          <span key={nota}>
                            <i className={`v${nota}`} />
                            <b>{n}</b> {rotuloDaConta(atual.tipo, nota, n)}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                </section>
              </div>
            </>
          )}
        </div>
      </main>

      {atual && (
        <div className="mark">
          <div className="topo-do-dia">
            {setaAnterior}
            <b>
              {semana}, {porExtenso(dia)}
            </b>
            {setaProximo}
            <button className="pill small ghost" onClick={irParaHoje}>
              Hoje
            </button>
          </div>
          {opcoes(atual)}
        </div>
      )}
      <nav className="bar" aria-label="Telas">
        {TELAS.map(({ id, nome, Icone }) => (
          <button key={id} className={tela === id ? 'on' : ''} aria-current={tela === id} onClick={() => verTela(id)}>
            <Icone />
            {nome}
          </button>
        ))}
      </nav>

      <footer className="foot">
        <div className="wrap">
          <button className="pill link" onClick={() => baixarCopia(db, uid).catch(falhou)}>
            Baixar meus dados
          </button>
        </div>
      </footer>

      {dialogo && (
        <DialogoDeTema
          tema={dialogo === 'editar' && atual ? atual : null}
          arquivados={todos.filter((t) => t.arquivado)}
          aoCriar={(novo) => criar([novo])}
          aoRenomear={(nome) => atual && mudar(atual.id, { nome })}
          aoArquivar={() => atual && mudar(atual.id, { arquivado: true })}
          aoRestaurar={(id) => {
            mudar(id, { arquivado: false });
            verTema(id);
          }}
          aoFechar={() => setDialogo(null)}
        />
      )}
    </div>
  );
}

function AbasDoCelular(p: { temas: Tema[]; atual: Tema; aoVer: (id: string) => void; aoCriar: () => void }) {
  const faixa = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const aba = faixa.current?.querySelector<HTMLElement>('.solid');
    if (aba) faixa.current!.scrollTo({ left: aba.offsetLeft - 60, behavior: semMovimento() ? 'auto' : 'smooth' });
  }, [p.atual.id]);
  return (
    <div className="tabsin" ref={faixa}>
      {p.temas.map((t) => (
        <button key={t.id} className={t === p.atual ? 'pill solid' : 'pill ghost'} aria-pressed={t === p.atual} onClick={() => p.aoVer(t.id)}>
          {t.nome}
        </button>
      ))}
      <button className="pill" onClick={p.aoCriar}>
        + Novo tema
      </button>
    </div>
  );
}
