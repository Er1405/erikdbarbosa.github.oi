
import { defineConfig } from 'vitest/config';

export default defineConfig({
    test: {
        environment: 'node',
        globals: true,
        setupFiles: [],
        testTimeout: 10000,
        hookTimeout: 10000,
        env: {
            NODE_ENV: 'test',
            JWT_SECRET: 'segredo-somente-para-testes-0123456789-abcdef',
            JWT_EXPIRES_IN: '1h',
            CODIGO_CADASTRO: 'codigo-autorizacao-apenas-para-testes-2026',
            UPLOAD_STORAGE: 'local'
        }
    }
});
