import Modal from './Modal.jsx';
import { EtiquetaInstituicao, EtiquetaTipo } from './Comuns.jsx';
import { ehLinkSeguro } from '../utilitarios.js';
import { urlImagem } from '../api.js';

// Janela para ler a resposta completa de um conteúdo (qualquer pessoa pode abrir).
function ModalLeitura({ conteudo, nomeInstituicao, aoFechar }) {
  const instituicao = nomeInstituicao(conteudo.materia?.instituicaoId ?? conteudo.secao?.instituicaoId);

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

      {conteudo.imagem && (
        <img className="leitura-imagem" src={urlImagem(conteudo.imagem)} alt={`Imagem do conteúdo ${conteudo.titulo}`} />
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
