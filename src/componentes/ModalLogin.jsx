import { useState } from 'react';
import Modal from './Modal.jsx';
import { Campo } from './Comuns.jsx';
import { useAuth } from '../contexto/AuthContext.jsx';

// Uma única janela permite entrar ou criar conta com um código de autorização.
function ModalLogin({ aviso, aoFechar, aoEntrar }) {
  const { entrar, registrar } = useAuth();
  const [modo, setModo] = useState('login');
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [codigo, setCodigo] = useState('');
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);

  const enviar = async (evento) => {
    evento.preventDefault();
    setErro('');
    setEnviando(true);
    try {
      const usuario = modo === 'login'
        ? await entrar(email, senha)
        : await registrar(nome, email, senha, codigo);
      aoEntrar(usuario);
    } catch (falha) {
      setErro(falha.message);
      setEnviando(false);
    }
  };

  const mudarModo = (novoModo) => {
    setModo(novoModo);
    setErro('');
  };

  return (
    <Modal aoFechar={aoFechar} titulo={modo === 'login' ? 'Entrar' : 'Criar conta'}>
      <div className="modal-topo">
        <div>
          <span className="modal-kicker">PORTFÓLIO ESCOLAR</span>
          <h2>{modo === 'login' ? 'Bem-vindo de volta' : 'Criar uma conta'}</h2>
          <p>{modo === 'login' ? 'Entre para editar o portfólio.' : 'O cadastro precisa de um código de autorização.'}</p>
        </div>
        <button type="button" className="modal-fechar" onClick={aoFechar} aria-label="Fechar">×</button>
      </div>

      <div className="auth-tabs" role="tablist" aria-label="Acesso">
        <button type="button" className={modo === 'login' ? 'active' : ''} onClick={() => mudarModo('login')}>Entrar</button>
        <button type="button" className={modo === 'cadastro' ? 'active' : ''} onClick={() => mudarModo('cadastro')}>Criar conta</button>
      </div>

      {aviso && <div className="modal-aviso" role="alert">{aviso}</div>}

      <form className="form-stack" onSubmit={enviar}>
        {modo === 'cadastro' && (
          <Campo rotulo="Nome completo">
            <input required minLength="2" maxLength="100" autoComplete="name" value={nome} onChange={(evento) => setNome(evento.target.value)} placeholder="Seu nome" />
          </Campo>
        )}

        <Campo rotulo="E-mail">
          <input type="email" required autoComplete="username" value={email} onChange={(evento) => setEmail(evento.target.value)} placeholder="seu@email.com" />
        </Campo>

        <Campo rotulo="Senha">
          <div className="senha-linha">
            <input type={mostrarSenha ? 'text' : 'password'} required minLength="8" autoComplete={modo === 'login' ? 'current-password' : 'new-password'} value={senha} onChange={(evento) => setSenha(evento.target.value)} placeholder={modo === 'login' ? 'Sua senha' : 'Mínimo de 8 caracteres'} />
            <button type="button" onClick={() => setMostrarSenha(!mostrarSenha)}>{mostrarSenha ? 'Ocultar' : 'Mostrar'}</button>
          </div>
        </Campo>

        {modo === 'cadastro' && (
          <Campo rotulo="Código de autorização">
            <input required type="password" autoComplete="off" value={codigo} onChange={(evento) => setCodigo(evento.target.value)} placeholder="Digite o código fornecido" />
            <small className="field-help">Peça o código à pessoa responsável pelo portfólio.</small>
          </Campo>
        )}

        {erro && <div className="modal-erro" role="alert">{erro}</div>}

        <div className="modal-acoes">
          <button type="button" className="button button-quiet" onClick={aoFechar}>Cancelar</button>
          <button type="submit" className="button button-primary" disabled={enviando}>
            {enviando ? 'Aguarde...' : modo === 'login' ? 'Entrar' : 'Criar conta'}
          </button>
        </div>
      </form>
      {modo === 'cadastro' && <p className="auth-notice">Contas criadas por este formulário recebem acesso comum. O código não concede privilégios de administrador.</p>}
    </Modal>
  );
}

export default ModalLogin;
