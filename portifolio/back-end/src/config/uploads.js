
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';

export const TAMANHO_MAXIMO = 5 * 1024 * 1024;

export const FORMATOS_ACEITOS = {
    'image/jpeg': '.jpg',
    'image/png': '.png',
    'image/webp': '.webp'
};

const NOME_BUCKET_PADRAO = 'portfolio-imagens';

function provedorDeUpload() {
    const definido = process.env.UPLOAD_STORAGE;
    const provedor = (definido || (process.env.NODE_ENV === 'test' ? 'local' : 'supabase')).toLowerCase();

    if (!['supabase', 'local'].includes(provedor)) {
        throw new Error('UPLOAD_STORAGE deve ser "supabase" ou "local".');
    }

    return provedor;
}

function configuracaoSupabase() {
    const endereco = process.env.SUPABASE_URL;
    const chave = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
    const bucket = process.env.SUPABASE_STORAGE_BUCKET || NOME_BUCKET_PADRAO;

    if (!endereco || !chave) {
        throw new Error(
            'Supabase Storage não configurado. Defina SUPABASE_URL e SUPABASE_SECRET_KEY no .env do back-end.'
        );
    }

    let url;
    try {
        url = new URL(endereco);
    } catch {
        throw new Error('SUPABASE_URL não é uma URL válida.');
    }

    if (url.protocol !== 'https:' && url.hostname !== 'localhost' && url.hostname !== '127.0.0.1') {
        throw new Error('SUPABASE_URL deve utilizar HTTPS.');
    }

    return {
        baseUrl: url.origin,
        chave,
        bucket
    };
}

function urlCodificada(caminho) {
    return caminho.split('/').map((parte) => encodeURIComponent(parte)).join('/');
}

function cabecalhosAutenticacao(chave) {
    const cabecalhos = { apikey: chave };

    if (!chave.startsWith('sb_secret_')) {
        cabecalhos.Authorization = `Bearer ${chave}`;
    }

    return cabecalhos;
}

async function mensagemErroStorage(resposta) {
    try {
        const dados = await resposta.json();
        return dados.message || dados.error || dados.msg || `HTTP ${resposta.status}`;
    } catch {
        return `HTTP ${resposta.status}`;
    }
}

async function enviarParaSupabase(buffer, tipoMime) {
    const config = configuracaoSupabase();
    const extensao = FORMATOS_ACEITOS[tipoMime];
    const objeto = `portfolio-escolar/${crypto.randomUUID()}${extensao}`;

    const endpoint = `${config.baseUrl}/storage/v1/object/${encodeURIComponent(config.bucket)}/${urlCodificada(objeto)}`;

    const resposta = await fetch(endpoint, {
        method: 'POST',
        headers: {
            ...cabecalhosAutenticacao(config.chave),
            'Content-Type': tipoMime,
            'Cache-Control': 'max-age=3600',
            'x-upsert': 'false'
        },
        body: buffer
    });

    if (!resposta.ok) {
        const detalhe = await mensagemErroStorage(resposta);
        throw new Error(`Falha ao enviar imagem para o Supabase Storage (${resposta.status}): ${detalhe}`);
    }

    const urlPublica = `${config.baseUrl}/storage/v1/object/public/${encodeURIComponent(config.bucket)}/${urlCodificada(objeto)}`;

    return {
        url: urlPublica,
        storagePath: objeto,
        localFileName: null
    };
}

async function enviarParaDiscoLocal(buffer, tipoMime) {
    garantirPastaUploads();

    const nomeArquivo = `${crypto.randomUUID()}${FORMATOS_ACEITOS[tipoMime]}`;

    await fs.promises.writeFile(
        path.join(pastaUploads(), nomeArquivo),
        buffer,
        { flag: 'wx' }
    );

    return {
        url: `/uploads/${nomeArquivo}`,
        storagePath: null,
        localFileName: nomeArquivo
    };
}

export function pastaUploads() {
    if (process.env.UPLOADS_DIR) {
        return path.resolve(process.env.UPLOADS_DIR);
    }

    const pastaAtual = path.dirname(fileURLToPath(import.meta.url));

    return path.join(pastaAtual, '..', '..', 'uploads');
}

export function garantirPastaUploads() {
    if (process.env.VERCEL !== '1') {
        fs.mkdirSync(pastaUploads(), { recursive: true });
    }
}

export function caminhoPublico(nomeArquivo) {
    if (!nomeArquivo) return null;

    if (typeof nomeArquivo === 'string' && /^https?:\/\//i.test(nomeArquivo)) {
        return nomeArquivo;
    }

    return `/uploads/${path.basename(nomeArquivo)}`;
}

export function ehImagemDeVerdade(arquivo) {
    const inicio = Buffer.isBuffer(arquivo)
        ? arquivo.subarray(0, 12)
        : (() => {
            const buffer = Buffer.alloc(12);
            const fd = fs.openSync(arquivo, 'r');

            try {
                fs.readSync(fd, buffer, 0, 12, 0);
            } finally {
                fs.closeSync(fd);
            }

            return buffer;
        })();

    const jpeg = inicio[0] === 0xff && inicio[1] === 0xd8 && inicio[2] === 0xff;

    const png = inicio.subarray(0, 8).equals(
        Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
    );

    const webp =
        inicio.subarray(0, 4).toString('latin1') === 'RIFF' &&
        inicio.subarray(8, 12).toString('latin1') === 'WEBP';

    return jpeg || png || webp;
}

export async function enviarImagem(buffer, tipoMime = 'image/png') {
    if (!FORMATOS_ACEITOS[tipoMime]) {
        throw new Error('Formato de imagem não permitido.');
    }

    if (provedorDeUpload() === 'local') {
        return enviarParaDiscoLocal(buffer, tipoMime);
    }

    return enviarParaSupabase(buffer, tipoMime);
}

async function removerObjetoSupabase(objeto) {
    const config = configuracaoSupabase();

    const endpoint = `${config.baseUrl}/storage/v1/object/${encodeURIComponent(config.bucket)}`;

    const resposta = await fetch(endpoint, {
        method: 'DELETE',
        headers: {
            ...cabecalhosAutenticacao(config.chave),
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ prefixes: [objeto] })
    });

    if (!resposta.ok) {
        const detalhe = await mensagemErroStorage(resposta);
        throw new Error(`Falha ao remover imagem do Supabase Storage (${resposta.status}): ${detalhe}`);
    }
}

function obterCaminhoSupabase(caminho) {
    if (typeof caminho !== 'string' || !/^https?:\/\//i.test(caminho)) {
        return null;
    }

    try {
        const endereco = new URL(caminho);
        const config = configuracaoSupabase();
        const base = new URL(config.baseUrl);

        if (endereco.origin !== base.origin) return null;

        const prefixo = `/storage/v1/object/public/${config.bucket}/`;

        if (!endereco.pathname.startsWith(prefixo)) return null;

        return decodeURIComponent(endereco.pathname.slice(prefixo.length));
    } catch {
        return null;
    }
}

async function removerArquivoLocal(nomeArquivo) {
    if (!nomeArquivo) return;

    const nomeSeguro = path.basename(nomeArquivo);

    await fs.promises.rm(
        path.join(pastaUploads(), nomeSeguro),
        { force: true }
    );
}

export async function apagarArquivoEnviado(arquivo) {
    if (!arquivo) return;

    if (arquivo.supabaseObjectPath) {
        await removerObjetoSupabase(arquivo.supabaseObjectPath);
        return;
    }

    if (arquivo.localFileName) {
        await removerArquivoLocal(arquivo.localFileName);
        return;
    }

    const caminho = arquivo.filename || arquivo.path;

    if (typeof caminho === 'string') {
        const objeto = obterCaminhoSupabase(caminho);

        if (objeto) {
            await removerObjetoSupabase(objeto);
        } else if (caminho.startsWith('/uploads/')) {
            await removerArquivoLocal(caminho);
        }
    }
}

export async function apagarImagem(caminho) {
    if (!caminho) return;

    const objeto = obterCaminhoSupabase(caminho);

    if (objeto) {
        await removerObjetoSupabase(objeto);
        return;
    }

    if (typeof caminho === 'string' && caminho.startsWith('/uploads/')) {
        await removerArquivoLocal(caminho);
    }
}

export function criarPastaTemporaria() {
    const temporaria = path.join(
        process.env.TEMP || process.env.TMP || '/tmp',
        `portfolio-uploads-${crypto.randomUUID()}`
    );

    fs.mkdirSync(temporaria, { recursive: true });

    return temporaria;
}
