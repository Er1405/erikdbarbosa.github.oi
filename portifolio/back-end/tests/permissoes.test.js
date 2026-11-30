// Testes de permissões: o que o visitante (sem login) e o usuário autenticado podem fazer.
import { describe, test, expect, beforeAll, afterAll } from 'vitest';
import {
    prepararBanco, encerrarBanco, obterToken, chamar, statusDe
} from './ajuda.js';

let token; // token do usuário autenticado
const id = {}; // ids criados no banco de teste

beforeAll(async () => {
    await prepararBanco();
    token = await obterToken();

    // Dados de base criados com login (para o visitante tentar mexer neles)
    id.sesi = (await chamar('POST', '/instituicoes', { nome: 'SESI' }, token)).dados.id;
    id.materia = (await chamar('POST', '/materias', { nome: 'Matemática', instituicaoId: id.sesi }, token)).dados.id;
    id.secao = (await chamar('POST', '/secoes', { nome: 'Quem Sou Eu?', tipo: 'anual', instituicaoId: id.sesi }, token)).dados.id;
    id.conteudo = (await chamar('POST', '/conteudos', {
        titulo: 'Texto inicial', texto: 'Resposta inicial', materiaId: id.materia, secaoId: id.secao
    }, token)).dados.id;
});

afterAll(encerrarBanco);

describe('Visitante (sem login)', () => {
    test.each(['/instituicoes', '/materias', '/secoes', '/conteudos', '/bimestres'])(
        'consegue listar %s',
        async (rota) => {
            const r = await chamar('GET', rota);

            expect(r.status).toBe(200);
            expect(Array.isArray(r.dados)).toBe(true);
        }
    );

    test('vê os dados cadastrados', async () => {
        expect((await chamar('GET', '/instituicoes')).dados).toHaveLength(1);
        expect((await chamar('GET', '/materias')).dados[0].nome).toBe('Matemática');
        expect((await chamar('GET', '/secoes')).dados[0].nome).toBe('Quem Sou Eu?');
        expect((await chamar('GET', '/conteudos')).dados[0].texto).toBe('Resposta inicial');
    });

    test.each([
        ['instituição', '/instituicoes', { nome: 'Nova' }],
        ['matéria', '/materias', { nome: 'Física', instituicaoId: 1 }],
        ['seção', '/secoes', { nome: 'Nova', tipo: 'anual', instituicaoId: 1 }],
        ['conteúdo', '/conteudos', { titulo: 'Novo', texto: 'x', materiaId: 1, secaoId: 1 }]
    ])('não consegue cadastrar %s (401)', async (nome, rota, corpo) => {
        expect(await statusDe('POST', rota, corpo)).toBe(401);
    });

    test.each([
        ['instituição', '/instituicoes/1', { nome: 'Alterada' }],
        ['matéria', '/materias/1', { nome: 'Alterada', instituicaoId: 1 }],
        ['seção', '/secoes/1', { nome: 'Alterada', tipo: 'anual' }],
        ['conteúdo', '/conteudos/1', { titulo: 'Alterado', texto: 'x', materiaId: 1, secaoId: 1 }]
    ])('não consegue editar %s (401)', async (nome, rota, corpo) => {
        expect(await statusDe('PUT', rota, corpo)).toBe(401);
    });

    test.each([
        ['instituição', '/instituicoes/1'],
        ['matéria', '/materias/1'],
        ['seção', '/secoes/1'],
        ['conteúdo', '/conteudos/1']
    ])('não consegue excluir %s (401)', async (nome, rota) => {
        expect(await statusDe('DELETE', rota)).toBe(401);
    });

    test('PATCH também não é permitido sem login', async () => {
        const r = await chamar('PATCH', '/conteudos/1', { titulo: 'x' });
        expect([401, 404]).toContain(r.status); // não existe rota PATCH; nunca pode devolver sucesso
    });

    test('nada foi alterado depois das tentativas do visitante', async () => {
        expect((await chamar('GET', '/instituicoes')).dados).toHaveLength(1);
        expect((await chamar('GET', '/materias')).dados).toHaveLength(1);
        expect((await chamar('GET', '/secoes')).dados).toHaveLength(1);

        const conteudos = (await chamar('GET', '/conteudos')).dados;
        expect(conteudos).toHaveLength(1);
        expect(conteudos[0].titulo).toBe('Texto inicial');
    });

    test('o visitante é bloqueado antes da validação (401 e não 400)', async () => {
        expect(await statusDe('POST', '/instituicoes', { nome: '' })).toBe(401);
    });
});

describe('Usuário autenticado', () => {
    test('instituições: cadastra, edita e exclui', async () => {
        const criada = await chamar('POST', '/instituicoes', { nome: 'SENAI' }, token);
        expect(criada.status).toBe(201);

        const editada = await chamar('PUT', `/instituicoes/${criada.dados.id}`, { nome: 'SENAI Informática' }, token);
        expect(editada.status).toBe(200);

        expect(await statusDe('DELETE', `/instituicoes/${criada.dados.id}`, undefined, token)).toBe(200);
    });

    test('matérias: cadastra, edita e exclui', async () => {
        const criada = await chamar('POST', '/materias', { nome: 'Linguagens', instituicaoId: id.sesi }, token);
        expect(criada.status).toBe(201);

        const editada = await chamar('PUT', `/materias/${criada.dados.id}`, { nome: 'Linguagens e Códigos', instituicaoId: id.sesi }, token);
        expect(editada.status).toBe(200);

        expect(await statusDe('DELETE', `/materias/${criada.dados.id}`, undefined, token)).toBe(200);
    });

    test('seções: cadastra, edita e exclui', async () => {
        const criada = await chamar('POST', '/secoes', { nome: 'Reflexão Crítica', tipo: 'anual', instituicaoId: id.sesi }, token);
        expect(criada.status).toBe(201);

        const editada = await chamar('PUT', `/secoes/${criada.dados.id}`, { nome: 'Reflexão Crítica 2', tipo: 'anual' }, token);
        expect(editada.status).toBe(200);

        expect(await statusDe('DELETE', `/secoes/${criada.dados.id}`, undefined, token)).toBe(200);
    });

    test('conteúdos: cadastra, edita e exclui', async () => {
        const novaSecao = (await chamar('POST', '/secoes', { nome: 'Aprendizados', tipo: 'anual', instituicaoId: id.sesi }, token)).dados.id;
        const criado = await chamar('POST', '/conteudos', {
            titulo: 'Meu texto', texto: 'Minha resposta', materiaId: id.materia, secaoId: novaSecao
        }, token);
        expect(criado.status).toBe(201);

        const editado = await chamar('PUT', `/conteudos/${criado.dados.id}`, {
            titulo: 'Meu texto editado', texto: 'Resposta nova', materiaId: id.materia, secaoId: novaSecao
        }, token);
        expect(editado.status).toBe(200);

        expect(await statusDe('DELETE', `/conteudos/${criado.dados.id}`, undefined, token)).toBe(200);
    });

    test('depois de logado, as validações continuam valendo (400)', async () => {
        expect(await statusDe('POST', '/instituicoes', { nome: '' }, token)).toBe(400);
    });
});
