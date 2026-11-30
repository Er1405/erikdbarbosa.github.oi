import { iconeDaMateria } from '../constantes.js';

// Menu lateral. Em telas pequenas ele vira uma gaveta que abre com o botão ☰.
const ITENS = [
  { chave: 'quemSouEu', icone: '✦', texto: 'Meu perfil' },
  { chave: 'disciplinas', icone: '▦', texto: 'Todas as matérias' }
];
const ITENS_GESTAO = [
  { chave: 'instituicoes', icone: '▤', texto: 'Instituições' },
  { chave: 'materias', icone: '▧', texto: 'Gerenciar matérias' },
  { chave: 'secoes', icone: '▣', texto: 'Seções (categorias)' },
  { chave: 'conteudos', icone: '▥', texto: 'Lista de conteúdos' }
];
const ITEM_USUARIOS = { chave: 'usuarios', icone: '☺', texto: 'Usuários' };

function MenuLateral({ pagina, aoEscolher, aberto, aoFechar, estaLogado, ehAdmin, instituicoes, materias, materiaAtiva, aoAbrirMateria }) {
  const botao = (item) => (
    <button
      key={item.chave}
      type="button"
      className={`nav-button ${pagina === item.chave ? 'active' : ''}`}
      aria-current={pagina === item.chave ? 'page' : undefined}
      onClick={() => aoEscolher(item.chave)}
    >
      <span className="nav-icon">{item.icone}</span>
      <span>{item.texto}</span>
    </button>
  );

  return (
    <>
      <div className={`menu-fundo ${aberto ? 'aberto' : ''}`} onClick={aoFechar} />
      <aside className={`sidebar ${aberto ? 'aberto' : ''}`}>
        <div className="brand">
          <div className="brand-mark">P<span>✦</span></div>
          <div><strong>Portfólio Escolar</strong><span>Arquivo acadêmico · SESI + SENAI</span></div>
        </div>

        <nav className="main-nav" aria-label="Menu principal">
          {ITENS.map(botao)}

          {instituicoes.map((inst) => {
            const lista = materias.filter((m) => Number(m.instituicaoId) === Number(inst.id));
            if (!lista.length) return null;
            return (
              <div key={inst.id} className="nav-grupo">
                <div className="sidebar-label">{inst.nome}</div>
                {lista.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    className={`nav-button ${materiaAtiva === Number(m.id) ? 'active' : ''}`}
                    aria-current={materiaAtiva === Number(m.id) ? 'page' : undefined}
                    onClick={() => aoAbrirMateria(m.id)}
                  >
                    <span className="nav-icon">{iconeDaMateria(m.nome)}</span>
                    <span>{m.nome}</span>
                  </button>
                ))}
              </div>
            );
          })}

          {estaLogado && (
            <div className="nav-grupo">
              <div className="sidebar-label">ADMINISTRAÇÃO</div>
              {(ehAdmin ? [...ITENS_GESTAO, ITEM_USUARIOS] : ITENS_GESTAO).map(botao)}
            </div>
          )}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-note">
            <span className={`note-icon ${estaLogado ? '' : 'visitante'}`}>{estaLogado ? '✓' : '👁'}</span>
            <div>
              <strong>{estaLogado ? (ehAdmin ? 'Administrador' : 'Sessão ativa') : 'Modo visualização'}</strong>
              <small>{estaLogado ? 'Você pode editar o portfólio.' : 'Entre para cadastrar e editar.'}</small>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}

export default MenuLateral;
