import { useRef, useState } from 'react';
import { urlImagem } from '../api.js';
import { TAMANHO_MAXIMO_IMAGEM, FORMATOS_IMAGEM } from '../constantes.js';

// Campo para escolher uma imagem do computador ou da galeria do celular.
//   imagemAtual : caminho da imagem que já está salva (ao editar), ou null
//   arquivo     : imagem escolhida agora (ainda não enviada), ou null
//   remover     : true quando o usuário pediu para remover a imagem atual
//   aoMudar     : função chamada com { arquivo, remover } sempre que algo muda
function CampoImagem({ imagemAtual, arquivo, remover, aoMudar }) {
  const campoArquivo = useRef(null);
  const [erro, setErro] = useState('');
  const [previa, setPrevia] = useState(null); // { arquivo, url }: pré-visualização antes de salvar

  // O que aparece na tela: a imagem nova (pré-visualização) ou, se não houver, a que já estava salva.
  const urlDaPrevia = previa && previa.arquivo === arquivo ? previa.url : null;
  const urlMostrada = urlDaPrevia || (!remover ? urlImagem(imagemAtual) : null);

  // Abre o seletor de arquivos do computador/celular
  const abrirSeletor = () => campoArquivo.current.click();

  const aoEscolher = (evento) => {
    const escolhido = evento.target.files?.[0];
    evento.target.value = ''; // permite escolher o mesmo arquivo de novo depois
    if (!escolhido) return;

    // Confere o formato e o tamanho (o back-end também confere)
    if (!FORMATOS_IMAGEM.includes(escolhido.type)) {
      setErro('Formato não permitido. Use JPG, PNG ou WEBP.');
      return;
    }
    if (escolhido.size > TAMANHO_MAXIMO_IMAGEM) {
      setErro('A imagem é grande demais. O tamanho máximo é 5 MB.');
      return;
    }

    setErro('');
    const leitor = new FileReader();
    leitor.onload = () => setPrevia({ arquivo: escolhido, url: leitor.result });
    leitor.readAsDataURL(escolhido);
    aoMudar({ arquivo: escolhido, remover: false });
  };

  const removerImagem = () => {
    setErro('');
    // Se havia só uma imagem nova (ainda não salva), basta descartá-la.
    // Se havia uma imagem salva, avisamos o back-end para removê-la ao salvar.
    aoMudar({ arquivo: null, remover: Boolean(imagemAtual) });
  };

  const desfazerRemocao = () => aoMudar({ arquivo, remover: false });

  return (
    <div className="field">
      <span>Imagem (opcional)</span>

      <div className="image-field">
        {urlMostrada && (
          <img className="image-preview" src={urlMostrada} alt="Pré-visualização da imagem" />
        )}

        {remover && imagemAtual && !arquivo && (
          <p className="helper-text">A imagem atual será removida quando você salvar.</p>
        )}

        <div className="image-buttons">
          <button type="button" className="button button-soft button-small" onClick={abrirSeletor}>
            {urlMostrada ? 'Trocar imagem' : 'Adicionar imagem'}
          </button>
          {urlMostrada && (
            <button type="button" className="button button-quiet button-small" onClick={removerImagem}>
              Remover imagem
            </button>
          )}
          {remover && imagemAtual && !arquivo && (
            <button type="button" className="button button-quiet button-small" onClick={desfazerRemocao}>
              Desfazer
            </button>
          )}
        </div>

        {/* O seletor de arquivos fica escondido; o botão acima o abre */}
        <input
          ref={campoArquivo}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="visually-hidden"
          onChange={aoEscolher}
          aria-label="Selecionar imagem"
        />

        <small className="image-help">JPG, PNG ou WEBP, até 5 MB.</small>
        {erro && <p className="image-error" role="alert">{erro}</p>}
      </div>
    </div>
  );
}

export default CampoImagem;
