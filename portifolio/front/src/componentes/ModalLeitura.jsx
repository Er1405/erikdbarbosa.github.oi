import { useState } from 'react';
import Modal from './Modal.jsx';
import { EtiquetaInstituicao, EtiquetaTipo } from './Comuns.jsx';
import { ehLinkSeguro } from '../utilitarios.js';
import { urlImagem } from '../api.js';

const obterListaImagens = (conteudo) => {
  if (Array.isArray(conteudo.imagens) && conteudo.imagens.length > 0) return conteudo.imagens;
  return conteudo.imagem ? [conteudo.imagem] : [];
};

// Janela para ler a resposta completa de um conteúdo (qualquer pessoa pode abrir).
function ModalLeitura({ conteudo, nomeInstituicao, aoFechar }) {
  const instituicao = nomeInstituicao(conteudo.materia?.instituicaoId ?? conteudo.secao?.instituicaoId);
  const listaImagens = obterListaImagens(conteudo);
  const [imagemAmpliada, setImagemAmpliada] = useState(null);

  return (
    <Modal aoFechar={aoFechar} titulo={conteudo.titulo} larga>
      <div className="modal-topo">
        <div>
          <h2>{conteudo.titulo}</h2>
          <p>{conteudo.materia?.nome} · {conteudo.secao?.nome}</p>
        </div>
        <button type="button" className="modal-fechar" onClick={aoFechar} aria-label="Fechar">×</button>
      </div>

      <div className="leitura-meta">
        <EtiquetaInstituicao nome={instituicao} />
        {conteudo.secao && <EtiquetaTipo tipo={conteudo.secao.tipo} />}
        <span className="type-tag annual">{conteudo.bimestre ? `${conteudo.bimestre.numero}º bimestre` : 'Anual'}</span>
      </div>

      {listaImagens.length === 1 && (
        <img
          className="leitura-imagem"
          src={urlImagem(listaImagens.at(0))}
          alt={`Imagem do conteúdo ${conteudo.titulo}`}
          onClick={() => setImagemAmpliada(urlImagem(listaImagens.at(0)))}
          style={{ cursor: 'zoom-in' }}
        />
      )}

      {listaImagens.length > 1 && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
            gap: '0.75rem',
            margin: '1rem 0'
          }}
        >
          {listaImagens.map((caminho, idx) => {
            const urlCompleta = urlImagem(caminho);
            return (
              <div
                key={`${caminho}-${idx}`}
                style={{
                  borderRadius: '8px',
                  overflow: 'hidden',
                  border: '1px solid #e5e7eb',
                  background: '#f9fafb'
                }}
              >
                <img
                  src={urlCompleta}
                  alt={`Imagem ${idx + 1} do conteúdo ${conteudo.titulo}`}
                  onClick={() => setImagemAmpliada(urlCompleta)}
                  style={{
                    width: '100%',
                    height: '160px',
                    objectFit: 'cover',
                    display: 'block',
                    cursor: 'zoom-in'
                  }}
                />
              </div>
            );
          })}
        </div>
      )}

      {imagemAmpliada && (
        <div
          onClick={() => setImagemAmpliada(null)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.85)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '1.5rem',
            cursor: 'zoom-out'
          }}
        >
          <img
            src={imagemAmpliada}
            alt="Visualização ampliada"
            style={{
              maxWidth: '95vw',
              maxHeight: '90vh',
              borderRadius: '8px',
              boxShadow: '0 10px 30px rgba(0,0,0,0.5)'
            }}
          />
        </div>
      )}

      <div className="leitura-texto">{conteudo.texto}</div>

      {conteudo.evidencia && (
        <p className="leitura-evidencia">
          <strong>Evidência: </strong>
          {ehLinkSeguro(conteudo.evidencia)
            ? <a href={conteudo.evidencia} target="_blank" rel="noopener noreferrer">{conteudo.evidencia}</a>
            : conteudo.evidencia}
        </p>
      )}

      <div className="modal-acoes">
        <button type="button" className="button button-primary" onClick={aoFechar}>Fechar</button>
      </div>
    </Modal>
  );
}

export default ModalLeitura;
