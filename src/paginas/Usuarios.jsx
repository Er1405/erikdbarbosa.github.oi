import { useCallback, useEffect, useState } from 'react';
import { pedirApi } from '../api.js';
import { Painel, Campo, CampoBusca, BotoesFormulario, EstadoVazio } from '../componentes/Comuns.jsx';
import { combinaComBusca, formatarData, irParaTopo } from '../utilitarios.js';

const FORMULARIO_VAZIO = { id: null, nome: '', email: '', senha: '', papel: 'usuario' };

// Tela "Gerenciar usuários": só administradores chegam aqui (o menu esconde para os outros
// e o back-end responde 403 a quem não é administrador).
function Usuarios({ usuarioLogado, salvando, salvar, excluir, mostrarAviso }) {
  const [usuarios, setUsuarios] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [formulario, setFormulario] = useState(FORMULARIO_VAZIO);
  const [busca, setBusca] = useState('');
  const editando = Boolean(formulario.id);
  const editandoAMimMesmo = editando && formulario.id === usuarioLogado.id;

  const visiveis = usuarios.filter((item) => combinaComBusca(busca, item.nome, item.email, item.papel));

  // Busca a lista de novo (usada depois de cadastrar, editar ou excluir)
  const carregarUsuarios = useCallback(async () => {
    try {
      setUsuarios(await pedirApi('/usuarios'));
    } catch (erro) {
      mostrarAviso(erro.message, 'error');
    }
  }, [mostrarAviso]);

  // Primeira carga, quando a tela abre (só funciona para administradores)
  useEffect(() => {
    pedirApi('/usuarios')
      .then(setUsuarios)
      .catch((erro) => mostrarAviso(erro.message, 'error'))
      .finally(() => setCarregando(false));
  }, [mostrarAviso]);

  const enviar = async (evento) => {
    evento.preventDefault();

    // Na edição o e-mail não muda; a senha só vai se foi digitada
    const corpo = editando
      ? { nome: formulario.nome, papel: formulario.papel, ...(formulario.senha ? { senha: formulario.senha } : {}) }
      : { nome: formulario.nome, email: formulario.email, senha: formulario.senha, papel: formulario.papel };

    const sucesso = await salvar(
      editando ? `/usuarios/${formulario.id}` : '/usuarios',
      editando ? 'PUT' : 'POST',
      corpo,
      editando ? 'Usuário atualizado!' : 'Usuário cadastrado!'
    );

    if (sucesso) {
      setFormulario(FORMULARIO_VAZIO);
      await carregarUsuarios();
    }
  };

  const editar = (item) => {
    setFormulario({ id: item.id, nome: item.nome, email: item.email, senha: '', papel: item.papel });
    irParaTopo();
  };

  const apagar = async (item) => {
    const apagou = await excluir(`/usuarios/${item.id}`, `o usuário ${item.nome}`);
    if (apagou) await carregarUsuarios();
  };

  return (
    <section className="content-grid">
      <Painel
        titulo={editando ? 'Editar usuário' : 'Cadastrar usuário'}
        descricao="A senha é guardada de forma criptografada. Ela nunca aparece depois de salva."
      >
        <form className="form-stack" onSubmit={enviar}>
          <Campo rotulo="Nome">
            <input
              required
              minLength="2"
              maxLength="100"
              value={formulario.nome}
              onChange={(evento) => setFormulario({ ...formulario, nome: evento.target.value })}
              placeholder="Nome da pessoa"
            />
          </Campo>

          <Campo rotulo="E-mail">
            <input
              type="email"
              required
              disabled={editando}
              maxLength="150"
              autoComplete="off"
              value={formulario.email}
              onChange={(evento) => setFormulario({ ...formulario, email: evento.target.value })}
              placeholder="pessoa@escola.com"
            />
          </Campo>

          <Campo rotulo={editando ? 'Nova senha (deixe em branco para manter a atual)' : 'Senha (mínimo 8 caracteres)'}>
            <input
              type="password"
              required={!editando}
              minLength="8"
              maxLength="72"
              autoComplete="new-password"
              value={formulario.senha}
              onChange={(evento) => setFormulario({ ...formulario, senha: evento.target.value })}
              placeholder={editando ? 'Opcional' : 'Senha de acesso'}
            />
          </Campo>

          <Campo rotulo="Tipo de acesso">
            <select
              disabled={editandoAMimMesmo}
              value={formulario.papel}
              onChange={(evento) => setFormulario({ ...formulario, papel: evento.target.value })}
            >
              <option value="usuario">Usuário (edita o portfólio)</option>
              <option value="admin">Administrador (também gerencia usuários)</option>
            </select>
          </Campo>
          {editandoAMimMesmo && <p className="helper-text">Você não pode mudar o seu próprio tipo de acesso.</p>}

          <BotoesFormulario salvando={salvando} editando={editando} aoCancelar={() => setFormulario(FORMULARIO_VAZIO)} />
        </form>
      </Painel>

      <Painel titulo="Usuários cadastrados" descricao={`${visiveis.length} registro(s)`}>
        <div className="panel-toolbar">
          <CampoBusca valor={busca} aoMudar={setBusca} placeholder="Pesquisar usuário..." />
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Nome</th>
                <th>E-mail</th>
                <th>Acesso</th>
                <th>Criado em</th>
                <th className="actions-col">Ações</th>
              </tr>
            </thead>
            <tbody>
              {carregando ? (
                <tr><td colSpan="5"><EstadoVazio texto="Carregando usuários..." /></td></tr>
              ) : visiveis.length ? visiveis.map((item) => (
                <tr key={item.id}>
                  <td><strong>{item.nome}</strong>{item.id === usuarioLogado.id && <small className="subline">Você</small>}</td>
                  <td>{item.email}</td>
                  <td>
                    <span className={`role-tag ${item.papel === 'admin' ? 'role-admin' : 'role-user'}`}>
                      {item.papel === 'admin' ? 'Administrador' : 'Usuário'}
                    </span>
                  </td>
                  <td>{formatarData(item.createdAt)}</td>
                  <td>
                    <div className="row-actions">
                      <button type="button" className="text-action" onClick={() => editar(item)}>Editar</button>
                      {item.id !== usuarioLogado.id && (
                        <button type="button" className="text-action danger" onClick={() => apagar(item)}>Excluir</button>
                      )}
                    </div>
                  </td>
                </tr>
              )) : (
                <tr><td colSpan="5"><EstadoVazio texto="Nenhum usuário encontrado." /></td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Painel>
    </section>
  );
}

export default Usuarios;
