// Testes do envio de imagens nos conteúdos (Multer): cadastrar, validar, substituir, remover e excluir.
import { describe, test, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import {
    app, prepararBanco, encerrarBanco, obterToken, obterTokenComum, chamar, statusDe,
    enviarFormulario, arquivosEnviados, PNG_VALIDO, JPG_VALIDO, WEBP_VALIDO
} from './ajuda.js';

let token;
const id = {};

// Campos básicos de um conteúdo (a seção "Quem Sou Eu?" é anual, então não precisa de bimestre)
const campos = (extra = {}) => ({
    titulo: 'Conteúdo com imagem', texto: 'Texto do conteúdo', materiaId: id.materia, secaoId: id.secao, ...extra
});
const png = (nome = 'foto.png') => ({ conteudo: PNG_VALIDO, nome, tipo: 'image/png' });

// Confere que nenhum arquivo novo foi gravado na pasta de imagens
const naoDeveCriarNada = async (antes) => {
    expect(arquivosEnviados()).toHaveLength(antes);
};

// Cadastra um conteúdo com imagem (cada teste usa uma matéria diferente para não dar "duplicado")
let contadorMateria = 0;
async function cadastrarComImagem(arquivo = png()) {
    contadorMateria += 1;
    const materia = (await chamar('POST', '/materias', { nome: `Matéria ${contadorMateria}`, instituicaoId: id.sesi }, token)).dados.id;
    return enviarFormulario('POST', '/conteudos', campos({ materiaId: materia }), arquivo, token);
}

beforeAll(async () => {
    await prepararBanco();
    token = await obterToken();
    id.sesi = (await chamar('POST', '/instituicoes', { nome: 'SESI' }, token)).dados.id;
    id.materia = (await chamar('POST', '/materias', { nome: 'Matemática', instituicaoId: id.sesi }, token)).dados.id;
    id.secao = (await chamar('POST', '/secoes', { nome: 'Quem Sou Eu?', tipo: 'anual', instituicaoId: id.sesi }, token)).dados.id;
});

afterAll(encerrarBanco);

describe('Cadastrar conteúdo', () => {
    test('sem imagem (formulário multipart) funciona e a imagem fica vazia', async () => {
        const r = await enviarFormulario('POST', '/conteudos', campos(), undefined, token);

        expect(r.status).toBe(201);
        expect(r.dados.imagem).toBeNull();
        expect(arquivosEnviados()).toHaveLength(0);
        id.semImagem = r.dados.id;
    });

    test('sem imagem (JSON, como antes) continua funcionando', async () => {
        const materia = (await chamar('POST', '/materias', { nome: 'Outra Matéria JSON', instituicaoId: id.sesi }, token)).dados.id;
        const r = await chamar('POST', '/conteudos', { titulo: 'Em JSON', texto: 'x', materiaId: materia, secaoId: id.secao }, token);

        expect(r.status).toBe(201);
        expect(r.dados.imagem).toBeNull();
    });

    test.each([
        ['PNG', PNG_VALIDO, 'foto.png', 'image/png', '.png'],
        ['JPG', JPG_VALIDO, 'foto.jpg', 'image/jpeg', '.jpg'],
        ['JPEG', JPG_VALIDO, 'foto.jpeg', 'image/jpeg', '.jpg'],
        ['WEBP', WEBP_VALIDO, 'foto.webp', 'image/webp', '.webp']
    ])('com imagem %s válida: salva o arquivo e guarda só o caminho no banco', async (nome, conteudo, arquivo, tipo, extensao) => {
        const r = await cadastrarComImagem({ conteudo, nome: arquivo, tipo });

        expect(r.status).toBe(201);
        expect(r.dados.imagem).toMatch(new RegExp(`^/uploads/[0-9a-f-]{36}\\${extensao}$`));
        expect(arquivosEnviados()).toContain(r.dados.imagem.replace('/uploads/', ''));
    });

    test('o nome do arquivo é sorteado (o nome original, mesmo malicioso, não é usado)', async () => {
        const r = await cadastrarComImagem(png('../../../etc/passwd.png'));

        expect(r.status).toBe(201);
        expect(r.dados.imagem).not.toContain('passwd');
        expect(r.dados.imagem).not.toContain('..');
    });
});

describe('Exibir imagens cadastradas (público)', () => {
    test('a imagem fica disponível para qualquer pessoa, sem login, com o conteúdo correto', async () => {
        const criado = await cadastrarComImagem();
        const resposta = await request(app).get(criado.dados.imagem);

        expect(resposta.status).toBe(200);
        expect(resposta.headers['content-type']).toBe('image/png');
        expect(resposta.headers['x-content-type-options']).toBe('nosniff');
        expect(Buffer.compare(resposta.body, PNG_VALIDO)).toBe(0);
        id.comImagem = criado.dados;
    });

    test('a listagem pública de conteúdos traz o caminho da imagem', async () => {
        const lista = (await chamar('GET', '/conteudos')).dados;
        const item = lista.find((c) => c.id === id.comImagem.id);

        expect(item.imagem).toBe(id.comImagem.imagem);
    });

    test('a imagem continua disponível em uma nova instância do servidor (arquivo no disco)', async () => {
        const { vi } = await import('vitest');
        vi.resetModules();
        const { default: novoApp } = await import('../src/app.js');
        const { conexao: novaConexao } = await import('../src/config/conexao.js');

        const resposta = await request(novoApp).get(id.comImagem.imagem);
        await novaConexao.close();

        expect(resposta.status).toBe(200);
        expect(Buffer.compare(resposta.body, PNG_VALIDO)).toBe(0);
    });

    test('imagem que não existe devolve 404 e não é possível sair da pasta uploads', async () => {
        expect((await request(app).get('/uploads/nao-existe.png')).status).toBe(404);
        expect((await request(app).get('/uploads/..%2f..%2fpackage.json')).status).not.toBe(200);
        expect((await request(app).get('/uploads/')).status).toBe(404); // sem listar a pasta
    });
});

describe('Validações da imagem (backend)', () => {
    test('formatos não permitidos são recusados (GIF, SVG, PDF, TXT, EXE)', async () => {
        const antes = arquivosEnviados().length;
        const invalidos = [
            { conteudo: Buffer.from('GIF89a....'), nome: 'a.gif', tipo: 'image/gif' },
            { conteudo: Buffer.from('<svg></svg>'), nome: 'a.svg', tipo: 'image/svg+xml' },
            { conteudo: Buffer.from('%PDF-1.4'), nome: 'a.pdf', tipo: 'application/pdf' },
            { conteudo: Buffer.from('texto'), nome: 'a.txt', tipo: 'text/plain' },
            { conteudo: Buffer.from('MZ....'), nome: 'a.exe', tipo: 'application/octet-stream' }
        ];

        for (const arquivo of invalidos) {
            const r = await enviarFormulario('POST', '/conteudos', campos(), arquivo, token);
            expect(r.status).toBe(400);
            expect(r.dados.mensagem).toMatch(/Formato de imagem não permitido/);
        }
        await naoDeveCriarNada(antes);
    });

    test('tipo de imagem correto, mas extensão errada (foto.exe com image/png) é recusado', async () => {
        const r = await enviarFormulario('POST', '/conteudos', campos(), { conteudo: PNG_VALIDO, nome: 'foto.exe', tipo: 'image/png' }, token);
        expect(r.status).toBe(400);
    });

    test('arquivo disfarçado (diz ser PNG, mas o conteúdo não é imagem) é recusado e apagado', async () => {
        const antes = arquivosEnviados().length;
        const r = await enviarFormulario('POST', '/conteudos', campos(), {
            conteudo: Buffer.from('<?php echo "isto não é uma imagem"; ?>'), nome: 'foto.png', tipo: 'image/png'
        }, token);

        expect(r.status).toBe(400);
        expect(r.dados.mensagem).toMatch(/não é uma imagem válida/);
        await naoDeveCriarNada(antes);
    });

    test('imagem maior que 5 MB é recusada (413) e nenhum arquivo sobra', async () => {
        const antes = arquivosEnviados().length;
        const grande = Buffer.concat([PNG_VALIDO, Buffer.alloc(5 * 1024 * 1024 + 10)]);
        const r = await enviarFormulario('POST', '/conteudos', campos(), { conteudo: grande, nome: 'grande.png', tipo: 'image/png' }, token);

        expect(r.status).toBe(413);
        expect(r.dados.mensagem).toMatch(/5 MB/);
        await naoDeveCriarNada(antes);
    });

    test('imagem de exatamente 5 MB é aceita (o limite é inclusivo)', async () => {
        const limite = Buffer.concat([PNG_VALIDO, Buffer.alloc(5 * 1024 * 1024 - PNG_VALIDO.length)]);
        const r = await cadastrarComImagem({ conteudo: limite, nome: 'limite.png', tipo: 'image/png' });
        expect(r.status).toBe(201);
    });

    test('arquivo em campo com outro nome é recusado (só vale o campo "imagem")', async () => {
        const antes = arquivosEnviados().length;
        const r = await request(app)
            .post('/conteudos')
            .set('Authorization', `Bearer ${token}`)
            .field('titulo', 'x')
            .attach('arquivo', PNG_VALIDO, { filename: 'a.png', contentType: 'image/png' });

        expect(r.status).toBe(400);
        await naoDeveCriarNada(antes);
    });

    test('se o cadastro é recusado (conteúdo duplicado), a imagem enviada não fica solta', async () => {
        const antes = arquivosEnviados().length;
        // id.materia + id.secao já tem o conteúdo "sem imagem" cadastrado acima
        const r = await enviarFormulario('POST', '/conteudos', campos({ titulo: 'Duplicado' }), png(), token);

        expect(r.status).toBe(409);
        await naoDeveCriarNada(antes);
    });
});

describe('Visitante e imagens', () => {
    test('visitante NÃO consegue enviar imagem (401) e nada é gravado no servidor', async () => {
        const antes = arquivosEnviados().length;
        const r = await enviarFormulario('POST', '/conteudos', campos(), png());

        expect(r.status).toBe(401);
        await naoDeveCriarNada(antes);
    });

    test('visitante NÃO consegue substituir (PUT) nem excluir (DELETE) conteúdo com imagem', async () => {
        const antes = arquivosEnviados().length;

        expect((await enviarFormulario('PUT', `/conteudos/${id.comImagem.id}`, campos(), png())).status).toBe(401);
        expect(await statusDe('DELETE', `/conteudos/${id.comImagem.id}`)).toBe(401);
        await naoDeveCriarNada(antes);

        const lista = (await chamar('GET', '/conteudos')).dados;
        expect(lista.find((c) => c.id === id.comImagem.id).imagem).toBe(id.comImagem.imagem);
    });

    test('token inválido também não envia imagem', async () => {
        const antes = arquivosEnviados().length;
        const r = await enviarFormulario('POST', '/conteudos', campos(), png(), 'token-falso');

        expect(r.status).toBe(401);
        await naoDeveCriarNada(antes);
    });

    test('usuário comum (com login) consegue enviar imagem', async () => {
        const comum = await obterTokenComum();
        const materia = (await chamar('POST', '/materias', { nome: 'Matéria do Comum', instituicaoId: id.sesi }, comum)).dados.id;
        const r = await enviarFormulario('POST', '/conteudos', campos({ materiaId: materia }), png(), comum);

        expect(r.status).toBe(201);
        expect(r.dados.imagem).toMatch(/^\/uploads\//);
    });
});

describe('Editar conteúdo: manter, substituir e remover a imagem', () => {
    let conteudo;
    let materiaEdicao;

    beforeAll(async () => {
        const criado = await cadastrarComImagem({ conteudo: PNG_VALIDO, nome: 'original.png', tipo: 'image/png' });
        conteudo = criado.dados;
        materiaEdicao = conteudo.materiaId;
    });

    const editar = (extra, arquivo) =>
        enviarFormulario('PUT', `/conteudos/${conteudo.id}`, campos({ materiaId: materiaEdicao, titulo: 'Editado', ...extra }), arquivo, token);

    test('editar só o texto mantém a imagem atual', async () => {
        const r = await editar({ texto: 'Novo texto' });

        expect(r.status).toBe(200);
        expect(r.dados.conteudo.imagem).toBe(conteudo.imagem);
        expect(arquivosEnviados()).toContain(conteudo.imagem.replace('/uploads/', ''));
    });

    test('enviar nova imagem SUBSTITUI a antiga e apaga o arquivo antigo', async () => {
        const r = await editar({}, { conteudo: JPG_VALIDO, nome: 'nova.jpg', tipo: 'image/jpeg' });

        expect(r.status).toBe(200);
        expect(r.dados.conteudo.imagem).not.toBe(conteudo.imagem);
        expect(r.dados.conteudo.imagem).toMatch(/\.jpg$/);
        expect(arquivosEnviados()).not.toContain(conteudo.imagem.replace('/uploads/', '')); // antigo apagado
        expect(arquivosEnviados()).toContain(r.dados.conteudo.imagem.replace('/uploads/', ''));
        conteudo = { ...conteudo, imagem: r.dados.conteudo.imagem };
    });

    test('edição recusada com imagem nova não troca nem apaga nada', async () => {
        const antes = arquivosEnviados().length;
        const r = await editar({ titulo: '' }, png()); // título vazio -> 400

        expect(r.status).toBe(400);
        expect(arquivosEnviados()).toHaveLength(antes);
        expect(arquivosEnviados()).toContain(conteudo.imagem.replace('/uploads/', ''));
    });

    test('removerImagem=true remove a imagem do conteúdo e apaga o arquivo', async () => {
        const r = await editar({ removerImagem: 'true' });

        expect(r.status).toBe(200);
        expect(r.dados.conteudo.imagem).toBeNull();
        expect(arquivosEnviados()).not.toContain(conteudo.imagem.replace('/uploads/', ''));
    });

    test('depois de remover, é possível adicionar outra imagem', async () => {
        const r = await editar({}, png('de-novo.png'));

        expect(r.status).toBe(200);
        expect(r.dados.conteudo.imagem).toMatch(/\.png$/);
        conteudo = { ...conteudo, imagem: r.dados.conteudo.imagem };
    });

    test('excluir o conteúdo apaga também o arquivo da imagem', async () => {
        expect(arquivosEnviados()).toContain(conteudo.imagem.replace('/uploads/', ''));

        expect(await statusDe('DELETE', `/conteudos/${conteudo.id}`, undefined, token)).toBe(200);
        expect(arquivosEnviados()).not.toContain(conteudo.imagem.replace('/uploads/', ''));
    });

    test('no fim, não restam arquivos sem uso: cada arquivo pertence a um conteúdo', async () => {
        const emUso = (await chamar('GET', '/conteudos')).dados.filter((c) => c.imagem).map((c) => c.imagem.replace('/uploads/', ''));
        expect(arquivosEnviados().sort()).toEqual(emUso.sort());
    });
});
