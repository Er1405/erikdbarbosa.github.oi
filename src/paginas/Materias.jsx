import { useState } from 'react';
import {
  Painel, Campo, CampoBusca, BotoesFormulario, AcoesLinha, EstadoVazio, EtiquetaInstituicao
} from '../componentes/Comuns.jsx';
import { combinaComBusca, irParaTopo } from '../utilitarios.js';

const FORMULARIO_VAZIO = { id: null, nome: '', instituicaoId: '' };

// Tela de matérias (SESI) e unidades curriculares (SENAI).
function Materias({
  materias, instituicoes, nomeInstituicao, podeEditar, salvando, salvar, excluir, cadastrarUnidadesSenai
}) {
  const [formulario, setFormulario] = useState(FORMULARIO_VAZIO);
  const [busca, setBusca] = useState('');
  const editando = Boolean(formulario.id);

  const visiveis = materias.filter((item) => combinaComBusca(busca, item.nome, nomeInstituicao(item.instituicaoId)));

  const enviar = async (evento) => {
    evento.preventDefault();
    const sucesso = await salvar(
      editando ? `/materias/${formulario.id}` : '/materias',
      editando ? 'PUT' : 'POST',
      { nome: formulario.nome, instituicaoId: Number(formulario.instituicaoId) },
      editando ? 'Matéria atualizada!' : 'Matéria cadastrada!'
    );
    if (sucesso) setFormulario(FORMULARIO_VAZIO);
  };

  const editar = (item) => {
    setFormulario({ id: item.id, nome: item.nome, instituicaoId: String(item.instituicaoId) });
    irParaTopo();
  };

  return (
    <section className={`content-grid ${podeEditar ? '' : 'somente-leitura'}`}>
      {podeEditar && (
        <Painel
          titulo={editando ? 'Editar matéria / unidade' : 'Nova matéria / unidade'}
          descricao="Cada item pertence a uma instituição."
        >
          <form className="form-stack" onSubmit={enviar}>
            <Campo rotulo="Nome">
              <input
                required
                minLength="2"
                maxLength="100"
                value={formulario.nome}
                onChange={(evento) => setFormulario({ ...formulario, nome: evento.target.value })}
                placeholder="Ex.: Matemática ou Banco de Dados"
              />
            </Campo>
            <Campo rotulo="Instituição">
              <select
                required
                value={formulario.instituicaoId}
                onChange={(evento) => setFormulario({ ...formulario, instituicaoId: evento.target.value })}
              >
                <option value="">Selecione</option>
                {instituicoes.map((item) => <option key={item.id} value={item.id}>{item.nome}</option>)}
              </select>
            </Campo>
            <BotoesFormulario salvando={salvando} editando={editando} aoCancelar={() => setFormulario(FORMULARIO_VAZIO)} />
          </form>
        </Painel>
      )}

      <Painel titulo="Matérias e unidades cadastradas" descricao={`${visiveis.length} registro(s)`}>
        <div className="panel-toolbar">
          <CampoBusca valor={busca} aoMudar={setBusca} placeholder="Pesquisar matéria ou unidade..." />
          {/* Atalho: cadastra as 8 unidades do SENAI que ainda faltam (só para quem está logado) */}
          {podeEditar && (
            <button className="button button-soft" type="button" disabled={salvando} onClick={cadastrarUnidadesSenai}>
              ＋ Cadastrar unidades do SENAI
            </button>
          )}
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Nome</th>
                <th>Instituição</th>
                {podeEditar && <th className="actions-col">Ações</th>}
              </tr>
            </thead>
            <tbody>
              {visiveis.length ? visiveis.map((item) => (
                <tr key={item.id}>
                  <td><strong>{item.nome}</strong></td>
                  <td><EtiquetaInstituicao nome={nomeInstituicao(item.instituicaoId)} /></td>
                  {podeEditar && (
                    <td>
                      <AcoesLinha
                        podeEditar
                        aoEditar={() => editar(item)}
                        aoExcluir={() => excluir(`/materias/${item.id}`, `a matéria ${item.nome}`)}
                      />
                    </td>
                  )}
                </tr>
              )) : (
                <tr><td colSpan={podeEditar ? 3 : 2}><EstadoVazio texto="Nenhuma matéria ou unidade encontrada." /></td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Painel>
    </section>
  );
}

export default Materias;
