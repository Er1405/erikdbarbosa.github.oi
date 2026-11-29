import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Utilidades da pasta "uploads" (onde ficam as imagens enviadas pelo site).
// No banco guardamos só o CAMINHO (ex.: /uploads/abc123.png). O arquivo fica nesta pasta.

export const TAMANHO_MAXIMO = 5 * 1024 * 1024; // 5 MB

// Formatos aceitos: tipo do arquivo -> extensão que usamos ao salvar
export const FORMATOS_ACEITOS = {
    'image/jpeg': '.jpg',
    'image/png': '.png',
    'image/webp': '.webp'
};

// Pasta onde as imagens ficam: back-end/uploads (ou a definida em UPLOADS_DIR no .env)
export function pastaUploads() {
    if (process.env.UPLOADS_DIR) {
        return path.resolve(process.env.UPLOADS_DIR);
    }
    const pastaAtual = path.dirname(fileURLToPath(import.meta.url));
    return path.join(pastaAtual, '..', '..', 'uploads');
}

// Cria a pasta se ela ainda não existir
export function garantirPastaUploads() {
    fs.mkdirSync(pastaUploads(), { recursive: true });
}

// Nome do arquivo -> caminho que vai para o banco e para o navegador
export function caminhoPublico(nomeArquivo) {
    return `/uploads/${nomeArquivo}`;
}

// Confere os primeiros bytes do arquivo (a "assinatura"). O tipo informado pelo navegador
// pode ser falso, mas a assinatura mostra o que o arquivo realmente é.
export function ehImagemDeVerdade(caminhoArquivo) {
    const inicio = Buffer.alloc(12);
    const arquivo = fs.openSync(caminhoArquivo, 'r');
    try {
        fs.readSync(arquivo, inicio, 0, 12, 0);
    } finally {
        fs.closeSync(arquivo);
    }

    const jpeg = inicio[0] === 0xff && inicio[1] === 0xd8 && inicio[2] === 0xff;
    const png = inicio.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    const webp = inicio.subarray(0, 4).toString('latin1') === 'RIFF' && inicio.subarray(8, 12).toString('latin1') === 'WEBP';

    return jpeg || png || webp;
}

// Apaga um arquivo que acabou de ser enviado (usado quando o cadastro dá erro).
export async function apagarArquivoEnviado(arquivo) {
    if (arquivo?.path) {
        await fs.promises.rm(arquivo.path, { force: true });
    }
}

// Apaga a imagem de um conteúdo/perfil a partir do caminho guardado no banco.
// path.basename garante que só apagamos arquivos DENTRO da pasta uploads.
export async function apagarImagem(caminho) {
    if (!caminho) return;
    const nome = path.basename(caminho);
    await fs.promises.rm(path.join(pastaUploads(), nome), { force: true });
}

// Pasta temporária usada pelos testes (e removida ao final)
export function criarPastaTemporaria() {
    return fs.mkdtempSync(path.join(os.tmpdir(), 'portfolio-uploads-'));
}
