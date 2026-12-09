
import { doc, setDoc, serverTimestamp } from "firebase/firestore";
import { db } from "../config/firebase";
import { ETAPAS_INICIAIS, TABELAS_APOIO_INICIAIS } from "../config/seedData";

export async function rodarSeedInicial() {
  for (const etapa of ETAPAS_INICIAIS) {
    await setDoc(
      doc(db, "config_etapas", etapa.id),
      { ...etapa, atualizadoEm: serverTimestamp() },
      { merge: true }
    );
  }

  for (const [chave, itens] of Object.entries(TABELAS_APOIO_INICIAIS)) {
    await setDoc(
      doc(db, "config_tabelas_apoio", chave),
      { chave, itens, atualizadoEm: serverTimestamp() },
      { merge: true }
    );
  }
}
