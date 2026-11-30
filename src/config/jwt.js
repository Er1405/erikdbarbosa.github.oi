// Configurações do JWT. Os valores vêm do arquivo .env (nunca ficam escritos no código).

const SEGREDO_EXEMPLO = 'COLOQUE_UM_SEGREDO_LONGO_E_ALEATORIO';

// Devolve o segredo usado para assinar e conferir os tokens.
// Se estiver faltando ou for fraco demais, lança um erro com uma explicação clara.
export function obterSegredo() {
    const segredo = process.env.JWT_SECRET;

    if (!segredo || segredo === SEGREDO_EXEMPLO || segredo.length < 32) {
        throw new Error(
            'JWT_SECRET não configurado. Coloque no arquivo .env um segredo aleatório com pelo menos 32 caracteres (veja o README).'
        );
    }

    return segredo;
}

// Tempo de vida do token. Exemplos: 30m, 2h, 1d. Padrão: 2 horas.
export function obterExpiracao() {
    return process.env.JWT_EXPIRES_IN || '2h';
}
