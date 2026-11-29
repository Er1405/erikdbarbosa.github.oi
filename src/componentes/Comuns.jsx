// Pequenos componentes reutilizados em várias telas.

// Caixa branca com título (usada para formulários e listas)
export function Painel({ titulo, descricao, children }) {
  return (
    <section className="panel">
      <div className="panel-heading">
        <h2>{titulo}</h2>
        <p>{descricao}</p>
      </div>
      {children}
    </section>
  );
}

// Campo de formulário com rótulo
export function Campo({ rotulo, children }) {
  return (
    <label className="field">
      <span>{rotulo}</span>
      {children}
    </label>
  );
}

// Campo de pesquisa das listas
export function CampoBusca({ valor, aoMudar, placeholder = 'Pesquisar...' }) {
  return (
    <div className="search-box">
      <input
        type="search"
        value={valor}
        onChange={(evento) => aoMudar(evento.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
      />
    </div>
  );
}

// Botões "Cadastrar / Salvar alterações" e "Cancelar edição"
export function BotoesFormulario({ salvando, editando, aoCancelar }) {
  return (
    <div className="form-actions">
      <button className="button button-primary" type="submit" disabled={salvando}>
        {salvando ? 'Salvando...' : editando ? 'Salvar alterações' : 'Cadastrar'}
      </button>
      {editando && (
        <button className="button button-quiet" type="button" onClick={aoCancelar}>
          Cancelar edição
        </button>
      )}
    </div>
  );
}

// Botões de cada linha. "Ler" aparece para todos; "Editar" e "Excluir" só para quem está logado.
export function AcoesLinha({ podeEditar, aoLer, aoEditar, aoExcluir }) {
  return (
    <div className="row-actions">
      {aoLer && <button type="button" className="text-action" onClick={aoLer}>Ler</button>}
      {podeEditar && <button type="button" className="text-action" onClick={aoEditar}>Editar</button>}
      {podeEditar && <button type="button" className="text-action danger" onClick={aoExcluir}>Excluir</button>}
    </div>
  );
}

// Mensagem de lista vazia
export function EstadoVazio({ texto }) {
  return (
    <div className="empty-state">
      <span>◌</span>
      {texto}
    </div>
  );
}

// Etiqueta colorida com o nome da instituição
export function EtiquetaInstituicao({ nome }) {
  const classe = String(nome).toUpperCase() === 'SENAI' ? 'senai' : 'sesi';
  return <span className={`institution-tag ${classe}`}>{nome}</span>;
}

// Etiqueta "Anual" ou "Bimestral"
export function EtiquetaTipo({ tipo }) {
  return (
    <span className={`type-tag ${tipo === 'anual' ? 'annual' : 'bimonthly'}`}>
      {tipo === 'anual' ? 'Anual' : 'Bimestral'}
    </span>
  );
}
