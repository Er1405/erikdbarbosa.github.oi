// Menu lateral. Em telas pequenas ele vira uma gaveta que abre com o botão ☰.
const ITENS = [
  { chave: 'quemSouEu', icone: '★', texto: 'Quem Sou Eu?' },
  { chave: 'instituicoes', icone: '▤', texto: 'Instituições' },
  { chave: 'materias', icone: '▧', texto: 'Matérias / Unidades' },
  { chave: 'secoes', icone: '▣', texto: 'Seções' },
  { chave: 'conteudos', icone: '▥', texto: 'Conteúdos' }
];

// Só administradores veem este item (e o back-end também confere a permissão)
const ITEM_USUARIOS = { chave: 'usuarios', icone: '☺', texto: 'Usuários' };

function MenuLateral({ pagina, aoEscolher, aberto, aoFechar, estaLogado, ehAdmin }) {
  const itens = ehAdmin ? [...ITENS, ITEM_USUARIOS] : ITENS;

  return (
    <>
      <div className={`menu-fundo ${aberto ? 'aberto' : ''}`} onClick={aoFechar} />
      <aside className={`sidebar ${aberto ? 'aberto' : ''}`}>
        <div className="brand">
          <div className="brand-mark">P</div>
          <div><strong>Portfólio Escolar</strong><span>SESI e SENAI</span></div>
        </div>

        <div className="sidebar-label">MENU</div>
        <nav className="main-nav" aria-label="Menu principal">
          {itens.map((item) => (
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
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-note">
            <span className={`note-icon ${estaLogado ? '' : 'visitante'}`}>{estaLogado ? '✓' : '👁'}</span>
            <div>
              <strong>{estaLogado ? (ehAdmin ? 'Administrador' : 'Sessão ativa') : 'Modo visualização'}</strong>
              <small>{estaLogado ? 'Você pode editar o portfólio.' : 'Entre para cadastrar e editar.'}</small>
            </div>
          </div>
          <span className="sidebar-version">Portfólio Escolar · React</span>
        </div>
      </aside>
    </>
  );
}

export default MenuLateral;
