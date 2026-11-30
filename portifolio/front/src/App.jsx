import { useCallback, useEffect, useState } from 'react';
import { pedirApi } from './api.js';
import { UNIDADES_SENAI, PAGINAS, PAGINAS_SEM_FILTRO } from './constantes.js';
import { normalizar, idInstituicaoDoConteudo } from './utilitarios.js';
import { useAuth } from './contexto/AuthContext.jsx';
import MenuLateral from './componentes/MenuLateral.jsx';
import Cabecalho from './componentes/Cabecalho.jsx';
import ModalLogin from './componentes/ModalLogin.jsx';
import ModalConfirmacao from './componentes/ModalConfirmacao.jsx';
import ModalLeitura from './componentes/ModalLeitura.jsx';
import QuemSouEu from './paginas/QuemSouEu.jsx';
import Instituicoes from './paginas/Instituicoes.jsx';
import Materias from './paginas/Materias.jsx';
import Secoes from './paginas/Secoes.jsx';
import Conteudos from './paginas/Conteudos.jsx';
import Usuarios from './paginas/Usuarios.jsx';
import Disciplinas from './paginas/Disciplinas.jsx';
import Disciplina from './paginas/Disciplina.jsx';

const DADOS_VAZIOS = { instituicoes: [], materias: [], secoes: [], conteudos: [], bimestres: [], perfil: null };

// Busca tudo no back-end e devolve os dados. As consultas (GET) são públicas: funcionam sem login.
async function buscarDados() {
  const [instituicoes, materias, secoes, conteudos, bimestres, perfil] = await Promise.all([
    pedirApi('/instituicoes'),
    pedirApi('/materias'),
    pedirApi('/secoes'),
    pedirApi('/conteudos'),
    pedirApi('/bimestres'),
    pedirApi('/perfil') // apresentação da página "Quem Sou Eu?" (null se ainda não foi preenchida)
  ]);
  return { instituicoes, materias, secoes, conteudos, bimestres, perfil };
}

// Componente principal: guarda os dados vindos do back-end, o menu, o filtro por instituição,
// o login e as funções de salvar/excluir que as telas usam.
function App() {
  const { usuario, estaLogado, ehAdmin, sessaoExpirada, fecharAvisoExpirada, sair } = useAuth();

  const [dados, setDados] = useState(DADOS_VAZIOS);
  // A primeira página do site é sempre "Quem Sou Eu?"
  const lerHash = () => {
    const m = window.location.hash.match(/^#\/materia\/(\d+)$/);
    return m ? Number(m[1]) : null;
  };
  const [materiaAtiva, setMateriaAtiva] = useState(lerHash);
  const [paginaEscolhida, setPaginaEscolhida] = useState(() => (lerHash() ? 'materia' : 'quemSouEu'));
  const [filtroInstituicao, setFiltroInstituicao] = useState('todas');
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erroConexao, setErroConexao] = useState('');
  const [aviso, setAviso] = useState(null); // mensagem de sucesso/erro no canto da tela
  const [menuAberto, setMenuAberto] = useState(false);
  const [loginAberto, setLoginAberto] = useState(false);
  const [confirmacao, setConfirmacao] = useState(null); // janela "Deseja excluir?"
  const [conteudoLido, setConteudoLido] = useState(null); // conteúdo aberto para leitura

  const mostrarAviso = useCallback((mensagem, tipo = 'success') => {
    setAviso({ mensagem, tipo, chave: Date.now() });
  }, []);

  // Busca os dados e atualiza a tela. Usada depois de salvar/excluir e no botão "↻".
  // "mostrarErro" = false é usado depois de salvar/excluir (lá o aviso de erro já é mostrado).
  const carregarDados = useCallback(async (mostrarErro = true) => {
    try {
      setDados(await buscarDados());
      setErroConexao('');
    } catch (erro) {
      setErroConexao(erro.message);
      if (mostrarErro) mostrarAviso(erro.message, 'error');
    } finally {
      setCarregando(false);
    }
  }, [mostrarAviso]);

  // Primeira carga, quando a página abre.
  useEffect(() => {
    buscarDados()
      .then((novosDados) => {
        setDados(novosDados);
        setErroConexao('');
      })
      .catch((erro) => {
        setErroConexao(erro.message);
        mostrarAviso(erro.message, 'error');
      })
      .finally(() => setCarregando(false));
  }, [mostrarAviso]);

  // Se o back-end estiver desligado, tenta reconectar sozinho a cada 5 segundos.
  // Assim, quando você ligar o back-end, a página se recupera sem precisar recarregar.
  useEffect(() => {
    if (!erroConexao) return undefined;
    const temporizador = window.setInterval(() => carregarDados(false), 5000);
    return () => window.clearInterval(temporizador);
  }, [erroConexao, carregarDados]);

  // Botão "↻": mostra o carregando e busca tudo de novo.
  const atualizar = () => {
    setCarregando(true);
    carregarDados();
  };

  // O aviso some sozinho depois de alguns segundos.
  useEffect(() => {
    if (!aviso) return undefined;
    const temporizador = window.setTimeout(() => setAviso(null), 4200);
    return () => window.clearTimeout(temporizador);
  }, [aviso]);

  // ----- Filtro por instituição (SESI / SENAI) -----
  const naInstituicaoFiltrada = (idInstituicao) =>
    filtroInstituicao === 'todas' || Number(idInstituicao) === Number(filtroInstituicao);

  const instituicoesVisiveis = dados.instituicoes.filter((item) => naInstituicaoFiltrada(item.id));
  const materiasFiltradas = dados.materias.filter((item) => naInstituicaoFiltrada(item.instituicaoId));
  const secoesFiltradas = dados.secoes.filter((item) => naInstituicaoFiltrada(item.instituicaoId));

  // Conteúdos da instituição escolhida, dos mais recentes para os mais antigos
  const conteudosFiltrados = dados.conteudos
    .filter((item) => naInstituicaoFiltrada(idInstituicaoDoConteudo(item)))
    .sort((a, b) => new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0));

  const nomeInstituicao = (id) =>
    dados.instituicoes.find((item) => Number(item.id) === Number(id))?.nome || 'Instituição não encontrada';

  // ----- Confirmação (janela bonita no lugar do window.confirm) -----
  // Uso:  const ok = await confirmar({ titulo, mensagem })
  const confirmar = (opcoes) => new Promise((resolver) => setConfirmacao({ ...opcoes, resolver }));

  const responderConfirmacao = (resposta) => {
    confirmacao.resolver(resposta);
    setConfirmacao(null);
  };

  // ----- Salvar (POST/PUT) e excluir (DELETE): exigem login -----
  // Devolve true se deu certo e false se o back-end recusou (a tela usa isso para limpar o formulário).
  const salvar = async (caminho, metodo, corpo, mensagemSucesso) => {
    if (!estaLogado) {
      setLoginAberto(true);
      return false;
    }
    setSalvando(true);
    try {
      await pedirApi(caminho, { method: metodo, body: corpo });
      await carregarDados(false);
      mostrarAviso(mensagemSucesso);
      return true;
    } catch (erro) {
      mostrarAviso(erro.message, 'error');
      return false;
    } finally {
      setSalvando(false);
    }
  };

  const excluir = async (caminho, rotulo) => {
    if (!estaLogado) {
      setLoginAberto(true);
      return false;
    }
    const confirmou = await confirmar({
      titulo: 'Excluir registro',
      mensagem: `Deseja realmente excluir ${rotulo}? Esta ação não pode ser desfeita.`,
      textoConfirmar: 'Excluir',
      perigo: true
    });
    if (!confirmou) return false;

    try {
      await pedirApi(caminho, { method: 'DELETE' });
      await carregarDados(false);
      mostrarAviso('Registro excluído com sucesso!');
      return true;
    } catch (erro) {
      mostrarAviso(erro.message, 'error');
      return false;
    }
  };

  // ----- Atalho: cadastrar as unidades do SENAI que ainda faltam -----
  // Consulta o banco ANTES, acha o SENAI pelo nome (sem ID fixo) e cadastra só as que não existem.
  const cadastrarUnidadesSenai = async () => {
    setSalvando(true);
    try {
      const instituicoesNoBanco = await pedirApi('/instituicoes');
      const senai = instituicoesNoBanco.find((item) => normalizar(item.nome) === 'senai');

      if (!senai) {
        mostrarAviso('Cadastre a instituição SENAI primeiro.', 'error');
        setPaginaEscolhida('instituicoes');
        return;
      }

      const materiasNoBanco = await pedirApi('/materias');
      const jaExistem = new Set(
        materiasNoBanco
          .filter((item) => Number(item.instituicaoId) === Number(senai.id))
          .map((item) => normalizar(item.nome))
      );
      const faltando = UNIDADES_SENAI.filter((nome) => !jaExistem.has(normalizar(nome)));

      if (faltando.length === 0) {
        mostrarAviso('As oito unidades curriculares já estão cadastradas.');
        return;
      }

      const erros = [];
      for (const nome of faltando) {
        try {
          await pedirApi('/materias', { method: 'POST', body: { nome, instituicaoId: Number(senai.id) } });
        } catch (erro) {
          erros.push(`${nome}: ${erro.message}`);
        }
      }

      if (erros.length) mostrarAviso(`Alguns itens não foram cadastrados: ${erros.join(' | ')}`, 'error');
      else mostrarAviso(`${faltando.length} unidade(s) do SENAI cadastrada(s)!`);
    } catch (erro) {
      mostrarAviso(erro.message, 'error');
    } finally {
      await carregarDados(false);
      setSalvando(false);
    }
  };

  // ----- Login e logout -----
  const aoEntrar = (usuarioLogado) => {
    setLoginAberto(false);
    mostrarAviso(`Bem-vindo(a), ${usuarioLogado.nome}!`);
  };

  const fecharLogin = () => {
    setLoginAberto(false);
    fecharAvisoExpirada();
  };

  const sairDaConta = () => {
    sair();
    mostrarAviso('Você saiu da conta.');
  };

  // Voltar/avançar do navegador e links diretos (#/materia/ID)
  useEffect(() => {
    const aoMudarHash = () => {
      const id = lerHash();
      setMateriaAtiva(id);
      setPaginaEscolhida((atual) => (id ? 'materia' : atual === 'materia' ? 'disciplinas' : atual));
    };
    window.addEventListener('hashchange', aoMudarHash);
    return () => window.removeEventListener('hashchange', aoMudarHash);
  }, []);

  const abrirMateria = (id) => {
    window.location.hash = `/materia/${id}`;
    setMateriaAtiva(id);
    setPaginaEscolhida('materia');
    setMenuAberto(false);
    window.scrollTo({ top: 0 });
  };

  const escolherPagina = (chave) => {
    if (window.location.hash) history.replaceState(null, '', window.location.pathname);
    setPaginaEscolhida(chave);
    setMenuAberto(false);
  };

  // A tela de usuários só existe para administradores (quem sai da conta volta para "Quem Sou Eu?")
  const pagina = paginaEscolhida === 'usuarios' && !ehAdmin ? 'quemSouEu' : paginaEscolhida;
  const materiaDaPagina = dados.materias.find((m) => Number(m.id) === Number(materiaAtiva));
  const instituicaoDaMateria = dados.instituicoes.find((i) => Number(i.id) === Number(materiaDaPagina?.instituicaoId));
  const infoPagina = pagina === 'materia'
    ? { titulo: materiaDaPagina ? `${instituicaoDaMateria?.nome || ''} · Matéria` : 'Matéria', subtitulo: '' }
    : PAGINAS[pagina];

  return (
    <div className="app-shell">
      <MenuLateral
        instituicoes={dados.instituicoes}
        materias={dados.materias}
        materiaAtiva={pagina === 'materia' ? Number(materiaAtiva) : null}
        aoAbrirMateria={abrirMateria}
        pagina={pagina}
        aoEscolher={escolherPagina}
        aberto={menuAberto}
        aoFechar={() => setMenuAberto(false)}
        estaLogado={estaLogado}
        ehAdmin={ehAdmin}
      />

      <main className="main-area">
        <Cabecalho
          titulo={infoPagina.titulo}
          subtitulo={infoPagina.subtitulo}
          instituicoes={dados.instituicoes}
          filtro={filtroInstituicao}
          aoMudarFiltro={setFiltroInstituicao}
          mostrarFiltro={!PAGINAS_SEM_FILTRO.includes(pagina) && pagina !== 'materia' && pagina !== 'disciplinas'}
          erroConexao={erroConexao}
          aoAtualizar={atualizar}
          usuario={usuario}
          estaLogado={estaLogado}
          ehAdmin={ehAdmin}
          aoEntrar={() => setLoginAberto(true)}
          aoSair={sairDaConta}
          aoAbrirMenu={() => setMenuAberto(true)}
        />

        <div className="page-body">
          {erroConexao && (
            <div className="alert alert-error" role="alert">
              <strong>Não foi possível carregar os dados.</strong>
              <span>{erroConexao}</span>
              <span>
                Em outro terminal, entre na pasta <code>back-end</code> e rode <code>npm run dev</code>.
                Se ele fechar sozinho, leia a mensagem de erro que aparece lá (MySQL desligado, senha do
                <code>.env</code> errada ou <code>JWT_SECRET</code> vazio). A página tenta reconectar a cada 5 segundos.
              </span>
              <div>
                <button type="button" className="button button-quiet button-small" onClick={atualizar}>
                  Tentar novamente
                </button>
              </div>
            </div>
          )}

          {carregando ? (
            <div className="loading-card"><div className="spinner" />Carregando dados do portfólio...</div>
          ) : (
            <>
              {pagina === 'quemSouEu' && (
                <QuemSouEu
                  perfil={dados.perfil}
                  conteudos={dados.conteudos}
                  nomeInstituicao={nomeInstituicao}
                  podeEditar={estaLogado}
                  salvando={salvando}
                  salvar={salvar}
                  aoLer={setConteudoLido}
                  irParaPagina={escolherPagina}
                />
              )}
              {pagina === 'disciplinas' && (
                <Disciplinas
                  instituicoes={dados.instituicoes}
                  materias={dados.materias}
                  conteudos={dados.conteudos}
                  aoAbrir={abrirMateria}
                  podeEditar={estaLogado}
                  irParaPagina={escolherPagina}
                />
              )}
              {pagina === 'materia' && (materiaDaPagina ? (
                <Disciplina
                  key={materiaDaPagina.id}
                  materia={materiaDaPagina}
                  instituicao={instituicaoDaMateria}
                  secoes={dados.secoes}
                  bimestres={dados.bimestres}
                  conteudos={dados.conteudos}
                  podeEditar={estaLogado}
                  salvando={salvando}
                  salvar={salvar}
                  excluir={excluir}
                  aoLer={setConteudoLido}
                  irParaPagina={escolherPagina}
                />
              ) : (
                <div className="empty-state"><span>◌</span>Matéria não encontrada.</div>
              ))}
              {pagina === 'instituicoes' && (
                <Instituicoes
                  instituicoes={instituicoesVisiveis}
                  podeEditar={estaLogado}
                  salvando={salvando}
                  salvar={salvar}
                  excluir={excluir}
                />
              )}
              {pagina === 'materias' && (
                <Materias
                  materias={materiasFiltradas}
                  instituicoes={dados.instituicoes}
                  nomeInstituicao={nomeInstituicao}
                  podeEditar={estaLogado}
                  salvando={salvando}
                  salvar={salvar}
                  excluir={excluir}
                  cadastrarUnidadesSenai={cadastrarUnidadesSenai}
                />
              )}
              {pagina === 'secoes' && (
                <Secoes
                  secoes={secoesFiltradas}
                  instituicoes={dados.instituicoes}
                  nomeInstituicao={nomeInstituicao}
                  podeEditar={estaLogado}
                  salvando={salvando}
                  salvar={salvar}
                  excluir={excluir}
                />
              )}
              {pagina === 'conteudos' && (
                <Conteudos
                  conteudos={conteudosFiltrados}
                  materias={dados.materias}
                  secoes={dados.secoes}
                  bimestres={dados.bimestres}
                  nomeInstituicao={nomeInstituicao}
                  podeEditar={estaLogado}
                  salvando={salvando}
                  salvar={salvar}
                  excluir={excluir}
                  aoLer={setConteudoLido}
                />
              )}
              {pagina === 'usuarios' && (
                <Usuarios
                  usuarioLogado={usuario}
                  salvando={salvando}
                  salvar={salvar}
                  excluir={excluir}
                  mostrarAviso={mostrarAviso}
                />
              )}
            </>
          )}
        </div>

        <footer className="page-footer"><span>Portfólio Escolar</span><span>SESI + SENAI · React</span></footer>
      </main>

      {/* Janela de login: abre pelo botão "Entrar" ou quando a sessão expira */}
      {(loginAberto || sessaoExpirada) && (
        <ModalLogin
          aviso={sessaoExpirada ? 'Sua sessão expirou. Entre novamente para continuar editando.' : ''}
          aoFechar={fecharLogin}
          aoEntrar={aoEntrar}
        />
      )}

      {confirmacao && <ModalConfirmacao {...confirmacao} aoResponder={responderConfirmacao} />}

      {conteudoLido && (
        <ModalLeitura conteudo={conteudoLido} nomeInstituicao={nomeInstituicao} aoFechar={() => setConteudoLido(null)} />
      )}

      {aviso && (
        <div key={aviso.chave} className={`toast toast-${aviso.tipo}`} role="status">
          {aviso.tipo === 'success' ? '✓' : '!'} {aviso.mensagem}
        </div>
      )}
    </div>
  );
}

export default App;
