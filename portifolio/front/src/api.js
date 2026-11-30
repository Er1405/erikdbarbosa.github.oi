// Comunicação com o back-end (Express).
// Em desenvolvimento, o Vite encaminha estes caminhos para http://localhost:3000 (veja vite.config.js).

// Endereço base da API. Vazio = usa o proxy do Vite.
const BASE_API = import.meta.env.VITE_API_URL || '';

// O token do login e a função que trata sessão expirada são registrados pelo AuthContext.
let tokenAtual = null;
let aoSessaoInvalida = () => {};

export function definirToken(token) {
  tokenAtual = token;
}

export function definirAoSessaoInvalida(funcao) {
  aoSessaoInvalida = funcao;
}

// Faz um pedido ao back-end e devolve o resultado em JSON.
// Se houver login, envia o cabeçalho  Authorization: Bearer TOKEN.
// Se o back-end responder com erro, lança um Error com a mensagem em português que veio da API.
export async function pedirApi(caminho, opcoes = {}) {
  const enviouToken = Boolean(tokenAtual);
  // Formulário com arquivo (imagem): o navegador monta sozinho o cabeçalho certo, não mexemos nele.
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
      // o corpo (body) pode ser um objeto (vira texto JSON) ou um FormData (enviado como está)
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
    // 401 com token enviado = o token expirou ou não vale mais: encerra a sessão.
    if (resposta.status === 401 && enviouToken) {
      aoSessaoInvalida(resultado?.codigo);
    }
    // Erro 5xx sem mensagem = quase sempre o back-end está desligado (o proxy do Vite responde 502/503).
    if (!resultado?.mensagem && resposta.status >= 500) {
      throw new Error('O back-end não está respondendo. Inicie-o na pasta back-end com: npm run dev');
    }
    throw new Error(resultado?.mensagem || `Erro HTTP ${resposta.status}`);
  }

  return resultado;
}

// Endereço completo de uma imagem guardada no banco (ex.: /uploads/abc.png).
// Em desenvolvimento o Vite encaminha /uploads para o back-end.
export function urlImagem(caminho) {
  return caminho ? BASE_API + caminho : null;
}
