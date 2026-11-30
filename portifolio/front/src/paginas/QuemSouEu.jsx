import { useState } from 'react';
import { Painel, Campo, EtiquetaInstituicao } from '../componentes/Comuns.jsx';
import CampoImagem from '../componentes/CampoImagem.jsx';
import { urlImagem } from '../api.js';
import { normalizar, resumir, idInstituicaoDoConteudo } from '../utilitarios.js';

// Primeira página do site. Mostra a apresentação pessoal (texto + imagem) que vem do banco de dados
// e, abaixo, as respostas já cadastradas na seção "Quem Sou Eu?" de cada matéria.
// Qualquer pessoa vê. Só quem está logado vê o formulário para editar.
function QuemSouEu({ perfil, conteudos, nomeInstituicao, podeEditar, salvando, salvar, aoLer, irParaPagina }) {
  const [editandoAgora, setEditandoAgora] = useState(false);
  const [formulario, setFormulario] = useState({
    nome: '', subtitulo: '', texto: '', imagemArquivo: null, removerImagem: false
  });

  // Sem apresentação cadastrada, quem está logado já vê o formulário aberto.
  const mostrarFormulario = podeEditar && (editandoAgora || !perfil);

  // Respostas das seções chamadas "Quem Sou Eu?" (de qualquer instituição)
  const respostas = conteudos.filter((item) => normalizar(item.secao?.nome) === 'quem sou eu?');

  const abrirEdicao = () => {
    setFormulario({
      nome: perfil?.nome || '',
      subtitulo: perfil?.subtitulo || '',
      texto: perfil?.texto || '',
      imagemArquivo: null,
      removerImagem: false
    });
    setEditandoAgora(true);
  };

  const enviar = async (evento) => {
    evento.preventDefault();

    const corpo = new FormData();
    corpo.append('nome', formulario.nome);
    corpo.append('subtitulo', formulario.subtitulo);
    corpo.append('texto', formulario.texto);
    if (formulario.imagemArquivo) corpo.append('imagem', formulario.imagemArquivo);
    if (formulario.removerImagem) corpo.append('removerImagem', 'true');

    const sucesso = await salvar('/perfil', 'PUT', corpo, 'Apresentação salva!');
    if (sucesso) setEditandoAgora(false);
  };

  return (
    <div className="quem-page">
      {/* ----- Destaque: título, apresentação e imagem ----- */}
      <section className="quem-hero">
        <div className="quem-hero-texto">
          <span className="quem-kicker">PORTFÓLIO ESCOLAR</span>
          <h2 className="quem-titulo">Quem Sou Eu?</h2>

          {perfil ? (
            <>
              <p className="quem-nome">{perfil.nome}</p>
              {perfil.subtitulo && <p className="quem-subtitulo">{perfil.subtitulo}</p>}
              <div className="quem-texto">{perfil.texto}</div>
            </>
          ) : (
            <p className="quem-vazio">
              {podeEditar
                ? 'A apresentação ainda não foi preenchida. Use o formulário abaixo para escrever sobre você.'
                : 'A apresentação ainda não foi preenchida.'}
            </p>
          )}

          {podeEditar && perfil && !mostrarFormulario && (
            <button type="button" className="button button-accent" onClick={abrirEdicao}>
              Editar apresentação
            </button>
          )}
        </div>

        {perfil?.imagem && (
          <div className="quem-foto">
            <img src={urlImagem(perfil.imagem)} alt={`Foto de ${perfil.nome}`} />
          </div>
        )}
      </section>

      {/* ----- Formulário (somente para quem está logado) ----- */}
      {mostrarFormulario && (
        <Painel
          titulo={perfil ? 'Editar apresentação' : 'Preencher apresentação'}
          descricao="Este texto e esta imagem aparecem na primeira página do site, para qualquer visitante."
        >
          <form className="form-stack" onSubmit={enviar}>
            <Campo rotulo="Nome">
              <input
                required
                minLength="2"
                maxLength="100"
                value={formulario.nome}
                onChange={(evento) => setFormulario({ ...formulario, nome: evento.target.value })}
                placeholder="Seu nome"
              />
            </Campo>

            <Campo rotulo="Subtítulo (opcional)">
              <input
                maxLength="150"
                value={formulario.subtitulo}
                onChange={(evento) => setFormulario({ ...formulario, subtitulo: evento.target.value })}
                placeholder="Uma frase curta sobre você"
              />
            </Campo>

            <Campo rotulo="Apresentação">
              <textarea
                required
                rows="8"
                value={formulario.texto}
                onChange={(evento) => setFormulario({ ...formulario, texto: evento.target.value })}
                placeholder="Escreva aqui a sua apresentação..."
              />
            </Campo>

            <CampoImagem
              imagemAtual={perfil?.imagem || null}
              arquivo={formulario.imagemArquivo}
              remover={formulario.removerImagem}
              aoMudar={({ arquivo, remover }) => setFormulario({ ...formulario, imagemArquivo: arquivo, removerImagem: remover })}
            />

            <div className="form-actions">
              <button className="button button-primary" type="submit" disabled={salvando}>
                {salvando ? 'Salvando...' : 'Salvar apresentação'}
              </button>
              {perfil && (
                <button className="button button-quiet" type="button" onClick={() => setEditandoAgora(false)}>
                  Cancelar
                </button>
              )}
            </div>
          </form>
        </Painel>
      )}

      {/* ----- Respostas da seção "Quem Sou Eu?" já cadastradas nas matérias ----- */}
      {(respostas.length > 0 || podeEditar) && (
        <section className="quem-respostas">
          <h3>Respostas da seção “Quem Sou Eu?”</h3>

          {respostas.length > 0 ? (
            <div className="answer-grid">
              {respostas.map((item) => (
                <article className="answer-card" key={item.id}>
                  {item.imagem && <img className="answer-image" src={urlImagem(item.imagem)} alt="" loading="lazy" />}
                  <div className="answer-body">
                    <EtiquetaInstituicao nome={nomeInstituicao(idInstituicaoDoConteudo(item))} />
                    <h4>{item.titulo}</h4>
                    <small>{item.materia?.nome}</small>
                    <p>{resumir(item.texto)}</p>
                    <button type="button" className="text-action" onClick={() => aoLer(item)}>Ler resposta completa</button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <p className="helper-text">
              Ainda não há respostas nesta seção. Cadastre em{' '}
              <button type="button" className="link-button" onClick={() => irParaPagina('conteudos')}>Conteúdos</button>,
              escolhendo uma matéria e a seção “Quem Sou Eu?”.
            </p>
          )}
        </section>
      )}
    </div>
  );
}

export default QuemSouEu;
