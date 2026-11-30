import { iconeDaMateria } from '../constantes.js';
import { EstadoVazio } from '../componentes/Comuns.jsx';

// Página inicial das matérias: um cartão por matéria/unidade, agrupado por instituição.
function Disciplinas({ instituicoes, materias, conteudos, aoAbrir }) {
  const grupos = instituicoes
    .map((inst) => ({ inst, lista: materias.filter((m) => Number(m.instituicaoId) === Number(inst.id)) }))
    .filter((g) => g.lista.length > 0);

  return (
    <div className="disc-home">
      {grupos.length === 0 && <EstadoVazio texto="Nenhuma matéria cadastrada ainda." />}
      {grupos.map(({ inst, lista }) => (
        <section key={inst.id}>
          <h2 className="disc-grupo">{inst.nome}</h2>
          <div className="disc-grid">
            {lista.map((m) => {
              const total = conteudos.filter((c) => Number(c.materiaId) === Number(m.id)).length;
              return (
                <button key={m.id} type="button" className="disc-card" onClick={() => aoAbrir(m.id)}>
                  <span className="disc-icone">{iconeDaMateria(m.nome)}</span>
                  <strong>{m.nome}</strong>
                  <small>{total === 0 ? 'Sem registros ainda' : `${total} registro${total > 1 ? 's' : ''}`}</small>
                  <span className="disc-seta">→</span>
                </button>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}

export default Disciplinas;
