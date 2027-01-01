# Diário

Um diário pessoal com um quadradinho por dia. Cada tema (qualidade do dia, trabalho, academia...) tem uma página com o ano inteiro, e no fim do dia você pinta o quadradinho.

- **Como foi**: incrível, bom, normal, ruim ou péssimo, em cinco cores.
- **Fiz ou não fiz**: verde quando fez, vazio quando não.
- **Caderno do dia**: uma anotação por linha, com check. A página vira sozinha, dá para escrever até 7 dias à frente e os dias anteriores ficam guardados.
- **Anotações gerais**: ficam até você concluir, e então vão para "Concluídas", separadas por dia.
- Saudação e paisagem pelo horário de Brasília, frase do dia, modo claro e escuro, e chuva.
- Funciona no computador e na tela de início do celular.

Feito com TypeScript, React, Vite e Firebase. Roda de graça no GitHub Pages e no plano Spark do Firebase.

## Faça o seu

O código é aberto, mas os registros não: cada pessoa usa o próprio Firebase.

1. Copie este repositório. Se mudar o nome, troque `base` em `vite.config.ts`.
2. Crie um projeto no [Firebase](https://console.firebase.google.com), no plano Spark, com um banco Firestore em modo de produção.
3. Em Authentication, ative o login com Google e inclua `seu-usuario.github.io` nos domínios autorizados.
4. Em Firestore, Regras, cole o conteúdo de [`firestore.rules`](firestore.rules) e publique.
5. Registre um app da Web e copie o bloco `firebaseConfig`. No GitHub, em Settings, Secrets and variables, Actions, Variables, crie `VITE_FIREBASE_CONFIG` com o bloco inteiro.
6. No GitHub, em Settings, Pages, escolha "GitHub Actions" como origem. Cada envio para `main` publica o site.
7. Entre no site. Ele mostra um código: crie no Firestore a coleção `donos` com um documento vazio que tenha esse código como ID.

## Segurança

A configuração web do Firebase [não é segredo](https://firebase.google.com/docs/projects/api-keys) e vai junto com o site publicado. Quem protege os dados são as regras do Firestore, que só liberam a pasta da própria conta e só para quem está em `donos`. Essa lista só pode ser mudada no console. Nunca coloque uma chave de conta de serviço neste repositório.

## Rodar no computador

Precisa de Node 24 ou mais novo.

```sh
npm install
cp .env.example .env   # e cole a sua configuração
npm run dev
```

Para experimentar sem um projeto real, use os emuladores (precisa de Java 25): `npm run emuladores` em um terminal e `npm run dev:emuladores` em outro.

| Comando | O que faz |
| --- | --- |
| `npm test` | Testa datas, anotações, frases e configuração |
| `npm run test:regras` | Testa as regras do Firestore no emulador |
| `npm run build` | Confere os tipos e gera o site em `dist/` |

## Dados

- `usuarios/{uid}/temas/{temaId}`: `nome`, `tipo` (`como-foi` ou `feito`), `ordem`, `arquivado`, `desde`
- `usuarios/{uid}/temas/{temaId}/anos/{ano}`: `dias`, um mapa como `{ "07-14": 5 }`

- `usuarios/{uid}/anotacoes/{id}`: `texto`, `dia` (`"2027-01-05"`), `ordem`, `feitaEm` (milissegundos ou `null`) e `levadaPara`, se foi trazida para outro dia
- `usuarios/{uid}/gerais/{id}`: `texto`, `ordem`, `feitaEm`

As notas são 1 bom (ou "fiz"), 2 normal, 3 ruim, 4 péssimo e 5 incrível.
