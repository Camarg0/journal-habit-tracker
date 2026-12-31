import { onAuthStateChanged, type User } from 'firebase/auth';
import { useEffect, useState } from 'react';
import { firebase } from './lib/firebase';
import { Capa, Entrada } from './telas/Capa';
import { Diario } from './telas/Diario';

export function App() {
  // undefined: ainda não sabemos se há alguém conectado.
  const [usuario, setUsuario] = useState<User | null | undefined>(undefined);
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => (firebase ? onAuthStateChanged(firebase.auth, setUsuario) : undefined), []);

  if (!firebase) {
    return (
      <Capa>
        <p>Falta ligar este diário ao Firebase. O passo a passo está no README do projeto.</p>
      </Capa>
    );
  }
  if (usuario === undefined) return <Capa />;
  if (usuario === null) return <Entrada auth={firebase.auth} />;
  return (
    <Diario
      key={`${usuario.uid}/${tentativa}`}
      firebase={firebase}
      usuario={usuario}
      aoTentarDeNovo={() => setTentativa((n) => n + 1)}
    />
  );
}
