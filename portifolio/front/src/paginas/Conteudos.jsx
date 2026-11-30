
import { useState } from 'react';

import {
  Painel,
  Campo,
  CampoBusca,
  BotoesFormulario,
  AcoesLinha,
  EstadoVazio
} from '../componentes/Comuns.jsx';

import CampoImagem from '../componentes/CampoImagem.jsx';
import { urlImagem } from '../api.js';

import {
  combinaComBusca,
  idInstituicaoDoConteudo,
  irParaTopo
} from '../utilitarios.js';

const FORMULARIO_VAZIO = {
  id: null,
  titulo: '',
  texto: '',
  evidencia: '',
  materiaId: '',
  secaoId: '',
  bimestreId: '',
  imagensAtuais: [],
  imagensArquivos: []
};

// Organiza a lista de imagens de cada conteúdo.
const obterListaImagens = (item) => {
  if (Array.isArray(item.imagens) && item.imagens.length > 0) {
    return item.imagens;
  }

  return item.imagem ? [item.imagem] : [];
};

function Conteudos({
  conteudos,
  materias,
  secoes,
  bimestres,
  nomeInstituicao,
  podeEditar,
  salvando,
  salvar,
  excluir,
  aoLer
}) {
  const [formulario, setFormulario] = useState(FORMULARIO_VAZIO);
  const [busca, setBusca] = useState('');

  const editando = Boolean(formulario.id);

  // Filtra os conteúdos pela pesquisa.
  const visiveis = conteudos.filter((item) =>
    combinaComBusca(
      busca,
      item.titulo,
      item.texto,
      item.materia?.nome,
      item.secao?.nome,
      nomeInstituicao(idInstituicaoDoConteudo(item))
    )
  );

  // Encontra a matéria selecionada.
  const materiaEscolhida = materias.find(
    (item) => Number(item.id) === Number(formulario.materiaId)
  );

  // Mostra somente as seções da instituição da matéria.
  const secoesDaMateria = materiaEscolhida
    ? secoes.filter(
        (item) =>
          Number(item.instituicaoId) === Number(materiaEscolhida.instituicaoId) &&
          !String(item.nome || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().startsWith('quem sou eu')
      )
    : [];

  const secaoEscolhida = secoes.find(
    (item) => Number(item.id) === Number(formulario.secaoId)
  );

  const secaoBimestral = secaoEscolhida?.tipo === 'bimestral';

  // Envia o formulário para o back-end.
  const enviar = async (evento) => {
    evento.preventDefault();

    if (!secaoEscolhida) return;

    const corpo = new FormData();

    corpo.append('titulo', formulario.titulo);
    corpo.append('texto', formulario.texto);
    corpo.append('evidencia', formulario.evidencia.trim());
    corpo.append('materiaId', formulario.materiaId);
    corpo.append('secaoId', formulario.secaoId);

    if (secaoBimestral) {
      corpo.append('bimestreId', formulario.bimestreId);
    }

    formulario.imagensArquivos.forEach((arquivo) => {
      corpo.append('imagens', arquivo);
    });

    // Controla as imagens durante a edição.
    if (editando) {
      if (
        formulario.imagensAtuais.length === 0 &&
        formulario.imagensArquivos.length === 0
      ) {
        corpo.append('removerImagem', 'true');
      } else {
        corpo.append(
          'imagensMantidas',
          JSON.stringify(formulario.imagensAtuais)
        );
      }
    }

    const rota = editando
      ? '/conteudos/' + formulario.id
      : '/conteudos';

    const metodo = editando ? 'PUT' : 'POST';

    const mensagemSucesso = editando
      ? 'Conteúdo atualizado!'
      : 'Conteúdo cadastrado!';

    const sucesso = await salvar(
      rota,
      metodo,
      corpo,
      mensagemSucesso
    );

    if (sucesso) {
      setFormulario(FORMULARIO_VAZIO);
    }
  };

  // Carrega os dados de um conteúdo para edição.
  const editar = (item) => {
    setFormulario({
      id: item.id,
      titulo: item.titulo || '',
      texto: item.texto || '',
      evidencia: item.evidencia || '',
      materiaId: String(item.materiaId),
      secaoId: String(item.secaoId),
      bimestreId: item.bimestreId
        ? String(item.bimestreId)
        : '',
      imagensAtuais: obterListaImagens(item),
      imagensArquivos: []
    });

    irParaTopo();
  };

  return (
    <section
      className={
        podeEditar
          ? 'content-grid'
          : 'content-grid somente-leitura'
      }
    >
      {podeEditar && (
        <Painel
          titulo={editando ? 'Editar conteúdo' : 'Novo conteúdo'}
          descricao="Registre atividades gerais. A seção “Quem Sou Eu?” é organizada diretamente dentro da matéria correspondente."
        >
          <form className="form-stack" onSubmit={enviar}>
            <Campo rotulo="Título">
              <input
                required
                minLength="2"
                maxLength="150"
                value={formulario.titulo}
                onChange={(evento) =>
                  setFormulario({
                    ...formulario,
                    titulo: evento.target.value
                  })
                }
                placeholder="Título da atividade"
              />
            </Campo>

            <Campo rotulo="Matéria / unidade">
              <select
                required
                value={formulario.materiaId}
                onChange={(evento) =>
                  setFormulario({
                    ...formulario,
                    materiaId: evento.target.value,
                    secaoId: '',
                    bimestreId: ''
                  })
                }
              >
                <option value="">Selecione</option>

                {materias.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.nome} — {nomeInstituicao(item.instituicaoId)}
                  </option>
                ))}
              </select>
            </Campo>

            <Campo rotulo="Seção">
              <select
                required
                disabled={!formulario.materiaId}
                value={formulario.secaoId}
                onChange={(evento) =>
                  setFormulario({
                    ...formulario,
                    secaoId: evento.target.value,
                    bimestreId: ''
                  })
                }
              >
                <option value="">Selecione</option>

                {secoesDaMateria.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.nome} (
                    {item.tipo === 'anual' ? 'Anual' : 'Bimestral'}
                    )
                  </option>
                ))}
              </select>
            </Campo>

            {secaoBimestral && (
              <Campo rotulo="Bimestre">
                <select
                  required
                  value={formulario.bimestreId}
                  onChange={(evento) =>
                    setFormulario({
                      ...formulario,
                      bimestreId: evento.target.value
                    })
                  }
                >
                  <option value="">Selecione</option>

                  {bimestres.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.numero}º bimestre
                    </option>
                  ))}
                </select>
              </Campo>
            )}

            {secaoBimestral && bimestres.length === 0 && (
              <p className="helper-text">
                Nenhum bimestre cadastrado. No terminal do
                back-end, rode: npm run seed
              </p>
            )}

            {secaoEscolhida?.tipo === 'anual' && (
              <p className="helper-text helper-success">
                Esta seção é anual. O bimestre será salvo como vazio (null).
              </p>
            )}

            <Campo rotulo="Resposta / texto">
              <textarea
                required
                rows="6"
                value={formulario.texto}
                onChange={(evento) =>
                  setFormulario({
                    ...formulario,
                    texto: evento.target.value
                  })
                }
                placeholder="Digite aqui a resposta da atividade..."
              />
            </Campo>

            <Campo rotulo="Evidência (opcional)">
              <input
                maxLength="255"
                value={formulario.evidencia}
                onChange={(evento) =>
                  setFormulario({
                    ...formulario,
                    evidencia: evento.target.value
                  })
                }
                placeholder="Link ou descrição (opcional)"
              />
            </Campo>

            <CampoImagem
              multiplo
              maximo={10}
              imagensAtuais={formulario.imagensAtuais}
              arquivos={formulario.imagensArquivos}
              aoMudar={({ imagensAtuais, arquivos }) =>
                setFormulario({
                  ...formulario,
                  imagensAtuais,
                  imagensArquivos: arquivos
                })
              }
            />

            <BotoesFormulario
              salvando={salvando}
              editando={editando}
              aoCancelar={() =>
                setFormulario(FORMULARIO_VAZIO)
              }
            />
          </form>
        </Painel>
      )}

      <Painel
        titulo="Conteúdos cadastrados"
        descricao={visiveis.length + ' registro(s)'}
      >
        <div className="panel-toolbar">
          <CampoBusca
            valor={busca}
            aoMudar={setBusca}
            placeholder="Pesquisar por título, texto, matéria..."
          />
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
              {visiveis.length === 0 ? (
                <EstadoVazio
                  colunas={4}
                  texto="Nenhum conteúdo encontrado."
                />
              ) : (
                visiveis.map((item) => {
                  const listaImagens = obterListaImagens(item);
                  const extras = listaImagens.length - 4;

                  return (
                    <tr key={item.id}>
                      <td>
                        <div style={{ maxWidth: '480px' }}>
                          <strong>{item.titulo}</strong>

                          <p
                            className="table-snippet"
                            style={{
                              display: '-webkit-box',
                              WebkitLineClamp: 3,
                              WebkitBoxOrient: 'vertical',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              marginTop: '0.25rem'
                            }}
                          >
                            {item.texto}
                          </p>

                          {listaImagens.length > 0 && (
                            <div
                              style={{
                                display: 'flex',
                                gap: '0.4rem',
                                marginTop: '0.5rem',
                                flexWrap: 'wrap'
                              }}
                            >
                              {listaImagens.slice(0, 4).map(
                                (caminho, idx) => (
                                  <img
                                    key={caminho + '-' + idx}
                                    src={urlImagem(caminho)}
                                    alt=""
                                    style={{
                                      width: '44px',
                                      height: '44px',
                                      objectFit: 'cover',
                                      borderRadius: '6px',
                                      border: '1px solid #ddd'
                                    }}
                                  />
                                )
                              )}

                              {extras > 0 && (
                                <span
                                  style={{
                                    width: '44px',
                                    height: '44px',
                                    borderRadius: '6px',
                                    background: '#f3f4f6',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    fontSize: '0.8rem',
                                    fontWeight: 'bold',
                                    color: '#374151'
                                  }}
                                >
                                  {'+' + extras}
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      </td>

                      <td>{item.materia?.nome || '—'}</td>

                      <td>
                        {item.secao?.nome || '—'}
                        {item.bimestre?.numero
                          ? ` — ${item.bimestre.numero}º bimestre`
                          : ''}
                      </td>

                      <td>
                        <AcoesLinha
                          podeEditar={podeEditar}
                          aoLer={() => aoLer(item)}
                          aoEditar={() => editar(item)}
                          aoExcluir={() =>
                            excluir(
                              '/conteudos/' + item.id,
                              'Conteúdo excluído!'
                            )
                          }
                        />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Painel>
    </section>
  );
}

export default Conteudos;
