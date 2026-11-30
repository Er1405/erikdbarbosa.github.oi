
const BASE_API = import.meta.env.VITE_API_URL || '';

let tokenAtual = null;
let aoSessaoInvalida = () => {};

export function definirToken(token) {
  tokenAtual = token;
}

export function definirAoSessaoInvalida(funcao) {
  aoSessaoInvalida = funcao;
}

export async function pedirApi(caminho, opcoes = {}) {
  const enviouToken = Boolean(tokenAtual);
  const ehFormData = opcoes.body instanceof FormData;

  let resposta;

  try {
    resposta = await fetch(BASE_API + caminho, {
      ...opcoes,
      headers: {
        ...(opcoes.body && !ehFormData ? { 'Content-Type': 'application/json' } : {}),
        ...(tokenAtual ? { Authorization: `Bearer ${tokenAtual}` } : {}),
        ...(opcoes.headers || {})
      },
      body: opcoes.body && !ehFormData && typeof opcoes.body !== 'string'
        ? JSON.stringify(opcoes.body)
        : opcoes.body
    });
  } catch {
    throw new Error('Não foi possível conectar ao back-end. Confira se ele está rodando.');
  }

  const textoBruto = await resposta.text();
  let resultado = null;

  if (textoBruto) {
    try {
      resultado = JSON.parse(textoBruto);
    } catch {
      resultado = { mensagem: textoBruto };
    }
  }

  if (!resposta.ok) {
    if (resposta.status === 401 && enviouToken) {
      aoSessaoInvalida(resultado?.codigo);
    }

    if (!resultado?.mensagem && resposta.status >= 500) {
      throw new Error('O back-end não está respondendo. Inicie-o na pasta back-end com: npm run dev');
    }

    throw new Error(resultado?.mensagem || `Erro HTTP ${resposta.status}`);
  }

  return resultado;
}

export function urlImagem(caminho) {
  if (!caminho) return null;

  if (/^https?:\/\//i.test(caminho)) {
    return caminho;
  }

  return BASE_API + caminho;
}
