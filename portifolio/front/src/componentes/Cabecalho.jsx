// Parte de cima da página: título, filtro por instituição, estado da conexão e login/sair.
function Cabecalho({
  titulo, subtitulo, instituicoes, filtro, aoMudarFiltro, mostrarFiltro, erroConexao, aoAtualizar,
  usuario, estaLogado, ehAdmin, aoEntrar, aoSair, aoAbrirMenu
}) {
  return (
    <header className="topbar">
      <div className="topbar-left">
        <button type="button" className="menu-toggle" onClick={aoAbrirMenu} aria-label="Abrir menu">☰</button>
        <div>
          <div className="eyebrow"><span className="eyebrow-sigil">✦</span> PORTFÓLIO ESCOLAR</div>
          <h1>{titulo}</h1>
          {subtitulo && <p>{subtitulo}</p>}
        </div>
      </div>

      <div className="topbar-actions">
        {mostrarFiltro && (
          <label className="filter-control">
            <span>Instituição</span>
            <select value={filtro} onChange={(evento) => aoMudarFiltro(evento.target.value)}>
              <option value="todas">Todas</option>
              {instituicoes.map((item) => <option key={item.id} value={item.id}>{item.nome}</option>)}
            </select>
          </label>
        )}

        <div className={`connection-pill ${erroConexao ? 'offline' : 'online'}`}>
          <span className="connection-dot" />{erroConexao ? 'Desconectado' : 'Conectado'}
        </div>

        <button className="icon-button" type="button" onClick={aoAtualizar} title="Atualizar dados" aria-label="Atualizar dados">↻</button>

        {/* Login / usuário logado */}
        <div className="user-area">
          {estaLogado ? (
            <>
              <div className="user-avatar" aria-hidden="true">{usuario.nome.slice(0, 1).toUpperCase()}</div>
              <div className="user-info">
                <strong>{usuario.nome}</strong>
                <span className="badge-auth">{ehAdmin ? 'Administrador' : 'Autenticado'}</span>
              </div>
              <button type="button" className="button button-quiet button-small" onClick={aoSair}>Sair</button>
            </>
          ) : (
            <>
              <span className="badge-visitante">Modo visitante</span>
              <button type="button" className="button button-primary button-small" onClick={aoEntrar}>Entrar</button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

export default Cabecalho;
