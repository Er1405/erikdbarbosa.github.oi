import { useEffect } from 'react';

// Janela sobre a página (base das janelas de login, confirmação e leitura).
// Fecha com a tecla Esc ou clicando fora da janela.
function Modal({ aoFechar, titulo, larga = false, children }) {
  useEffect(() => {
    const aoPressionar = (evento) => {
      if (evento.key === 'Escape') aoFechar();
    };
    document.addEventListener('keydown', aoPressionar);
    return () => document.removeEventListener('keydown', aoPressionar);
  }, [aoFechar]);

  return (
    <div className="modal-fundo" onMouseDown={(evento) => { if (evento.target === evento.currentTarget) aoFechar(); }}>
      <div className={`modal ${larga ? 'modal-larga' : ''}`} role="dialog" aria-modal="true" aria-label={titulo}>
        {children}
      </div>
    </div>
  );
}

export default Modal;
