// Testes do gerenciamento de usuários: somente ADMINISTRADORES criam e gerenciam contas.
import { describe, test, expect, beforeAll, afterAll } from 'vitest';
import jwt from 'jsonwebtoken';
import { usuarioModel } from '../src/models/index.js';
import {
    prepararBanco, encerrarBanco, obterToken, obterTokenComum, chamar, statusDe,
    EMAIL_TESTE, EMAIL_COMUM
} from './ajuda.js';

let tokenAdmin;
let tokenComum;
let admin;
let comum;

const novoUsuario = (extra = {}) => ({ nome: 'Novo Usuário', email: 'novo@teste.com', senha: 'senha-nova-123', ...extra });

beforeAll(async () => {
    await prepararBanco();
    tokenAdmin = await obterToken();
    tokenComum = await obterTokenComum();
    admin = await usuarioModel.findOne({ where: { email: EMAIL_TESTE } });
    comum = await usuarioModel.findOne({ where: { email: EMAIL_COMUM } });
});

afterAll(encerrarBanco);

describe('Visitante (sem login) e o gerenciamento de usuários', () => {
    test('não consegue listar, criar, editar nem excluir usuários (401)', async () => {
        expect(await statusDe('GET', '/usuarios')).toBe(401);
        expect(await statusDe('POST', '/usuarios', novoUsuario())).toBe(401);
        expect(await statusDe('PUT', `/usuarios/${comum.id}`, { nome: 'Alterado' })).toBe(401);
        expect(await statusDe('DELETE', `/usuarios/${comum.id}`)).toBe(401);
    });

    test('nenhuma conta foi criada pelas tentativas do visitante', async () => {
        expect(await usuarioModel.count()).toBe(2);
    });
});

describe('Usuário comum e o gerenciamento de usuários', () => {
    test('consegue administrar o portfólio (permissão de conteúdo)', async () => {
        expect(await statusDe('POST', '/instituicoes', { nome: 'Feita pelo Comum' }, tokenComum)).toBe(201);
    });

    test('NÃO consegue listar, criar, editar nem excluir usuários (403)', async () => {
        expect(await statusDe('GET', '/usuarios', undefined, tokenComum)).toBe(403);
        expect(await statusDe('POST', '/usuarios', novoUsuario(), tokenComum)).toBe(403);
        expect(await statusDe('PUT', `/usuarios/${admin.id}`, { nome: 'Alterado' }, tokenComum)).toBe(403);
        expect(await statusDe('DELETE', `/usuarios/${admin.id}`, undefined, tokenComum)).toBe(403);
    });

    test('NÃO consegue criar um administrador, nem enviando "papel: admin"', async () => {
        const r = await chamar('POST', '/usuarios', novoUsuario({ email: 'esperto@teste.com', papel: 'admin' }), tokenComum);

        expect(r.status).toBe(403);
        expect(await usuarioModel.findOne({ where: { email: 'esperto@teste.com' } })).toBeNull();
    });

    test('NÃO consegue se promover a administrador', async () => {
        expect(await statusDe('PUT', `/usuarios/${comum.id}`, { papel: 'admin' }, tokenComum)).toBe(403);

        await comum.reload();
        expect(comum.papel).toBe('usuario');
    });

    test('o papel no token não vale: ele é lido do banco', async () => {
        // token com "papel: admin" escrito à mão pelo usuário comum, assinado com o segredo correto de teste
        const adulterado = jwt.sign({ email: EMAIL_COMUM, papel: 'admin' }, process.env.JWT_SECRET, {
            subject: String(comum.id), expiresIn: '1h'
        });

        expect(await statusDe('GET', '/usuarios', undefined, adulterado)).toBe(403);
    });
});

describe('Administrador', () => {
    test('lista os usuários sem expor senha nem hash', async () => {
        const r = await chamar('GET', '/usuarios', undefined, tokenAdmin);

        expect(r.status).toBe(200);
        expect(r.dados.length).toBeGreaterThanOrEqual(2);
        expect(r.dados[0]).toEqual(expect.objectContaining({ nome: expect.any(String), email: expect.any(String), papel: expect.any(String) }));

        const texto = JSON.stringify(r.dados);
        expect(texto).not.toContain('senhaHash');
        expect(texto).not.toContain('$2');
    });

    test('cria um usuário comum (papel padrão) e a resposta não traz o hash', async () => {
        const r = await chamar('POST', '/usuarios', novoUsuario(), tokenAdmin);

        expect(r.status).toBe(201);
        expect(r.dados.usuario).toEqual(expect.objectContaining({ email: 'novo@teste.com', papel: 'usuario' }));
        expect(JSON.stringify(r.dados)).not.toContain('senhaHash');
        expect(JSON.stringify(r.dados)).not.toContain('$2');
    });

    test('a senha é guardada com hash bcrypt (nunca em texto puro)', async () => {
        const comHash = await usuarioModel.scope('comSenha').findOne({ where: { email: 'novo@teste.com' } });

        expect(comHash.senhaHash).not.toBe('senha-nova-123');
        expect(comHash.senhaHash.startsWith('$2')).toBe(true);
    });

    test('o novo usuário consegue entrar com o e-mail e a senha cadastrados', async () => {
        const r = await chamar('POST', '/auth/login', { email: 'novo@teste.com', senha: 'senha-nova-123' });

        expect(r.status).toBe(200);
        expect(r.dados.usuario.papel).toBe('usuario');
    });

    test('cria outro administrador quando pede papel "admin"', async () => {
        const r = await chamar('POST', '/usuarios', novoUsuario({ email: 'outroadmin@teste.com', papel: 'admin' }), tokenAdmin);

        expect(r.status).toBe(201);
        expect(r.dados.usuario.papel).toBe('admin');
    });

    test('e-mail em maiúsculas é guardado em minúsculas e e-mail repetido devolve 409', async () => {
        const r = await chamar('POST', '/usuarios', novoUsuario({ email: 'MAIUSCULO@Teste.com' }), tokenAdmin);
        expect(r.status).toBe(201);
        expect(r.dados.usuario.email).toBe('maiusculo@teste.com');

        expect(await statusDe('POST', '/usuarios', novoUsuario({ email: 'maiusculo@teste.com' }), tokenAdmin)).toBe(409);
    });

    test('valida os dados: nome, e-mail, senha curta/longa e papel inválido (400)', async () => {
        expect(await statusDe('POST', '/usuarios', novoUsuario({ nome: 'A', email: 'a1@teste.com' }), tokenAdmin)).toBe(400);
        expect(await statusDe('POST', '/usuarios', novoUsuario({ email: 'sem-arroba' }), tokenAdmin)).toBe(400);
        expect(await statusDe('POST', '/usuarios', novoUsuario({ email: 'b1@teste.com', senha: '1234567' }), tokenAdmin)).toBe(400);
        expect(await statusDe('POST', '/usuarios', novoUsuario({ email: 'c1@teste.com', senha: 'x'.repeat(73) }), tokenAdmin)).toBe(400);
        expect(await statusDe('POST', '/usuarios', novoUsuario({ email: 'd1@teste.com', papel: 'superadmin' }), tokenAdmin)).toBe(400);
        expect(await statusDe('POST', '/usuarios', novoUsuario({ email: 'e1@teste.com', senha: 12345678 }), tokenAdmin)).toBe(400);
    });

    test('ignora campos perigosos enviados no corpo (id e senhaHash)', async () => {
        const r = await chamar('POST', '/usuarios', {
            ...novoUsuario({ email: 'perigo@teste.com' }), id: 9999, senhaHash: 'hash-falso'
        }, tokenAdmin);

        expect(r.status).toBe(201);
        expect(r.dados.usuario.id).not.toBe(9999);

        const comHash = await usuarioModel.scope('comSenha').findOne({ where: { email: 'perigo@teste.com' } });
        expect(comHash.senhaHash).not.toBe('hash-falso');
    });

    test('edita nome e papel de outro usuário', async () => {
        const alvo = (await chamar('POST', '/usuarios', novoUsuario({ email: 'editar@teste.com' }), tokenAdmin)).dados.usuario;
        const r = await chamar('PUT', `/usuarios/${alvo.id}`, { nome: 'Nome Editado', papel: 'admin' }, tokenAdmin);

        expect(r.status).toBe(200);
        expect(r.dados.usuario).toEqual(expect.objectContaining({ nome: 'Nome Editado', papel: 'admin' }));
    });

    test('troca a senha de outro usuário (e a senha antiga deixa de valer)', async () => {
        const alvo = (await chamar('POST', '/usuarios', novoUsuario({ email: 'trocar@teste.com' }), tokenAdmin)).dados.usuario;

        expect(await statusDe('PUT', `/usuarios/${alvo.id}`, { senha: 'senha-trocada-456' }, tokenAdmin)).toBe(200);
        expect(await statusDe('POST', '/auth/login', { email: 'trocar@teste.com', senha: 'senha-nova-123' })).toBe(401);
        expect(await statusDe('POST', '/auth/login', { email: 'trocar@teste.com', senha: 'senha-trocada-456' })).toBe(200);
    });

    test('senha vazia na edição mantém a senha atual', async () => {
        const alvo = (await chamar('POST', '/usuarios', novoUsuario({ email: 'manter@teste.com' }), tokenAdmin)).dados.usuario;

        expect(await statusDe('PUT', `/usuarios/${alvo.id}`, { nome: 'Mesmo Nome', senha: '' }, tokenAdmin)).toBe(200);
        expect(await statusDe('POST', '/auth/login', { email: 'manter@teste.com', senha: 'senha-nova-123' })).toBe(200);
    });

    test('não pode mudar o próprio papel nem excluir a própria conta (400)', async () => {
        expect(await statusDe('PUT', `/usuarios/${admin.id}`, { papel: 'usuario' }, tokenAdmin)).toBe(400);
        expect(await statusDe('DELETE', `/usuarios/${admin.id}`, undefined, tokenAdmin)).toBe(400);

        await admin.reload();
        expect(admin.papel).toBe('admin');
    });

    test('exclui outro usuário, e o token dele deixa de valer', async () => {
        const alvo = (await chamar('POST', '/usuarios', novoUsuario({ email: 'excluir@teste.com' }), tokenAdmin)).dados.usuario;
        const tokenDele = await (await import('./ajuda.js')).obterToken('excluir@teste.com', 'senha-nova-123');

        expect(await statusDe('GET', '/auth/me', undefined, tokenDele)).toBe(200);
        expect(await statusDe('DELETE', `/usuarios/${alvo.id}`, undefined, tokenAdmin)).toBe(200);
        expect(await statusDe('GET', '/auth/me', undefined, tokenDele)).toBe(401);
    });

    test('id inexistente devolve 404 e id inválido devolve 400', async () => {
        expect(await statusDe('PUT', '/usuarios/9999', { nome: 'Qualquer' }, tokenAdmin)).toBe(404);
        expect(await statusDe('DELETE', '/usuarios/9999', undefined, tokenAdmin)).toBe(404);
        expect(await statusDe('PUT', '/usuarios/abc', { nome: 'Qualquer' }, tokenAdmin)).toBe(400);
        expect(await statusDe('DELETE', '/usuarios/abc', undefined, tokenAdmin)).toBe(400);
    });

    test('rebaixar um administrador para usuário comum tira o acesso de gerenciar usuários', async () => {
        const alvo = (await chamar('POST', '/usuarios', novoUsuario({ email: 'rebaixar@teste.com', papel: 'admin' }), tokenAdmin)).dados.usuario;
        const tokenDele = await (await import('./ajuda.js')).obterToken('rebaixar@teste.com', 'senha-nova-123');

        expect(await statusDe('GET', '/usuarios', undefined, tokenDele)).toBe(200);
        await chamar('PUT', `/usuarios/${alvo.id}`, { papel: 'usuario' }, tokenAdmin);
        expect(await statusDe('GET', '/usuarios', undefined, tokenDele)).toBe(403); // vale na hora, mesmo com o mesmo token
    });
});
