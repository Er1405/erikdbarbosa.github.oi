import { useEffect, useRef, useState } from 'react';
import { urlImagem } from '../api.js';
import { TAMANHO_MAXIMO_IMAGEM, FORMATOS_IMAGEM } from '../constantes.js';

const LIMITE_PADRAO = 10;

// Campo para escolher uma ou várias imagens.
// Modo múltiplo (multiplo = true):
//   imagensAtuais : array de caminhos já salvos (ao editar)
//   arquivos      : array de File escolhidos agora
//   aoMudar       : função chamada com { imagensAtuais, arquivos }
//
// Modo único (padrão caso não passe multiplo={true}, usado no Perfil):
//   imagemAtual, arquivo, remover, aoMudar({ arquivo, remover })
function CampoImagem({
  multiplo = false,
  maximo = LIMITE_PADRAO,
  imagensAtuais = [],
  arquivos = [],
  imagemAtual,
  arquivo,
  remover,
  aoMudar
}) {
  const campoArquivo = useRef(null);
  const [erro, setErro] = useState('');
  const [previas, setPrevias] = useState([]);

  // Gera URLs temporárias de pré-visualização para os novos arquivos selecionados
  useEffect(() => {
    const lista = multiplo ? arquivos : (arquivo ? [arquivo] : []);
    const geradas = lista.map((arq) => ({
      arquivo: arq,
      url: URL.createObjectURL(arq)
    }));
    setPrevias(geradas);

    return () => {
      geradas.forEach((item) => URL.revokeObjectURL(item.url));
    };
  }, [multiplo, arquivos, arquivo]);

  const abrirSeletor = () => campoArquivo.current.click();

  // ================= MODO MÚLTIPLO =================
  if (multiplo) {
    const totalAtual = imagensAtuais.length + arquivos.length;
    const vagasRestantes = Math.max(0, maximo - totalAtual);

    const aoEscolherVarias = (evento) => {
      const selecionados = Array.from(evento.target.files || []);
      evento.target.value = '';
      if (selecionados.length === 0) return;

      if (selecionados.length > vagasRestantes) {
        setErro(`Você pode adicionar no máximo ${maximo} imagens (restam ${vagasRestantes}).`);
        return;
      }

      const validos = [];
      for (const item of selecionados) {
        if (!FORMATOS_IMAGEM.includes(item.type)) {
          setErro(`O arquivo "${item.name}" tem formato inválido. Use JPG, PNG ou WEBP.`);
          return;
        }
        if (item.size > TAMANHO_MAXIMO_IMAGEM) {
          setErro(`A imagem "${item.name}" passa de 5 MB.`);
          return;
        }
        validos.push(item);
      }

      setErro('');
      aoMudar({
        imagensAtuais,
        arquivos: [...arquivos, ...validos]
      });
    };

    const removerImagemSalva = (indice) => {
      setErro('');
      const novasSalvas = imagensAtuais.filter((_, idx) => idx !== indice);
      aoMudar({ imagensAtuais: novasSalvas, arquivos });
    };

    const removerArquivoNovo = (indice) => {
      setErro('');
      const novosArquivos = arquivos.filter((_, idx) => idx !== indice);
      aoMudar({ imagensAtuais, arquivos: novosArquivos });
    };

    const limparTodas = () => {
      setErro('');
      aoMudar({ imagensAtuais: [], arquivos: [] });
    };

    return (
      <div className="field">
        <span>Imagens ({totalAtual}/{maximo} - opcional)</span>

        <div className="image-field">
          {totalAtual > 0 && (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(110px, 1fr))',
                gap: '0.75rem',
                width: '100%'
              }}
            >
              {imagensAtuais.map((caminho, idx) => (
                <div
                  key={`salva-${caminho}-${idx}`}
                  style={{ position: 'relative', borderRadius: '8px', overflow: 'hidden', border: '1px solid #ddd' }}
                >
                  <img
                    className="image-preview"
                    src={urlImagem(caminho)}
                    alt={`Imagem salva ${idx + 1}`}
                    style={{ width: '100%', height: '100px', objectFit: 'cover', display: 'block' }}
                  />
                  <button
                    type="button"
                    className="button button-quiet button-small"
                    onClick={() => removerImagemSalva(idx)}
                    style={{
                      position: 'absolute',
                      top: '4px',
                      right: '4px',
                      background: 'rgba(0,0,0,0.7)',
                      color: '#fff',
                      padding: '2px 6px',
                      fontSize: '0.75rem'
                    }}
                    aria-label={`Remover imagem ${idx + 1}`}
                  >
                    ✕
                  </button>
                </div>
              ))}

              {previas.map((item, idx) => (
                <div
                  key={`nova-${item.arquivo.name}-${idx}`}
                  style={{ position: 'relative', borderRadius: '8px', overflow: 'hidden', border: '2px solid #4f46e5' }}
                >
                  <img
                    className="image-preview"
                    src={item.url}
                    alt={`Nova imagem ${idx + 1}`}
                    style={{ width: '100%', height: '100px', objectFit: 'cover', display: 'block' }}
                  />
                  <button
                    type="button"
                    className="button button-quiet button-small"
                    onClick={() => removerArquivoNovo(idx)}
                    style={{
                      position: 'absolute',
                      top: '4px',
                      right: '4px',
                      background: 'rgba(0,0,0,0.7)',
                      color: '#fff',
                      padding: '2px 6px',
                      fontSize: '0.75rem'
                    }}
                    aria-label={`Remover nova imagem ${idx + 1}`}
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="image-buttons">
            {vagasRestantes > 0 && (
              <button type="button" className="button button-soft button-small" onClick={abrirSeletor}>
                {totalAtual > 0 ? 'Adicionar mais imagens' : 'Selecionar imagens'}
              </button>
            )}
            {totalAtual > 0 && (
              <button type="button" className="button button-quiet button-small" onClick={limparTodas}>
                Remover todas
              </button>
            )}
          </div>

          <input
            ref={campoArquivo}
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp"
            className="visually-hidden"
            onChange={aoEscolherVarias}
            aria-label="Selecionar imagens"
          />

          <small className="image-help">JPG, PNG ou WEBP, até 5 MB por foto (máximo de {maximo}).</small>
          {erro && <p className="image-error" role="alert">{erro}</p>}
        </div>
      </div>
    );
  }

  // ================= MODO ÚNICO (COMPATIBILIDADE COM PERFIL) =================
  const urlDaPrevia = previas.at(0)?.url || null;
  const urlMostrada = urlDaPrevia || (!remover ? urlImagem(imagemAtual) : null);

  const aoEscolherUnica = (evento) => {
    const escolhido = evento.target.files?.item(0);
    evento.target.value = '';
    if (!escolhido) return;

    if (!FORMATOS_IMAGEM.includes(escolhido.type)) {
      setErro('Formato não permitido. Use JPG, PNG ou WEBP.');
      return;
    }
    if (escolhido.size > TAMANHO_MAXIMO_IMAGEM) {
      setErro('A imagem é grande demais. O tamanho máximo é 5 MB.');
      return;
    }

    setErro('');
    aoMudar({ arquivo: escolhido, remover: false });
  };

  const removerImagemUnica = () => {
    setErro('');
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
            <button type="button" className="button button-quiet button-small" onClick={removerImagemUnica}>
              Remover imagem
            </button>
          )}
          {remover && imagemAtual && !arquivo && (
            <button type="button" className="button button-quiet button-small" onClick={desfazerRemocao}>
              Desfazer
            </button>
          )}
        </div>

        <input
          ref={campoArquivo}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="visually-hidden"
          onChange={aoEscolherUnica}
          aria-label="Selecionar imagem"
        />

        <small className="image-help">JPG, PNG ou WEBP, até 5 MB.</small>
        {erro && <p className="image-error" role="alert">{erro}</p>}
      </div>
    </div>
  );
}

export default CampoImagem;
