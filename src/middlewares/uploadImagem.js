import crypto from 'node:crypto';
import path from 'node:path';
import multer from 'multer';
import {
    FORMATOS_ACEITOS, TAMANHO_MAXIMO, pastaUploads, garantirPastaUploads,
    ehImagemDeVerdade, apagarArquivoEnviado
} from '../config/uploads.js';

// Recebe UMA imagem enviada pelo site (campo "imagem" de um formulário multipart/form-data)
// e salva na pasta uploads. Fica no meio da rota, DEPOIS de exigirLogin:
//   router.post('/', exigirLogin, receberImagem, cadastrarConteudo)
// Assim um visitante nunca consegue gravar arquivos no servidor.

const armazenamento = multer.diskStorage({
    destination: (req, arquivo, cb) => {
        garantirPastaUploads();
        cb(null, pastaUploads());
    },

    // O nome do arquivo é sorteado (ninguém escolhe o nome) e a extensão vem do tipo validado.
    filename: (req, arquivo, cb) => {
        cb(null, `${crypto.randomUUID()}${FORMATOS_ACEITOS[arquivo.mimetype]}`);
    }
});

const enviar = multer({
    storage: armazenamento,
    limits: { fileSize: TAMANHO_MAXIMO, files: 1 },

    // 1ª barreira: o tipo informado e a extensão do nome precisam ser de imagem permitida
    fileFilter: (req, arquivo, cb) => {
        const extensao = path.extname(arquivo.originalname).toLowerCase();
        const extensaoOk = ['.jpg', '.jpeg', '.png', '.webp'].includes(extensao);

        if (!FORMATOS_ACEITOS[arquivo.mimetype] || !extensaoOk) {
            const erro = new Error('Formato não permitido');
            erro.code = 'FORMATO_INVALIDO';
            return cb(erro);
        }
        return cb(null, true);
    }
});

// Roda o multer e transforma os erros dele em respostas claras em português.
export const receberImagem = (req, res, next) => {
    enviar.single('imagem')(req, res, async (erro) => {
        if (!erro) {
            // 2ª barreira: confere se o conteúdo do arquivo é mesmo uma imagem (JPG, PNG ou WEBP)
            if (req.file && !ehImagemDeVerdade(req.file.path)) {
                await apagarArquivoEnviado(req.file);
                return res.status(400).json({ mensagem: 'O arquivo enviado não é uma imagem válida (JPG, PNG ou WEBP)' });
            }
            return next();
        }

        if (erro.code === 'LIMIT_FILE_SIZE') {
            return res.status(413).json({ mensagem: 'A imagem é grande demais. O tamanho máximo é 5 MB' });
        }

        if (erro.code === 'FORMATO_INVALIDO') {
            return res.status(400).json({ mensagem: 'Formato de imagem não permitido. Use JPG, PNG ou WEBP' });
        }

        if (erro.code === 'LIMIT_UNEXPECTED_FILE' || erro.code === 'LIMIT_FILE_COUNT') {
            return res.status(400).json({ mensagem: 'Envie apenas uma imagem, no campo "imagem"' });
        }

        return next(erro);
    });
};
