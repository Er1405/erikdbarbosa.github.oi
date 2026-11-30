import { useState } from 'react';
import { Painel, Campo } from '../componentes/Comuns.jsx';
import CampoImagem from '../componentes/CampoImagem.jsx';
import { urlImagem } from '../api.js';

function iniciais(nome = '') {
  return String(nome)
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((parte) => parte[0].toUpperCase())
    .join('') || 'PE';
}

// Página inicial: apresenta o perfil básico do estudante.
// Os registros da seção "Quem Sou Eu?" ficam exclusivamente dentro da matéria
// à qual cada conteúdo pertence (tela Disciplina.jsx).
function QuemSouEu({ perfil, podeEditar, salvando, salvar }) {
  const [editandoAgora, setEditandoAgora] = useState(false);
  const [formulario, setFormulario] = useState({
    nome: '', subtitulo: '', texto: '', imagemArquivo: null, removerImagem: false
  });

  const mostrarFormulario = podeEditar && (editandoAgora || !perfil);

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

    const sucesso = await salvar('/perfil', 'PUT', corpo, 'Perfil atualizado com sucesso!');
    if (sucesso) setEditandoAgora(false);
  };

  return (
    <div className="perfil-page">
      <section className="perfil-intro">
        <div className="perfil-intro-copy">
          <span className="perfil-kicker"><span className="kicker-line" /> PORTFÓLIO ESCOLAR · SESI + SENAI</span>
          <h2>Seu espaço.<br /><span>Sua trajetória.</span></h2>
          <p>Um lugar para apresentar você e acompanhar sua jornada de aprendizagem.</p>
        </div>
        <div className="perfil-intro-symbol" aria-hidden="true">
          <span className="symbol-ring symbol-ring-one" />
          <span className="symbol-ring symbol-ring-two" />
          <span className="symbol-core">P</span>
          <span className="symbol-caption">PORTFÓLIO</span>
        </div>
      </section>

      {perfil ? (
        <section className="perfil-card">
          <div className="perfil-card-accent" aria-hidden="true" />
          <div className="perfil-avatar-wrap">
            {perfil.imagem ? (
              <img className="perfil-avatar-image" src={urlImagem(perfil.imagem)} alt={`Foto de ${perfil.nome}`} />
            ) : (
              <div className="perfil-avatar-fallback" aria-label={`Iniciais de ${perfil.nome}`}>
                {iniciais(perfil.nome)}
              </div>
            )}
            <span className="perfil-avatar-status" title="Perfil do portfólio" />
          </div>

          <div className="perfil-card-content">
            <span className="perfil-section-label">PERFIL DO ESTUDANTE</span>
            <h3>{perfil.nome}</h3>
            {perfil.subtitulo && <p className="perfil-subtitulo">{perfil.subtitulo}</p>}
            <div className="perfil-description">{perfil.texto}</div>
            {podeEditar && (
              <button type="button" className="button button-accent perfil-edit-button" onClick={abrirEdicao}>
                <span aria-hidden="true">✎</span> Editar perfil
              </button>
            )}
          </div>

          <div className="perfil-card-side" aria-hidden="true">
            <span className="perfil-side-mark">呪</span>
            <span className="perfil-side-caption">JORNADA<br />ACADÊMICA</span>
          </div>
        </section>
      ) : (
        <section className="perfil-empty">
          <div className="perfil-empty-icon" aria-hidden="true">✦</div>
          <div>
            <span className="perfil-section-label">SEU PERFIL</span>
            <h3>Apresente sua trajetória</h3>
            <p>
              {podeEditar
                ? 'Adicione seu nome, uma breve descrição e uma foto para personalizar a página inicial.'
                : 'Este perfil ainda não foi preenchido.'}
            </p>
          </div>
          {podeEditar && !mostrarFormulario && (
            <button type="button" className="button button-primary" onClick={abrirEdicao}>Criar perfil</button>
          )}
        </section>
      )}

      {mostrarFormulario && (
        <Painel
          titulo={perfil ? 'Editar perfil' : 'Criar perfil'}
          descricao="As informações abaixo aparecem na página inicial do portfólio."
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

            <Campo rotulo="Descrição breve (opcional)">
              <input
                maxLength="150"
                value={formulario.subtitulo}
                onChange={(evento) => setFormulario({ ...formulario, subtitulo: evento.target.value })}
                placeholder="Ex.: estudante, curso, turma ou uma frase sobre você"
              />
            </Campo>

            <Campo rotulo="Sobre você">
              <textarea
                required
                rows="6"
                value={formulario.texto}
                onChange={(evento) => setFormulario({ ...formulario, texto: evento.target.value })}
                placeholder="Escreva uma breve apresentação..."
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
                {salvando ? 'Salvando...' : 'Salvar perfil'}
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

      <div className="perfil-note">
        <span aria-hidden="true">✧</span>
        <p>Os trabalhos e as respostas de <strong>“Quem Sou Eu?”</strong> ficam organizados dentro de cada matéria, sem misturar conteúdos de disciplinas diferentes.</p>
      </div>
    </div>
  );
}

export default QuemSouEu;
