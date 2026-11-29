// As oito unidades curriculares do SENAI (sem carga horária).
export const UNIDADES_SENAI = [
  'Banco de Dados',
  'Desenvolvimento de APIs',
  'Codificação para Back-end',
  'Testes de Front-end',
  'Testes de Back-end',
  'Interação com APIs',
  'Projeto de Front-end',
  'Projeto de Back-end'
];

// Limite e formatos de imagem (o back-end confere de novo: esta checagem é só para avisar mais rápido).
export const TAMANHO_MAXIMO_IMAGEM = 5 * 1024 * 1024; // 5 MB
export const FORMATOS_IMAGEM = ['image/jpeg', 'image/png', 'image/webp'];

// Título e subtítulo mostrados no topo de cada tela.
export const PAGINAS = {
  quemSouEu: { titulo: 'Quem Sou Eu?', subtitulo: 'Conheça quem faz este portfólio.' },
  instituicoes: { titulo: 'Instituições', subtitulo: 'SESI e SENAI.' },
  materias: { titulo: 'Matérias e unidades', subtitulo: 'Matérias do SESI e unidades curriculares do SENAI.' },
  secoes: { titulo: 'Seções', subtitulo: 'Partes anuais e bimestrais do portfólio.' },
  conteudos: { titulo: 'Conteúdos', subtitulo: 'Textos, respostas e imagens das atividades.' },
  usuarios: { titulo: 'Gerenciar usuários', subtitulo: 'Quem pode entrar e editar o portfólio.' }
};

// Páginas em que o filtro "Instituição" do cabeçalho não faz sentido
export const PAGINAS_SEM_FILTRO = ['quemSouEu', 'usuarios'];
