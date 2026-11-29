import { useState } from 'react';
import { Painel, Campo, CampoBusca, BotoesFormulario, AcoesLinha, EstadoVazio, EtiquetaInstituicao } from '../componentes/Comuns.jsx';
import CampoImagem from '../componentes/CampoImagem.jsx';
import { urlImagem } from '../api.js';
import { combinaComBusca, idInstituicaoDoConteudo, irParaTopo } from '../utilitarios.js';

// imagemAtual = imagem já salva (ao editar); imagemArquivo = imagem nova escolhida; removerImagem = pedido de remoção
const FORMULARIO_VAZIO = {
  id: null, titulo: '', texto: '', evidencia: '', materiaId: '', secaoId: '', bimestreId: '',
  imagemAtual: null, imagemArquivo: null, removerImagem: false
};

// Tela de conteúdos (respostas das atividades, em texto).
// Visitante lê; quem está logado também cadastra, edita e exclui.
// "materias" e "secoes" chegam COMPLETAS (sem filtro), porque o formulário precisa
// escolher a seção da mesma instituição da matéria selecionada.
function Conteudos({
  conteudos, materias, secoes, bimestres, nomeInstituicao, podeEditar, salvando, salvar, excluir, aoLer
}) {
  const [formulario, setFormulario] = useState(FORMULARIO_VAZIO);
  const [busca, setBusca] = useState('');
  const editando = Boolean(formulario.id);

  const visiveis = conteudos.filter((item) => combinaComBusca(
    busca, item.titulo, item.texto, item.materia?.nome, item.secao?.nome, nomeInstituicao(idInstituicaoDoConteudo(item))
  ));

  // Matéria escolhida -> só mostramos as seções da MESMA instituição dela.
  const materiaEscolhida = materias.find((item) => Number(item.id) === Number(formulario.materiaId));
  const secoesDaMateria = materiaEscolhida
    ? secoes.filter((item) => Number(item.instituicaoId) === Number(materiaEscolhida.instituicaoId))
    : [];

  // O campo de bimestre só aparece quando a seção escolhida é bimestral.
  const secaoEscolhida = secoes.find((item) => Number(item.id) === Number(formulario.secaoId));
  const secaoBimestral = secaoEscolhida?.tipo === 'bimestral';

  const enviar = async (evento) => {
    evento.preventDefault();
    if (!secaoEscolhida) return; // o formulário já exige a seleção da seção

    // O formulário é enviado como FormData porque pode levar um arquivo (a imagem).
    const corpo = new FormData();
    corpo.append('titulo', formulario.titulo);
    corpo.append('texto', formulario.texto);
    corpo.append('evidencia', formulario.evidencia.trim());
    corpo.append('materiaId', formulario.materiaId);
    corpo.append('secaoId', formulario.secaoId);
    // Seção anual não tem bimestre: o campo nem é enviado (o back-end salva como vazio).
    if (secaoBimestral) corpo.append('bimestreId', formulario.bimestreId);
    if (formulario.imagemArquivo) corpo.append('imagem', formulario.imagemArquivo);
    if (formulario.removerImagem) corpo.append('removerImagem', 'true');

    const sucesso = await salvar(
      editando ? `/conteudos/${formulario.id}` : '/conteudos',
      editando ? 'PUT' : 'POST',
      corpo,
      editando ? 'Conteúdo atualizado!' : 'Conteúdo cadastrado!'
    );
    if (sucesso) setFormulario(FORMULARIO_VAZIO);
  };

  const editar = (item) => {
    setFormulario({
      id: item.id,
      titulo: item.titulo || '',
      texto: item.texto || '',
      evidencia: item.evidencia || '',
      materiaId: String(item.materiaId),
      secaoId: String(item.secaoId),
      bimestreId: item.bimestreId ? String(item.bimestreId) : '',
      imagemAtual: item.imagem || null,
      imagemArquivo: null,
      removerImagem: false
    });
    irParaTopo();
  };

  return (
    <section className={`content-grid ${podeEditar ? '' : 'somente-leitura'}`}>
      {podeEditar && (
        <Painel titulo={editando ? 'Editar conteúdo' : 'Novo conteúdo'} descricao="Registre a resposta da atividade em texto.">
          <form className="form-stack" onSubmit={enviar}>
            <Campo rotulo="Título">
              <input
                required
                minLength="2"
                maxLength="150"
                value={formulario.titulo}
                onChange={(evento) => setFormulario({ ...formulario, titulo: evento.target.value })}
                placeholder="Título da atividade"
              />
            </Campo>

            <Campo rotulo="Matéria / unidade">
              <select
                required
                value={formulario.materiaId}
                // ao trocar de matéria, limpamos seção e bimestre (podem ser de outra instituição)
                onChange={(evento) => setFormulario({ ...formulario, materiaId: evento.target.value, secaoId: '', bimestreId: '' })}
              >
                <option value="">Selecione</option>
                {materias.map((item) => (
                  <option key={item.id} value={item.id}>{item.nome} — {nomeInstituicao(item.instituicaoId)}</option>
                ))}
              </select>
            </Campo>

            <Campo rotulo="Seção">
              <select
                required
                disabled={!formulario.materiaId}
                value={formulario.secaoId}
                onChange={(evento) => setFormulario({ ...formulario, secaoId: evento.target.value, bimestreId: '' })}
              >
                <option value="">Selecione</option>
                {secoesDaMateria.map((item) => (
                  <option key={item.id} value={item.id}>{item.nome} ({item.tipo === 'anual' ? 'Anual' : 'Bimestral'})</option>
                ))}
              </select>
            </Campo>

            {secaoBimestral && (
              <Campo rotulo="Bimestre">
                <select
                  required
                  value={formulario.bimestreId}
                  onChange={(evento) => setFormulario({ ...formulario, bimestreId: evento.target.value })}
                >
                  <option value="">Selecione</option>
                  {bimestres.map((item) => <option key={item.id} value={item.id}>{item.numero}º bimestre</option>)}
                </select>
              </Campo>
            )}
            {secaoBimestral && bimestres.length === 0 && (
              <p className="helper-text">Nenhum bimestre cadastrado. No terminal do back-end, rode: npm run seed</p>
            )}
            {secaoEscolhida?.tipo === 'anual' && (
              <p className="helper-text helper-success">Esta seção é anual. O bimestre será salvo como vazio (null).</p>
            )}

            <Campo rotulo="Resposta / texto">
              <textarea
                required
                rows="6"
                value={formulario.texto}
                onChange={(evento) => setFormulario({ ...formulario, texto: evento.target.value })}
                placeholder="Digite aqui a resposta da atividade..."
              />
            </Campo>

            <Campo rotulo="Evidência (opcional)">
              <input
                maxLength="255"
                value={formulario.evidencia}
                onChange={(evento) => setFormulario({ ...formulario, evidencia: evento.target.value })}
                placeholder="Link ou descrição (opcional)"
              />
            </Campo>

            <CampoImagem
              imagemAtual={formulario.imagemAtual}
              arquivo={formulario.imagemArquivo}
              remover={formulario.removerImagem}
              aoMudar={({ arquivo, remover }) => setFormulario({ ...formulario, imagemArquivo: arquivo, removerImagem: remover })}
            />

            <BotoesFormulario salvando={salvando} editando={editando} aoCancelar={() => setFormulario(FORMULARIO_VAZIO)} />
          </form>
        </Painel>
      )}

      <Painel titulo="Conteúdos cadastrados" descricao={`${visiveis.length} registro(s)`}>
        <div className="panel-toolbar">
          <CampoBusca valor={busca} aoMudar={setBusca} placeholder="Pesquisar por título, texto, matéria..." />
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Conteúdo</th>
                <th>Matéria</th>
                <th>Seção / período</th>
                <th className="actions-col">Ações</th>
              </tr>
            </thead>
            <tbody>
              {visiveis.length ? visiveis.map((item) => (
                <tr key={item.id}>
                  <td>
                    <div className="cell-with-thumb">
                      {item.imagem && <img className="thumb" src={urlImagem(item.imagem)} alt="" loading="lazy" />}
                      <div>
                        <strong>{item.titulo}</strong>
                        <small className="subline">{item.texto?.slice(0, 95)}{item.texto?.length > 95 ? '…' : ''}</small>
                      </div>
                    </div>
                  </td>
                  <td>
                    {item.materia?.nome || '—'}
                    <small className="subline"><EtiquetaInstituicao nome={nomeInstituicao(idInstituicaoDoConteudo(item))} /></small>
                  </td>
                  <td>
                    {item.secao?.nome || '—'}
                    <small className="subline">{item.bimestre ? `${item.bimestre.numero}º bimestre` : 'Anual'}</small>
                  </td>
                  <td>
                    <AcoesLinha
                      podeEditar={podeEditar}
                      aoLer={() => aoLer(item)}
                      aoEditar={() => editar(item)}
                      aoExcluir={() => excluir(`/conteudos/${item.id}`, `o conteúdo ${item.titulo}`)}
                    />
                  </td>
                </tr>
              )) : (
                <tr><td colSpan="4"><EstadoVazio texto="Nenhum conteúdo encontrado." /></td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Painel>
    </section>
  );
}

export default Conteudos;
