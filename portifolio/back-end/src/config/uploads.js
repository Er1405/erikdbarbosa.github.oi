import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cloudinary from './cloudinary.js';
import crypto from 'node:crypto';

export const TAMANHO_MAXIMO = 5 * 1024 * 1024;

export const FORMATOS_ACEITOS = {
    'image/jpeg': '.jpg',
    'image/png': '.png',
    'image/webp': '.webp'
};

export function pastaUploads() {
    if (process.env.UPLOADS_DIR) return path.resolve(process.env.UPLOADS_DIR);

    const pastaAtual = path.dirname(fileURLToPath(import.meta.url));
    return path.join(pastaAtual, '..', '..', 'uploads');
}

// Não cria pastas no servidor da Vercel.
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

    return `/uploads/${nomeArquivo}`;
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

export async function enviarImagem(buffer) {
  if (
    !process.env.CLOUDINARY_URL &&
    (!process.env.CLOUDINARY_CLOUD_NAME ||
     !process.env.CLOUDINARY_API_KEY ||
     !process.env.CLOUDINARY_API_SECRET)
) {
    throw new Error('Cloudinary não está configurado nas variáveis de ambiente.');
}
    return new Promise((resolve, reject) => {
        const publicId = `portfolio-escolar/${crypto.randomUUID()}`;

        const stream = cloudinary.uploader.upload_stream(
            {
                public_id: publicId,
                resource_type: 'image'
            },
            (erro, resultado) => {
                if (erro) return reject(erro);
                resolve(resultado);
            }
        );

        stream.end(buffer);
    });
}

export async function apagarArquivoEnviado(arquivo) {
    if (!arquivo) return;

    if (arquivo.cloudinaryPublicId) {
        await cloudinary.uploader.destroy(arquivo.cloudinaryPublicId, {
            resource_type: 'image'
        });
        return;
    }

    if (arquivo.path && !/^https?:\/\//i.test(arquivo.path)) {
        await fs.promises.rm(arquivo.path, { force: true });
    }
}

function obterPublicIdDaUrl(url) {
    try {
        const endereco = new URL(url);
        if (!endereco.hostname.endsWith('cloudinary.com')) return null;

        const parteUpload = endereco.pathname.split('/upload/')[1];
        if (!parteUpload) return null;

        const semVersao = parteUpload.replace(/^v\d+\//, '');
        return semVersao.replace(/\.[^.]+$/, '');
    } catch {
        return null;
    }
}

export async function apagarImagem(caminho) {
    if (!caminho) return;

    if (/^https?:\/\//i.test(caminho)) {
        const publicId = obterPublicIdDaUrl(caminho);

        if (publicId) {
            await cloudinary.uploader.destroy(publicId, {
                resource_type: 'image'
            });
        }
        return;
    }

    const nome = path.basename(caminho);
    await fs.promises.rm(path.join(pastaUploads(), nome), { force: true });
}

export function criarPastaTemporaria() {
    return null;
}