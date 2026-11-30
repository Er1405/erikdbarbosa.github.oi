// Testes das regras do portfólio (usuário autenticado fazendo as alterações).
import { describe, test, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { prepararBanco, encerrarBanco, obterToken, chamar, app } from './ajuda.js';

let token;
const id = {}; // ids criados durante os testes

// Atalhos que já enviam o token do usuário logado
const enviar = (metodo, caminho, corpo) => chamar(metodo, caminho, corpo, token);
const codigo = async (metodo, caminho, corpo) => (await enviar(metodo, caminho, corpo)).status;

beforeAll(async () => {
    await prepararBanco();
    token = await obterToken();

    id.sesi = (await enviar('POST', '/instituicoes', { nome: 'SESI' })).dados.id;
    id.senai = (await enviar('POST', '/instituicoes', { nome: 'SENAI' })).dados.id;

    id.mat = (await enviar('POST', '/materias', { nome: 'Matemática', instituicaoId: id.sesi })).dados.id;
    id.ling = (await enviar('POST', '/materias', { nome: 'Linguagens', instituicaoId: id.sesi })).dados.id;
    id.bd = (await enviar('POST', '/materias', { nome: 'Banco de Dados', instituicaoId: id.senai })).dados.id;

    id.fundamentos = (await enviar('POST', '/secoes', { nome: 'Fundamentos Teóricos', tipo: 'bimestral', instituicaoId: id.sesi })).dados.id;
    id.quemSou = (await enviar('POST', '/secoes', { nome: 'Quem Sou Eu?', tipo: 'anual', instituicaoId: id.sesi })).dados.id;
    id.secaoSenai = (await enviar('POST', '/secoes', { nome: 'Seção do SENAI', tipo: 'anual', instituicaoId: id.senai })).dados.id;

    const bimestres = (await chamar('GET', '/bimestres')).dados;
    id.bim1 = bimestres[0].id;
    id.bim2 = bimestres[1].id;
});

afterAll(encerrarBanco);

describe('Instituições', () => {
    test('nome vazio, curto ou duplicado é recusado', async () => {
        expect(await codigo('POST', '/instituicoes', { nome: '  ' })).toBe(400);
        expect(await codigo('POST', '/instituicoes', { nome: 'A' })).toBe(400);
        expect(await codigo('POST', '/instituicoes', { nome: 'SESI' })).toBe(409);
    });

    test('não exclui instituição que tem matérias ou seções', async () => {
        expect(await codigo('DELETE', `/instituicoes/${id.sesi}`)).toBe(409);
    });

    test('id inexistente devolve 404 e id inválido devolve 400', async () => {
        expect(await codigo('PUT', '/instituicoes/9999', { nome: 'Qualquer' })).toBe(404);
        expect(await codigo('DELETE', '/instituicoes/abc')).toBe(400);
    });
});

describe('Matérias', () => {
    test('duplicada na mesma instituição é recusada, mas pode existir em outra', async () => {
        expect(await codigo('POST', '/materias', { nome: 'Matemática', instituicaoId: id.sesi })).toBe(409);

        const emOutra = await enviar('POST', '/materias', { nome: 'Matemática', instituicaoId: id.senai });
        expect(emOutra.status).toBe(201);
        await enviar('DELETE', `/materias/${emOutra.dados.id}`);
    });

    test('sem nome, sem instituição ou com instituição inexistente é recusada', async () => {
        expect(await codigo('POST', '/materias', { instituicaoId: id.sesi })).toBe(400);
        expect(await codigo('POST', '/materias', { nome: 'Física' })).toBe(400);
        expect(await codigo('POST', '/materias', { nome: 'Física', instituicaoId: 999 })).toBe(404);
    });

    test('a listagem mostra a instituição de cada matéria (relacionamento)', async () => {
        const lista = (await chamar('GET', '/materias')).dados;
        const bd = lista.find((m) => m.id === id.bd);

        expect(bd.instituicao.nome).toBe('SENAI');
    });
});

describe('Seções', () => {
    test('tipo inválido, sem instituição e duplicada são recusados', async () => {
        expect(await codigo('POST', '/secoes', { nome: 'Teste', tipo: 'semestral', instituicaoId: id.sesi })).toBe(400);
        expect(await codigo('POST', '/secoes', { nome: 'Teste', tipo: 'anual' })).toBe(400);
        expect(await codigo('POST', '/secoes', { nome: 'Quem Sou Eu?', tipo: 'anual', instituicaoId: id.sesi })).toBe(409);
    });
});

describe('Bimestres', () => {
    test('a API lista os 4 bimestres em ordem', async () => {
        const r = await chamar('GET', '/bimestres');

        expect(r.status).toBe(200);
        expect(r.dados.map((b) => b.numero)).toEqual([1, 2, 3, 4]);
    });
});

describe('Conteúdos: SESI e SENAI separados', () => {
    test('matéria e seção de instituições diferentes são recusadas', async () => {
        const r = await enviar('POST', '/conteudos', { titulo: 'Teste', texto: 'Texto', materiaId: id.mat, secaoId: id.secaoSenai });

        expect(r.status).toBe(400);
        expect(r.dados.mensagem).toMatch(/mesma instituição/);
    });

    test('SENAI funciona de forma separada do SESI', async () => {
        const r = await enviar('POST', '/conteudos', { titulo: 'Modelagem', texto: 'Texto do SENAI', materiaId: id.bd, secaoId: id.secaoSenai });
        expect(r.status).toBe(201);
    });
});

describe('Conteúdos: bimestre (anual x bimestral)', () => {
    const base = () => ({ titulo: 'Teste', texto: 'Texto', materiaId: id.mat, secaoId: id.fundamentos });

    test('seção bimestral exige um bimestre válido', async () => {
        expect(await codigo('POST', '/conteudos', base())).toBe(400); // sem bimestre
        expect(await codigo('POST', '/conteudos', { ...base(), bimestreId: 'abc' })).toBe(400); // inválido
        expect(await codigo('POST', '/conteudos', { ...base(), bimestreId: 0 })).toBe(400); // zero
        expect(await codigo('POST', '/conteudos', { ...base(), bimestreId: 99 })).toBe(404); // não existe
    });

    test('seção bimestral aceita bimestre válido', async () => {
        const r = await enviar('POST', '/conteudos', { ...base(), titulo: 'Funções', bimestreId: id.bim1 });

        expect(r.status).toBe(201);
        expect(r.dados.bimestreId).toBe(id.bim1);
        id.contBimestral = r.dados.id;
    });

    test('seção anual não precisa de bimestre (fica null)', async () => {
        const r = await enviar('POST', '/conteudos', { titulo: 'Quem sou eu', texto: 'Texto anual', materiaId: id.mat, secaoId: id.quemSou });

        expect(r.status).toBe(201);
        expect(r.dados.bimestreId).toBeNull();
        id.contAnual = r.dados.id;
    });

    test('seção anual ignora um bimestre enviado por engano', async () => {
        const r = await enviar('POST', '/conteudos', {
            titulo: 'Quem sou eu', texto: 'Texto', materiaId: id.ling, secaoId: id.quemSou, bimestreId: id.bim2
        });

        expect(r.status).toBe(201);
        expect(r.dados.bimestreId).toBeNull();
    });
});

describe('Conteúdos: duplicados', () => {
    test('mesma matéria + seção + bimestre é recusado', async () => {
        const r = await enviar('POST', '/conteudos', {
            titulo: 'Outro título', texto: 'Outro texto', materiaId: id.mat, secaoId: id.fundamentos, bimestreId: id.bim1
        });
        expect(r.status).toBe(409);
    });

    test('seção anual: mesma matéria + seção é recusado', async () => {
        expect(await codigo('POST', '/conteudos', { titulo: 'Outro', texto: 'Outro', materiaId: id.mat, secaoId: id.quemSou })).toBe(409);
    });

    test('a mesma matéria e seção em OUTRO bimestre é permitida', async () => {
        const r = await enviar('POST', '/conteudos', {
            titulo: 'Funções 2', texto: 'Texto', materiaId: id.mat, secaoId: id.fundamentos, bimestreId: id.bim2
        });

        expect(r.status).toBe(201);
        id.contBimestre2 = r.dados.id;
    });
});

describe('Conteúdos: campos e listagem', () => {
    test('título, texto e evidência inválidos são recusados', async () => {
        const base = { titulo: 'Título', texto: 'Texto', materiaId: id.bd, secaoId: id.secaoSenai };

        expect(await codigo('POST', '/conteudos', { ...base, titulo: '' })).toBe(400);
        expect(await codigo('POST', '/conteudos', { ...base, titulo: 'A' })).toBe(400);
        expect(await codigo('POST', '/conteudos', { ...base, texto: '   ' })).toBe(400);
        expect(await codigo('POST', '/conteudos', { ...base, evidencia: 123 })).toBe(400);
        expect(await codigo('POST', '/conteudos', { ...base, evidencia: 'x'.repeat(256) })).toBe(400);
    });

    test('sem corpo na requisição devolve 400 (e não erro 500)', async () => {
        const r = await request(app).post('/conteudos').set('Authorization', `Bearer ${token}`);
        expect(r.status).toBe(400);
    });

    test('a listagem traz matéria, instituição, seção e bimestre (relacionamentos)', async () => {
        const lista = (await chamar('GET', '/conteudos')).dados;

        const bimestral = lista.find((c) => c.id === id.contBimestral);
        expect(bimestral.materia.nome).toBe('Matemática');
        expect(bimestral.materia.instituicao.nome).toBe('SESI');
        expect(bimestral.secao.nome).toBe('Fundamentos Teóricos');
        expect(bimestral.bimestre.numero).toBe(1);

        expect(lista.find((c) => c.id === id.contAnual).bimestre).toBeNull();
    });
});

describe('Conteúdos: edição', () => {
    test('editar a si mesmo funciona e não conta como duplicado', async () => {
        const r = await enviar('PUT', `/conteudos/${id.contBimestral}`, {
            titulo: 'Funções (editado)', texto: 'Texto novo', materiaId: id.mat, secaoId: id.fundamentos, bimestreId: id.bim1
        });

        expect(r.status).toBe(200);
        expect(r.dados.conteudo.titulo).toBe('Funções (editado)');
    });

    test('editar para ficar igual a outro conteúdo é recusado', async () => {
        const r = await enviar('PUT', `/conteudos/${id.contBimestre2}`, {
            titulo: 'Funções 2', texto: 'Texto', materiaId: id.mat, secaoId: id.fundamentos, bimestreId: id.bim1
        });
        expect(r.status).toBe(409);
    });

    test('editar trocando para seção de outra instituição é recusado', async () => {
        expect(await codigo('PUT', `/conteudos/${id.contAnual}`, {
            titulo: 'Quem sou eu', texto: 'Texto', materiaId: id.mat, secaoId: id.secaoSenai
        })).toBe(400);
    });

    test('id inexistente devolve 404 e id inválido devolve 400', async () => {
        const corpo = { titulo: 'Teste', texto: 'Texto', materiaId: id.mat, secaoId: id.quemSou };

        expect(await codigo('PUT', '/conteudos/9999', corpo)).toBe(404);
        expect(await codigo('PUT', '/conteudos/abc', corpo)).toBe(400);
    });
});

describe('Proteções de exclusão e de troca de dados', () => {
    test('não exclui matéria, seção ou instituição que têm vínculos', async () => {
        expect(await codigo('DELETE', `/materias/${id.mat}`)).toBe(409);
        expect(await codigo('DELETE', `/secoes/${id.fundamentos}`)).toBe(409);
        expect(await codigo('DELETE', `/instituicoes/${id.sesi}`)).toBe(409);
    });

    test('não troca o tipo da seção nem a instituição da matéria quando há conteúdos', async () => {
        expect(await codigo('PUT', `/secoes/${id.fundamentos}`, { nome: 'Fundamentos Teóricos', tipo: 'anual' })).toBe(409);
        expect(await codigo('PUT', `/materias/${id.mat}`, { nome: 'Matemática', instituicaoId: id.senai })).toBe(409);
    });

    test('excluir conteúdo funciona e um segundo pedido devolve 404', async () => {
        expect(await codigo('DELETE', `/conteudos/${id.contBimestre2}`)).toBe(200);
        expect(await codigo('DELETE', `/conteudos/${id.contBimestre2}`)).toBe(404);
        expect(await codigo('DELETE', '/conteudos/abc')).toBe(400);
    });
});

describe('Geral', () => {
    test('rota inexistente devolve 404 e /api/status responde', async () => {
        expect((await chamar('GET', '/rota-que-nao-existe')).status).toBe(404);

        const status = await chamar('GET', '/api/status');
        expect(status.status).toBe(200);
        expect(status.dados.mensagem).toMatch(/funcionando/);
    });

    test('JSON inválido devolve 400 (e não erro 500)', async () => {
        const r = await request(app)
            .post('/instituicoes')
            .set('Authorization', `Bearer ${token}`)
            .set('Content-Type', 'application/json')
            .send('{ isso não é json');

        expect(r.status).toBe(400);
    });
});
