// Testes do login e do JWT.
import { describe, test, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { usuarioModel } from '../src/models/index.js';
import {
    app, prepararBanco, encerrarBanco, obterToken, chamar, statusDe, EMAIL_TESTE, SENHA_TESTE
} from './ajuda.js';

let usuario; // usuário criado em prepararBanco()

beforeAll(async () => {
    await prepararBanco();
    usuario = await usuarioModel.findOne({ where: { email: EMAIL_TESTE } });
});

afterAll(encerrarBanco);

describe('Login (POST /auth/login)', () => {
    test('e-mail e senha corretos devolvem token e dados do usuário', async () => {
        const r = await chamar('POST', '/auth/login', { email: EMAIL_TESTE, senha: SENHA_TESTE });

        expect(r.status).toBe(200);
        expect(typeof r.dados.token).toBe('string');
        expect(r.dados.usuario).toEqual({ id: usuario.id, nome: 'Administrador de Teste', email: EMAIL_TESTE, papel: 'admin' });
    });

    test('o e-mail não diferencia maiúsculas/minúsculas nem espaços nas pontas', async () => {
        const r = await chamar('POST', '/auth/login', { email: '  ADMIN@Teste.com ', senha: SENHA_TESTE });
        expect(r.status).toBe(200);
    });

    test('senha incorreta devolve 401', async () => {
        const r = await chamar('POST', '/auth/login', { email: EMAIL_TESTE, senha: 'senha-errada' });

        expect(r.status).toBe(401);
        expect(r.dados.token).toBeUndefined();
    });

    test('e-mail inexistente devolve 401 com a mesma mensagem da senha errada', async () => {
        const r = await chamar('POST', '/auth/login', { email: 'ninguem@teste.com', senha: SENHA_TESTE });
        const senhaErrada = await chamar('POST', '/auth/login', { email: EMAIL_TESTE, senha: 'outra-senha' });

        expect(r.status).toBe(401);
        expect(r.dados.mensagem).toBe(senhaErrada.dados.mensagem);
    });

    test('sem e-mail devolve 400', async () => {
        expect(await statusDe('POST', '/auth/login', { senha: SENHA_TESTE })).toBe(400);
        expect(await statusDe('POST', '/auth/login', { email: '   ', senha: SENHA_TESTE })).toBe(400);
    });

    test('sem senha devolve 400', async () => {
        expect(await statusDe('POST', '/auth/login', { email: EMAIL_TESTE })).toBe(400);
        expect(await statusDe('POST', '/auth/login', { email: EMAIL_TESTE, senha: '' })).toBe(400);
    });

    test('e-mail ou senha que não são texto devolvem 400 (e não erro 500)', async () => {
        expect(await statusDe('POST', '/auth/login', { email: { $ne: null }, senha: SENHA_TESTE })).toBe(400);
        expect(await statusDe('POST', '/auth/login', { email: EMAIL_TESTE, senha: 12345678 })).toBe(400);
    });

    test('sem corpo na requisição devolve 400', async () => {
        const r = await request(app).post('/auth/login');
        expect(r.status).toBe(400);
    });

    test('a resposta não contém o hash da senha', async () => {
        const comHash = await usuarioModel.scope('comSenha').findOne({ where: { email: EMAIL_TESTE } });
        const r = await request(app).post('/auth/login').send({ email: EMAIL_TESTE, senha: SENHA_TESTE });
        const textoDaResposta = JSON.stringify(r.body);

        expect(textoDaResposta).not.toContain(comHash.senhaHash);
        expect(textoDaResposta).not.toContain('senhaHash');
        expect(textoDaResposta).not.toContain('$2');
    });

    test('o banco guarda a senha com hash, nunca em texto puro', async () => {
        const comHash = await usuarioModel.scope('comSenha').findOne({ where: { email: EMAIL_TESTE } });

        expect(comHash.senhaHash).not.toBe(SENHA_TESTE);
        expect(comHash.senhaHash.startsWith('$2')).toBe(true); // formato do bcrypt
    });

    test('cadastro com código correto cria conta comum e devolve token', async () => {
        const r = await chamar('POST', '/auth/cadastro', {
            nome: 'Nova Pessoa', email: 'nova@teste.com', senha: 'senha-nova-123',
            codigo: process.env.CODIGO_CADASTRO, papel: 'admin'
        });
        expect(r.status).toBe(201);
        expect(r.dados.usuario.papel).toBe('usuario');
        expect(typeof r.dados.token).toBe('string');
        expect(JSON.stringify(r.dados)).not.toContain('senhaHash');
        const salva = await usuarioModel.findOne({ where: { email: 'nova@teste.com' } });
        expect(salva.papel).toBe('usuario');
    });

    test('cadastro com código errado é recusado', async () => {
        const r = await chamar('POST', '/auth/cadastro', {
            nome: 'Pessoa Sem Código', email: 'semcodigo@teste.com', senha: 'senha-nova-123', codigo: 'errado'
        });
        expect(r.status).toBe(403);
        expect(await usuarioModel.findOne({ where: { email: 'semcodigo@teste.com' } })).toBeNull();
    });

    test('cadastro exige os campos e uma senha segura', async () => {
        expect(await statusDe('POST', '/auth/cadastro', { nome: 'AB', email: 'a@b.com', senha: '123', codigo: process.env.CODIGO_CADASTRO })).toBe(400);
        expect(await statusDe('POST', '/auth/cadastro', { nome: 'AB', email: 'invalido', senha: 'senha-nova-123', codigo: process.env.CODIGO_CADASTRO })).toBe(400);
    });

    test('cadastro não permite escolher papel de administrador', async () => {
        const r = await chamar('POST', '/auth/cadastro', {
            nome: 'Não Admin', email: 'naoadmin@teste.com', senha: 'senha-nova-123',
            codigo: process.env.CODIGO_CADASTRO, papel: 'admin'
        });
        expect(r.status).toBe(201);
        expect(r.dados.usuario.papel).toBe('usuario');
    });
});

describe('JWT (cabeçalho Authorization: Bearer TOKEN)', () => {
    // Monta um token com os dados que quisermos (para simular situações de erro)
    const montarToken = (dados = {}, opcoes = {}, segredo = process.env.JWT_SECRET) =>
        jwt.sign({ email: EMAIL_TESTE, ...dados }, segredo, { subject: String(usuario.id), ...opcoes });

    test('token válido acessa uma rota protegida (GET /auth/me)', async () => {
        const token = await obterToken();
        const r = await chamar('GET', '/auth/me', undefined, token);

        expect(r.status).toBe(200);
        expect(r.dados.usuario.email).toBe(EMAIL_TESTE);
        expect(JSON.stringify(r.dados)).not.toContain('senhaHash');
    });

    test('token válido permite alterar o portfólio', async () => {
        const token = await obterToken();
        expect(await statusDe('POST', '/instituicoes', { nome: 'Escola do Token' }, token)).toBe(201);
    });

    test('sem token devolve 401 (SEM_TOKEN)', async () => {
        const r = await chamar('GET', '/auth/me');

        expect(r.status).toBe(401);
        expect(r.dados.codigo).toBe('SEM_TOKEN');
    });

    test('sem token não é possível alterar o portfólio', async () => {
        expect(await statusDe('POST', '/instituicoes', { nome: 'Sem Token' })).toBe(401);
    });

    test('token inválido devolve 401 (TOKEN_INVALIDO)', async () => {
        const r = await chamar('GET', '/auth/me', undefined, 'isto-nao-e-um-token');

        expect(r.status).toBe(401);
        expect(r.dados.codigo).toBe('TOKEN_INVALIDO');
    });

    test('token assinado com outro segredo é recusado', async () => {
        const falso = montarToken({}, { expiresIn: '1h' }, 'um-segredo-diferente-com-mais-de-32-caracteres');
        expect(await statusDe('POST', '/instituicoes', { nome: 'Falso' }, falso)).toBe(401);
    });

    test('token sem assinatura (alg "none") é recusado', async () => {
        const codificar = (objeto) => Buffer.from(JSON.stringify(objeto)).toString('base64url');
        const semAssinatura = `${codificar({ alg: 'none', typ: 'JWT' })}.${codificar({ sub: String(usuario.id) })}.`;

        expect(await statusDe('GET', '/auth/me', undefined, semAssinatura)).toBe(401);
    });

    test('token expirado devolve 401 (TOKEN_EXPIRADO)', async () => {
        const expirado = montarToken({ exp: Math.floor(Date.now() / 1000) - 60 });
        const r = await chamar('GET', '/auth/me', undefined, expirado);

        expect(r.status).toBe(401);
        expect(r.dados.codigo).toBe('TOKEN_EXPIRADO');
    });

    test('token expirado não permite alterar o portfólio', async () => {
        const expirado = montarToken({ exp: Math.floor(Date.now() / 1000) - 60 });
        expect(await statusDe('POST', '/instituicoes', { nome: 'Expirado' }, expirado)).toBe(401);
    });

    test('cabeçalho sem a palavra Bearer é recusado', async () => {
        const token = await obterToken();
        const r = await request(app).get('/auth/me').set('Authorization', token);

        expect(r.status).toBe(401);
    });

    test('token de um usuário que foi removido deixa de valer', async () => {
        const temporario = await usuarioModel.create({
            nome: 'Temporário', email: 'temporario@teste.com', senhaHash: 'hash-qualquer'
        });
        const token = jwt.sign({ email: temporario.email }, process.env.JWT_SECRET, {
            subject: String(temporario.id), expiresIn: '1h'
        });

        expect(await statusDe('GET', '/auth/me', undefined, token)).toBe(200);
        await temporario.destroy();
        expect(await statusDe('GET', '/auth/me', undefined, token)).toBe(401);
    });
});
