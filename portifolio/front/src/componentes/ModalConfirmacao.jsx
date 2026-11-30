import Modal from './Modal.jsx';

// Janela de confirmação (por exemplo, antes de excluir). Substitui o window.confirm.
function ModalConfirmacao({ titulo, mensagem, textoConfirmar = 'Confirmar', perigo = false, aoResponder }) {
  return (
    <Modal aoFechar={() => aoResponder(false)} titulo={titulo}>
      <div className={`modal-icone ${perigo ? 'perigo' : 'aviso'}`}>{perigo ? '🗑' : '!'}</div>
      <h2>{titulo}</h2>
      <p style={{ color: 'var(--texto-suave)', marginTop: 6 }}>{mensagem}</p>
      <div className="modal-acoes">
        <button type="button" className="button button-quiet" autoFocus onClick={() => aoResponder(false)}>
          Cancelar
        </button>
        <button
          type="button"
          className={`button ${perigo ? 'button-danger' : 'button-primary'}`}
          onClick={() => aoResponder(true)}
        >
          {textoConfirmar}
        </button>
      </div>
    </Modal>
  );
}

export default ModalConfirmacao;
