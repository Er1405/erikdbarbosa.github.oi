import { useState } from 'react';
import Modal from './Modal.jsx';
import { Campo } from './Comuns.jsx';
import CampoImagem from './CampoImagem.jsx';

const listaImagens = (c) => (Array.isArray(c?.imagens) && c.imagens.length ? c.imagens : c?.imagem ? [c.imagem] : []);

// Janela para adicionar/editar um registro. Matéria, categoria e bimestre já vêm definidos
// pela área onde o botão foi clicado, então o conteúdo sempre cai no lugar certo.
function FormularioConteudo({ materia, secao, bimestre, conteudo, salvando, salvar, aoFechar }) {
  const editando = Boolean(conteudo);
  const [f, setF] = useState({
    titulo: conteudo?.titulo || '',
    texto: conteudo?.texto || '',
    evidencia: conteudo?.evidencia || '',
    imagensAtuais: listaImagens(conteudo),
    arquivos: []
  });

  const enviar = async (evento) => {
    evento.preventDefault();
    const corpo = new FormData();
    corpo.append('titulo', f.titulo);
    corpo.append('texto', f.texto);
    corpo.append('evidencia', f.evidencia.trim());
    corpo.append('materiaId', materia.id);
    corpo.append('secaoId', secao.id);
    if (secao.tipo === 'bimestral' && bimestre) corpo.append('bimestreId', bimestre.id);
    f.arquivos.forEach((a) => corpo.append('imagens', a));
    if (editando) {
      if (!f.imagensAtuais.length && !f.arquivos.length) corpo.append('removerImagem', 'true');
      else corpo.append('imagensMantidas', JSON.stringify(f.imagensAtuais));
    }
    const ok = await salvar(
      editando ? `/conteudos/${conteudo.id}` : '/conteudos',
      editando ? 'PUT' : 'POST',
      corpo,
      editando ? 'Registro atualizado!' : 'Registro adicionado!'
    );
    if (ok) aoFechar();
  };

  return (
    <Modal aoFechar={aoFechar} titulo="Registro" larga>
      <div className="modal-topo">
        <div>
          <h2>{editando ? 'Editar registro' : 'Novo registro'}</h2>
          <p>{materia.nome} · {secao.nome}{bimestre ? ` · ${bimestre.numero}º bimestre` : ' · Reflexão anual'}</p>
        </div>
        <button type="button" className="modal-fechar" onClick={aoFechar} aria-label="Fechar">×</button>
      </div>
      <form className="form-stack" onSubmit={enviar}>
        <Campo rotulo="Título">
          <input required minLength="2" maxLength="150" value={f.titulo} onChange={(e) => setF({ ...f, titulo: e.target.value })} />
        </Campo>
        <Campo rotulo="Texto">
          <textarea required rows="6" value={f.texto} onChange={(e) => setF({ ...f, texto: e.target.value })} />
        </Campo>
        <Campo rotulo="Link de documento ou evidência (opcional)">
          <input maxLength="255" value={f.evidencia} placeholder="https://..." onChange={(e) => setF({ ...f, evidencia: e.target.value })} />
        </Campo>
        <CampoImagem
          multiplo maximo={10}
          imagensAtuais={f.imagensAtuais} arquivos={f.arquivos}
          aoMudar={({ imagensAtuais, arquivos }) => setF({ ...f, imagensAtuais, arquivos })}
        />
        <div className="modal-acoes">
          <button type="button" className="button button-quiet" onClick={aoFechar}>Cancelar</button>
          <button type="submit" className="button button-primary" disabled={salvando}>{salvando ? 'Salvando...' : 'Salvar'}</button>
        </div>
      </form>
    </Modal>
  );
}

export default FormularioConteudo;
