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
  quemSouEu: { titulo: 'Meu perfil', subtitulo: 'Apresentação pessoal' },
  disciplinas: { titulo: 'Matérias', subtitulo: '' },
  instituicoes: { titulo: 'Instituições', subtitulo: '' },
  materias: { titulo: 'Gerenciar matérias', subtitulo: '' },
  secoes: { titulo: 'Seções', subtitulo: '' },
  conteudos: { titulo: 'Conteúdos', subtitulo: '' },
  usuarios: { titulo: 'Gerenciar usuários', subtitulo: '' }
};

// Páginas em que o filtro "Instituição" do cabeçalho não faz sentido
export const PAGINAS_SEM_FILTRO = ['quemSouEu', 'usuarios'];

// Ícone de cada matéria (escolhido pelo nome; matérias novas recebem um ícone padrão).
const ICONES = [
  ['matematica', '∑'], ['portugues', '✎'], ['linguagens', '✎'], ['humanas', '🏛'], ['historia', '🏛'],
  ['geografia', '🌍'], ['natureza', '🔬'], ['ciencias', '🔬'], ['ingles', 'En'], ['educacao fisica', '🏃'],
  ['banco de dados', '🗄'], ['apis', '🔌'], ['codificacao', '</>'], ['teste', '🧪'], ['projeto', '🧩']
];

export function iconeDaMateria(nome) {
  const n = String(nome ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  return ICONES.find(([chave]) => n.includes(chave))?.[1] || '📘';
}
