// Funções de apoio usadas pelos arquivos de teste.
import fs from 'node:fs';
import path from 'node:path';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import app from '../src/app.js';
import { conexao } from '../src/config/conexao.js';
import { criarPastaTemporaria } from '../src/config/uploads.js';
import { bimestreModel, usuarioModel } from '../src/models/index.js';

export const EMAIL_TESTE = 'admin@teste.com';   // administrador
export const SENHA_TESTE = 'senha-de-teste-123';
export const EMAIL_COMUM = 'comum@teste.com';   // usuário comum (não administra usuários)
export const SENHA_COMUM = 'senha-comum-123';

let pastaDeImagens;

// Prepara o banco de teste: tabelas, os 4 bimestres, um administrador e um usuário comum.
export async function prepararBanco() {
    // TRAVA DE SEGURANÇA: se a conexão não for SQLite em memória, para tudo
    // antes de mexer em qualquer banco (protege o seu MySQL).
    if (conexao.getDialect() !== 'sqlite') {
        throw new Error('Os testes só podem rodar no SQLite em memória. Abortado para proteger o MySQL.');
    }

    // As imagens dos testes vão para uma pasta temporária (nunca para a pasta uploads de verdade)
    pastaDeImagens = criarPastaTemporaria();
    process.env.UPLOADS_DIR = pastaDeImagens;

    await conexao.sync();
    await bimestreModel.bulkCreate([{ numero: 1 }, { numero: 2 }, { numero: 3 }, { numero: 4 }]);
    await usuarioModel.create({
        nome: 'Administrador de Teste',
        email: EMAIL_TESTE,
        senhaHash: await bcrypt.hash(SENHA_TESTE, 4),
        papel: 'admin'
    });
    await usuarioModel.create({
        nome: 'Usuário Comum',
        email: EMAIL_COMUM,
        senhaHash: await bcrypt.hash(SENHA_COMUM, 4),
        papel: 'usuario'
    });
}

export async function encerrarBanco() {
    await conexao.close();
    // Remove a pasta temporária das imagens de teste
    if (pastaDeImagens && path.basename(pastaDeImagens).startsWith('portfolio-uploads-')) {
        fs.rmSync(pastaDeImagens, { recursive: true, force: true });
    }
}

// Lista os arquivos que existem hoje na pasta de imagens de teste.
export function arquivosEnviados() {
    return fs.readdirSync(pastaDeImagens);
}

// Faz o login e devolve o token JWT (por padrão, do administrador).
export async function obterToken(email = EMAIL_TESTE, senha = SENHA_TESTE) {
    const resposta = await request(app).post('/auth/login').send({ email, senha });
    return resposta.body.token;
}

// Atalho para o token do usuário comum.
export const obterTokenComum = () => obterToken(EMAIL_COMUM, SENHA_COMUM);

// Faz uma chamada na API e devolve { status, dados }.
// Se passar o token, ele vai no cabeçalho "Authorization: Bearer TOKEN".
export async function chamar(metodo, caminho, corpo, token) {
    let pedido = request(app)[metodo.toLowerCase()](caminho);

    if (token) pedido = pedido.set('Authorization', `Bearer ${token}`);
    if (corpo !== undefined) pedido = pedido.send(corpo);

    const resposta = await pedido;
    return { status: resposta.status, dados: resposta.body };
}

// Atalho: devolve só o código HTTP.
export async function statusDe(metodo, caminho, corpo, token) {
    return (await chamar(metodo, caminho, corpo, token)).status;
}

// ---- Imagens de teste (conteúdo mínimo, mas com a "assinatura" correta de cada formato) ----
export const PNG_VALIDO = Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.from('dados-de-imagem-png')
]);
export const JPG_VALIDO = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.from('dados-de-imagem-jpg')]);
export const WEBP_VALIDO = Buffer.concat([
    Buffer.from('RIFF'), Buffer.from([0x10, 0, 0, 0]), Buffer.from('WEBP'), Buffer.from('dados-webp')
]);

// Envia um formulário com arquivo (multipart/form-data), como o site faz com FormData.
// "campos" são os textos do formulário; "arquivo" = { conteudo, nome, tipo } (ou undefined).
export async function enviarFormulario(metodo, caminho, campos, arquivo, token) {
    let pedido = request(app)[metodo.toLowerCase()](caminho);

    if (token) pedido = pedido.set('Authorization', `Bearer ${token}`);

    for (const [chave, valor] of Object.entries(campos)) {
        if (valor !== undefined && valor !== null) pedido = pedido.field(chave, String(valor));
    }

    if (arquivo) {
        pedido = pedido.attach('imagem', arquivo.conteudo, { filename: arquivo.nome, contentType: arquivo.tipo });
    }

    const resposta = await pedido;
    return { status: resposta.status, dados: resposta.body };
}

export { app };
