// Funções pequenas usadas em várias telas.

// Tira acentos, espaços extras e maiúsculas. Serve para comparar nomes e para a pesquisa.
export function normalizar(texto) {
  return String(texto ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}

// Verdadeiro se algum dos textos contém o que foi digitado na pesquisa.
export function combinaComBusca(busca, ...textos) {
  const termo = normalizar(busca);
  if (!termo) return true;
  return textos.some((texto) => normalizar(texto).includes(termo));
}

// A instituição de um conteúdo vem da matéria dele (ou, se faltar, da seção).
export function idInstituicaoDoConteudo(conteudo) {
  return conteudo.materia?.instituicaoId ?? conteudo.secao?.instituicaoId;
}

// Rola a página para o topo (usado ao clicar em "Editar").
export function irParaTopo() {
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Só aceitamos links que começam com http:// ou https:// (evita links perigosos).
export function ehLinkSeguro(texto) {
  return /^https?:\/\//i.test(texto || '');
}

// Primeiras palavras de um texto longo (para os cartões e tabelas).
export function resumir(texto, limite = 160) {
  const t = String(texto ?? '').trim();
  return t.length > limite ? `${t.slice(0, limite).trimEnd()}…` : t;
}

// Data no formato brasileiro (dd/mm/aaaa).
export function formatarData(valor) {
  const data = new Date(valor);
  return Number.isNaN(data.getTime()) ? '—' : data.toLocaleDateString('pt-BR');
}
