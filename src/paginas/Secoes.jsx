import { useState } from 'react';
import {
  Painel, Campo, CampoBusca, BotoesFormulario, AcoesLinha, EstadoVazio, EtiquetaInstituicao, EtiquetaTipo
} from '../componentes/Comuns.jsx';
import { combinaComBusca, irParaTopo } from '../utilitarios.js';

const FORMULARIO_VAZIO = { id: null, nome: '', tipo: 'bimestral', instituicaoId: '' };

// Tela de seções (anuais ou bimestrais).
function Secoes({ secoes, instituicoes, nomeInstituicao, podeEditar, salvando, salvar, excluir }) {
  const [formulario, setFormulario] = useState(FORMULARIO_VAZIO);
  const [busca, setBusca] = useState('');
  const editando = Boolean(formulario.id);

  const visiveis = secoes.filter((item) => combinaComBusca(busca, item.nome, item.tipo, nomeInstituicao(item.instituicaoId)));

  const enviar = async (evento) => {
    evento.preventDefault();
    const corpo = { nome: formulario.nome, tipo: formulario.tipo };
    // A instituição só é enviada no cadastro: o back-end não deixa trocá-la depois.
    if (!editando) corpo.instituicaoId = Number(formulario.instituicaoId);

    const sucesso = await salvar(
      editando ? `/secoes/${formulario.id}` : '/secoes',
      editando ? 'PUT' : 'POST',
      corpo,
      editando ? 'Seção atualizada!' : 'Seção cadastrada!'
    );
    if (sucesso) setFormulario(FORMULARIO_VAZIO);
  };

  const editar = (item) => {
    setFormulario({ id: item.id, nome: item.nome, tipo: item.tipo, instituicaoId: String(item.instituicaoId) });
    irParaTopo();
  };

  return (
    <section className={`content-grid ${podeEditar ? '' : 'somente-leitura'}`}>
      {podeEditar && (
        <Painel titulo={editando ? 'Editar seção' : 'Nova seção'} descricao="Escolha se a seção será anual ou bimestral.">
          <form className="form-stack" onSubmit={enviar}>
            <Campo rotulo="Nome da seção">
              <input
                required
                minLength="2"
                maxLength="150"
                value={formulario.nome}
                onChange={(evento) => setFormulario({ ...formulario, nome: evento.target.value })}
                placeholder="Nome da seção"
              />
            </Campo>
            <Campo rotulo="Tipo">
              <select value={formulario.tipo} onChange={(evento) => setFormulario({ ...formulario, tipo: evento.target.value })}>
                <option value="bimestral">Bimestral</option>
                <option value="anual">Anual</option>
              </select>
            </Campo>
            <Campo rotulo="Instituição">
              <select
                required
                disabled={editando}
                value={formulario.instituicaoId}
                onChange={(evento) => setFormulario({ ...formulario, instituicaoId: evento.target.value })}
              >
                <option value="">Selecione</option>
                {instituicoes.map((item) => <option key={item.id} value={item.id}>{item.nome}</option>)}
              </select>
            </Campo>
            {editando && <p className="helper-text">A instituição não é alterada durante a edição da seção.</p>}
            <BotoesFormulario salvando={salvando} editando={editando} aoCancelar={() => setFormulario(FORMULARIO_VAZIO)} />
          </form>
        </Painel>
      )}

      <Painel titulo="Seções cadastradas" descricao={`${visiveis.length} registro(s)`}>
        <div className="panel-toolbar">
          <CampoBusca valor={busca} aoMudar={setBusca} placeholder="Pesquisar seção..." />
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Nome</th>
                <th>Tipo</th>
                <th>Instituição</th>
                {podeEditar && <th className="actions-col">Ações</th>}
              </tr>
            </thead>
            <tbody>
              {visiveis.length ? visiveis.map((item) => (
                <tr key={item.id}>
                  <td><strong>{item.nome}</strong></td>
                  <td><EtiquetaTipo tipo={item.tipo} /></td>
                  <td><EtiquetaInstituicao nome={nomeInstituicao(item.instituicaoId)} /></td>
                  {podeEditar && (
                    <td>
                      <AcoesLinha
                        podeEditar
                        aoEditar={() => editar(item)}
                        aoExcluir={() => excluir(`/secoes/${item.id}`, `a seção ${item.nome}`)}
                      />
                    </td>
                  )}
                </tr>
              )) : (
                <tr><td colSpan={podeEditar ? 4 : 3}><EstadoVazio texto="Nenhuma seção encontrada." /></td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Painel>
    </section>
  );
}

export default Secoes;
