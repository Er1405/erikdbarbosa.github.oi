import { useState } from 'react';
import { Painel, Campo, CampoBusca, BotoesFormulario, AcoesLinha, EstadoVazio } from '../componentes/Comuns.jsx';
import { combinaComBusca, irParaTopo } from '../utilitarios.js';

const FORMULARIO_VAZIO = { id: null, nome: '' };

// Tela de instituições. Visitante só consulta; quem está logado também cadastra, edita e exclui.
function Instituicoes({ instituicoes, podeEditar, salvando, salvar, excluir }) {
  const [formulario, setFormulario] = useState(FORMULARIO_VAZIO);
  const [busca, setBusca] = useState('');
  const editando = Boolean(formulario.id);

  const visiveis = instituicoes.filter((item) => combinaComBusca(busca, item.nome));

  const enviar = async (evento) => {
    evento.preventDefault();
    const sucesso = await salvar(
      editando ? `/instituicoes/${formulario.id}` : '/instituicoes',
      editando ? 'PUT' : 'POST',
      { nome: formulario.nome },
      editando ? 'Instituição atualizada!' : 'Instituição cadastrada!'
    );
    if (sucesso) setFormulario(FORMULARIO_VAZIO);
  };

  const editar = (item) => {
    setFormulario({ id: item.id, nome: item.nome });
    irParaTopo();
  };

  return (
    <section className={`content-grid ${podeEditar ? '' : 'somente-leitura'}`}>
      {/* O formulário só existe para quem está logado */}
      {podeEditar && (
        <Painel
          titulo={editando ? 'Editar instituição' : 'Nova instituição'}
          descricao="Cadastre as instituições que organizam o portfólio."
        >
          <form className="form-stack" onSubmit={enviar}>
            <Campo rotulo="Nome da instituição">
              <input
                required
                minLength="2"
                maxLength="100"
                value={formulario.nome}
                onChange={(evento) => setFormulario({ ...formulario, nome: evento.target.value })}
                placeholder="Ex.: SESI ou SENAI"
              />
            </Campo>
            <BotoesFormulario salvando={salvando} editando={editando} aoCancelar={() => setFormulario(FORMULARIO_VAZIO)} />
          </form>
        </Painel>
      )}

      <Painel titulo="Instituições cadastradas" descricao={`${visiveis.length} registro(s)`}>
        <div className="panel-toolbar">
          <CampoBusca valor={busca} aoMudar={setBusca} placeholder="Pesquisar instituição..." />
        </div>
        <div className="record-list">
          {visiveis.length ? visiveis.map((item) => (
            <div className="record-row" key={item.id}>
              <div className="record-avatar">{item.nome.slice(0, 1).toUpperCase()}</div>
              <div className="record-main">
                <strong>{item.nome}</strong><br />
                <small>ID {item.id}</small>
              </div>
              <AcoesLinha
                podeEditar={podeEditar}
                aoEditar={() => editar(item)}
                aoExcluir={() => excluir(`/instituicoes/${item.id}`, `a instituição ${item.nome}`)}
              />
            </div>
          )) : <EstadoVazio texto="Nenhuma instituição encontrada." />}
        </div>
      </Painel>
    </section>
  );
}

export default Instituicoes;
