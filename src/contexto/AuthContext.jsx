import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { pedirApi, definirToken, definirAoSessaoInvalida } from '../api.js';

// Guarda o login (token + dados do usuário) e oferece entrar() e sair() para o app inteiro.
const AuthContext = createContext(null);

// O token fica no sessionStorage: some quando a aba é fechada e quando o usuário clica em "Sair".
const CHAVE_SESSAO = 'portfolio_sessao';

// Lê a data de expiração (em milissegundos) que vem dentro do token JWT.
function lerExpiracao(token) {
  try {
    const parte = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(parte)).exp * 1000;
  } catch {
    return 0;
  }
}

// Recupera a sessão salva, se ainda não tiver expirado.
function lerSessaoSalva() {
  try {
    const salva = JSON.parse(sessionStorage.getItem(CHAVE_SESSAO));
    if (salva?.token && lerExpiracao(salva.token) > Date.now()) {
      definirToken(salva.token);
      return salva;
    }
  } catch {
    // sessão corrompida: ignora e limpa abaixo
  }
  sessionStorage.removeItem(CHAVE_SESSAO);
  definirToken(null);
  return null;
}

export function AuthProvider({ children }) {
  const [sessao, setSessao] = useState(lerSessaoSalva); // { token, usuario } ou null
  const [sessaoExpirada, setSessaoExpirada] = useState(false);

  // Sair: apaga o token da sessão.
  const sair = useCallback(() => {
    sessionStorage.removeItem(CHAVE_SESSAO);
    definirToken(null);
    setSessao(null);
  }, []);

  // Sessão expirada: sai e avisa para pedir o login de novo.
  const encerrarPorExpiracao = useCallback(() => {
    sair();
    setSessaoExpirada(true);
  }, [sair]);

  // Quando a API responde 401 com token, a sessão é encerrada.
  useEffect(() => {
    definirAoSessaoInvalida(encerrarPorExpiracao);
  }, [encerrarPorExpiracao]);

  // Encerra sozinho no instante em que o token expira.
  useEffect(() => {
    if (!sessao) return undefined;
    const falta = lerExpiracao(sessao.token) - Date.now();
    const temporizador = window.setTimeout(encerrarPorExpiracao, Math.min(Math.max(falta, 0), 2 ** 31 - 1));
    return () => window.clearTimeout(temporizador);
  }, [sessao, encerrarPorExpiracao]);

  // Ao abrir o site com uma sessão salva, confere com o back-end se ela ainda vale.
  useEffect(() => {
    if (sessao) pedirApi('/auth/me').catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Entrar: envia e-mail e senha, recebe o token e guarda a sessão.
  const entrar = useCallback(async (email, senha) => {
    const resposta = await pedirApi('/auth/login', { method: 'POST', body: { email, senha } });
    const novaSessao = { token: resposta.token, usuario: resposta.usuario };

    sessionStorage.setItem(CHAVE_SESSAO, JSON.stringify(novaSessao));
    definirToken(novaSessao.token);
    setSessao(novaSessao);
    setSessaoExpirada(false);
    return novaSessao.usuario;
  }, []);

  // Cadastro com código: a API valida o código e sempre cria papel 'usuario'.
  const registrar = useCallback(async (nome, email, senha, codigo) => {
    const resposta = await pedirApi('/auth/cadastro', {
      method: 'POST',
      body: { nome, email, senha, codigo }
    });
    const novaSessao = { token: resposta.token, usuario: resposta.usuario };
    sessionStorage.setItem(CHAVE_SESSAO, JSON.stringify(novaSessao));
    definirToken(novaSessao.token);
    setSessao(novaSessao);
    setSessaoExpirada(false);
    return novaSessao.usuario;
  }, []);

  const valor = useMemo(() => ({
    usuario: sessao?.usuario ?? null,
    estaLogado: Boolean(sessao),
    // O botão só aparece para administradores, mas quem decide de verdade é o back-end.
    ehAdmin: sessao?.usuario?.papel === 'admin',
    sessaoExpirada,
    fecharAvisoExpirada: () => setSessaoExpirada(false),
    entrar,
    registrar,
    sair
  }), [sessao, sessaoExpirada, entrar, registrar, sair]);

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}

// Uso nos componentes:  const { estaLogado, usuario, sair } = useAuth();
// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  return useContext(AuthContext);
}
