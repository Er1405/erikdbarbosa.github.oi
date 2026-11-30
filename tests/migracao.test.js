// Testa a atualização de um banco ANTIGO (sem as colunas novas): nada pode ser perdido.
import { describe, test, expect, beforeAll, afterAll } from 'vitest';
import { conexao } from '../src/config/conexao.js';
import { atualizarBanco } from '../src/config/migracoes.js';
import { usuarioModel, bimestreModel } from '../src/models/index.js';

beforeAll(async () => {
    // TRAVA DE SEGURANÇA: só roda no SQLite em memória
    if (conexao.getDialect() !== 'sqlite') {
        throw new Error('Os testes só podem rodar no SQLite em memória.');
    }

    // Cria as tabelas COMO ERAM ANTES (sem usuarios.papel e sem conteudos.imagem), com dados dentro
    await conexao.query(`CREATE TABLE usuarios (
        id INTEGER PRIMARY KEY AUTOINCREMENT, nome VARCHAR(100) NOT NULL, email VARCHAR(150) NOT NULL,
        senhaHash VARCHAR(255) NOT NULL, createdAt DATETIME NOT NULL, updatedAt DATETIME NOT NULL)`);
    await conexao.query(`CREATE TABLE conteudos (
        id INTEGER PRIMARY KEY AUTOINCREMENT, titulo VARCHAR(150) NOT NULL, texto TEXT NOT NULL, evidencia VARCHAR(255),
        materiaId INTEGER NOT NULL, secaoId INTEGER NOT NULL, bimestreId INTEGER, createdAt DATETIME NOT NULL, updatedAt DATETIME NOT NULL)`);
    await conexao.query('CREATE TABLE bimestres (id INTEGER PRIMARY KEY AUTOINCREMENT, numero INTEGER NOT NULL UNIQUE)');

    const agora = "'2026-01-10 10:00:00'";
    await conexao.query(`INSERT INTO usuarios (nome, email, senhaHash, createdAt, updatedAt) VALUES
        ('Dono do Portfólio', 'dono@escola.com', '$2b$10$hashantigo1', ${agora}, ${agora}),
        ('Segundo Usuário', 'segundo@escola.com', '$2b$10$hashantigo2', ${agora}, ${agora})`);
    await conexao.query(`INSERT INTO conteudos (titulo, texto, evidencia, materiaId, secaoId, bimestreId, createdAt, updatedAt)
        VALUES ('Resumo antigo', 'Texto antigo do aluno', 'https://exemplo.com', 1, 1, 1, ${agora}, ${agora})`);
    await conexao.query('INSERT INTO bimestres (numero) VALUES (1), (3)');
});

afterAll(async () => {
    await conexao.close();
});

describe('atualizarBanco() em um banco antigo', () => {
    let primeiraVez;

    test('adiciona as colunas novas e informa o que fez', async () => {
        primeiraVez = await atualizarBanco();

        const usuarios = await conexao.getQueryInterface().describeTable('usuarios');
        const conteudos = await conexao.getQueryInterface().describeTable('conteudos');

        expect(usuarios.papel).toBeDefined();
        expect(conteudos.imagem).toBeDefined();
        expect(primeiraVez.length).toBeGreaterThan(0);
    });

    test('o usuário MAIS ANTIGO vira administrador e os outros ficam como usuário comum', async () => {
        const todos = await usuarioModel.findAll({ order: [['id', 'ASC']] });

        expect(todos.map((u) => [u.email, u.papel])).toEqual([
            ['dono@escola.com', 'admin'],
            ['segundo@escola.com', 'usuario']
        ]);
    });

    test('os dados antigos continuam EXATAMENTE como estavam', async () => {
        const [usuarios] = await conexao.query('SELECT nome, email, senhaHash FROM usuarios ORDER BY id');
        expect(usuarios).toEqual([
            { nome: 'Dono do Portfólio', email: 'dono@escola.com', senhaHash: '$2b$10$hashantigo1' },
            { nome: 'Segundo Usuário', email: 'segundo@escola.com', senhaHash: '$2b$10$hashantigo2' }
        ]);

        const [conteudos] = await conexao.query('SELECT titulo, texto, evidencia, imagem FROM conteudos');
        expect(conteudos).toEqual([
            { titulo: 'Resumo antigo', texto: 'Texto antigo do aluno', evidencia: 'https://exemplo.com', imagem: null }
        ]);
    });

    test('cria só os bimestres que faltavam e preserva os existentes', async () => {
        // cada item é [id, numero], em ordem de bimestre
        const bimestres = (await bimestreModel.findAll({ order: [['numero', 'ASC']] })).map((b) => [b.id, b.numero]);

        // os antigos (id 1 = 1º bimestre, id 2 = 3º bimestre) mantêm o id; só o 2º e o 4º foram criados (ids 3 e 4)
        expect(bimestres).toEqual([[1, 1], [3, 2], [2, 3], [4, 4]]);
    });

    test('rodar de novo não faz nada (pode ser executado a cada início do servidor)', async () => {
        expect(await atualizarBanco()).toEqual([]);
    });

    test('não promove ninguém de novo: se o dono virar usuário comum, continua assim', async () => {
        await usuarioModel.update({ papel: 'usuario' }, { where: { email: 'dono@escola.com' } });
        await atualizarBanco();

        const dono = await usuarioModel.findOne({ where: { email: 'dono@escola.com' } });
        expect(dono.papel).toBe('usuario');
    });
});
