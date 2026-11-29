// Testes da apresentação "Quem Sou Eu?" (GET público; PUT só com login).
import { describe, test, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { perfilModel } from '../src/models/index.js';
import {
    app, prepararBanco, encerrarBanco, obterToken, obterTokenComum, chamar, statusDe,
    enviarFormulario, arquivosEnviados, PNG_VALIDO, JPG_VALIDO
} from './ajuda.js';

let token;
const dados = (extra = {}) => ({ nome: 'Maria da Silva', subtitulo: 'Aluna do SESI e do SENAI', texto: 'Esta é a minha apresentação.', ...extra });

beforeAll(async () => {
    await prepararBanco();
    token = await obterToken();
});

afterAll(encerrarBanco);

describe('Visitante (sem login)', () => {
    test('consegue abrir a página: sem apresentação cadastrada recebe null (e não erro)', async () => {
        const r = await chamar('GET', '/perfil');

        expect(r.status).toBe(200);
        expect(r.dados).toBeNull();
    });

    test('NÃO consegue cadastrar a apresentação (401) e nada é gravado', async () => {
        const r = await enviarFormulario('PUT', '/perfil', dados(), { conteudo: PNG_VALIDO, nome: 'a.png', tipo: 'image/png' });

        expect(r.status).toBe(401);
        expect(await perfilModel.count()).toBe(0);
        expect(arquivosEnviados()).toHaveLength(0);
    });

    test('NÃO consegue alterar com JSON nem com token inválido', async () => {
        expect(await statusDe('PUT', '/perfil', dados())).toBe(401);
        expect(await statusDe('PUT', '/perfil', dados(), 'token-falso')).toBe(401);
    });
});

describe('Usuário autenticado', () => {
    test('valida os campos: nome, texto e subtítulo (400)', async () => {
        expect((await enviarFormulario('PUT', '/perfil', dados({ nome: 'A' }), undefined, token)).status).toBe(400);
        expect((await enviarFormulario('PUT', '/perfil', dados({ nome: '' }), undefined, token)).status).toBe(400);
        expect((await enviarFormulario('PUT', '/perfil', dados({ texto: '   ' }), undefined, token)).status).toBe(400);
        expect((await enviarFormulario('PUT', '/perfil', dados({ subtitulo: 'x'.repeat(151) }), undefined, token)).status).toBe(400);
        expect(await perfilModel.count()).toBe(0);
    });

    test('cadastra a apresentação pela primeira vez, e qualquer pessoa a vê', async () => {
        const r = await enviarFormulario('PUT', '/perfil', dados(), undefined, token);

        expect(r.status).toBe(200);

        const publico = await chamar('GET', '/perfil');
        expect(publico.status).toBe(200);
        expect(publico.dados).toEqual(expect.objectContaining({
            nome: 'Maria da Silva', subtitulo: 'Aluna do SESI e do SENAI', texto: 'Esta é a minha apresentação.', imagem: null
        }));
    });

    test('salvar de novo ATUALIZA a mesma apresentação (continua existindo só uma)', async () => {
        const r = await enviarFormulario('PUT', '/perfil', dados({ texto: 'Texto atualizado.' }), undefined, token);

        expect(r.status).toBe(200);
        expect(await perfilModel.count()).toBe(1);
        expect((await chamar('GET', '/perfil')).dados.texto).toBe('Texto atualizado.');
    });

    test('subtítulo vazio vira vazio (null)', async () => {
        await enviarFormulario('PUT', '/perfil', dados({ subtitulo: '' }), undefined, token);
        expect((await chamar('GET', '/perfil')).dados.subtitulo).toBeNull();
    });

    test('envia a imagem: ela aparece no perfil e pode ser vista por qualquer pessoa', async () => {
        const r = await enviarFormulario('PUT', '/perfil', dados(), { conteudo: PNG_VALIDO, nome: 'eu.png', tipo: 'image/png' }, token);
        expect(r.status).toBe(200);

        const perfil = (await chamar('GET', '/perfil')).dados;
        expect(perfil.imagem).toMatch(/^\/uploads\/[0-9a-f-]{36}\.png$/);

        const imagem = await request(app).get(perfil.imagem);
        expect(imagem.status).toBe(200);
        expect(Buffer.compare(imagem.body, PNG_VALIDO)).toBe(0);
    });

    test('salvar sem enviar imagem mantém a imagem atual', async () => {
        const antes = (await chamar('GET', '/perfil')).dados.imagem;
        await enviarFormulario('PUT', '/perfil', dados({ texto: 'Mudei só o texto.' }), undefined, token);

        expect((await chamar('GET', '/perfil')).dados.imagem).toBe(antes);
    });

    test('trocar a imagem apaga o arquivo antigo', async () => {
        const antes = (await chamar('GET', '/perfil')).dados.imagem;
        const r = await enviarFormulario('PUT', '/perfil', dados(), { conteudo: JPG_VALIDO, nome: 'nova.jpg', tipo: 'image/jpeg' }, token);

        expect(r.status).toBe(200);
        const depois = (await chamar('GET', '/perfil')).dados.imagem;
        expect(depois).not.toBe(antes);
        expect(arquivosEnviados()).toEqual([depois.replace('/uploads/', '')]);
    });

    test('imagem inválida ou grande demais é recusada e a apresentação não muda', async () => {
        const antes = (await chamar('GET', '/perfil')).dados;

        const gif = await enviarFormulario('PUT', '/perfil', dados({ texto: 'não deve salvar' }), { conteudo: Buffer.from('GIF89a'), nome: 'a.gif', tipo: 'image/gif' }, token);
        expect(gif.status).toBe(400);

        const grande = Buffer.concat([PNG_VALIDO, Buffer.alloc(5 * 1024 * 1024 + 10)]);
        const g = await enviarFormulario('PUT', '/perfil', dados({ texto: 'não deve salvar' }), { conteudo: grande, nome: 'g.png', tipo: 'image/png' }, token);
        expect(g.status).toBe(413);

        const depois = (await chamar('GET', '/perfil')).dados;
        expect(depois.texto).toBe(antes.texto);
        expect(depois.imagem).toBe(antes.imagem);
        expect(arquivosEnviados()).toHaveLength(1);
    });

    test('removerImagem=true remove a imagem e apaga o arquivo', async () => {
        const r = await enviarFormulario('PUT', '/perfil', dados({ removerImagem: 'true' }), undefined, token);

        expect(r.status).toBe(200);
        expect((await chamar('GET', '/perfil')).dados.imagem).toBeNull();
        expect(arquivosEnviados()).toHaveLength(0);
    });

    test('usuário comum também edita a apresentação (permissão de conteúdo)', async () => {
        const comum = await obterTokenComum();
        const r = await enviarFormulario('PUT', '/perfil', dados({ nome: 'Editado pelo Comum' }), undefined, comum);

        expect(r.status).toBe(200);
        expect((await chamar('GET', '/perfil')).dados.nome).toBe('Editado pelo Comum');
    });
});
