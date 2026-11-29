import { defineConfig } from 'vitest/config';

export default defineConfig({
    test: {
        environment: 'node',
        include: ['tests/**/*.test.js'],

        // Variáveis usadas SÓ nos testes. NODE_ENV=test faz a conexão usar um SQLite
        // na memória (veja src/config/conexao.js), então o MySQL real nunca é tocado.
        // O segredo abaixo é apenas para teste (não é o segredo real do seu .env).
        env: {
            NODE_ENV: 'test',
            JWT_SECRET: 'segredo-somente-para-testes-0123456789-abcdef',
            JWT_EXPIRES_IN: '1h',
            CODIGO_CADASTRO: 'codigo-autorizacao-apenas-para-testes-2026'
        }
    }
});
