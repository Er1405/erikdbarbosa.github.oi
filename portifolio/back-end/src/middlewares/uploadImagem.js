import crypto from 'node:crypto';
import path from 'node:path';
import multer from 'multer';
import {
    FORMATOS_ACEITOS, TAMANHO_MAXIMO, pastaUploads, garantirPastaUploads,
    ehImagemDeVerdade, apagarArquivoEnviado
} from '../config/uploads.js';

const LIMITE_IMAGENS = 10;

const armazenamento = multer.diskStorage({
    destination: (req, arquivo, cb) => {
        garantirPastaUploads();
        cb(null, pastaUploads());
    },

    filename: (req, arquivo, cb) => {
        cb(null, `${crypto.randomUUID()}${FORMATOS_ACEITOS[arquivo.mimetype]}`);
    }
});

const enviar = multer({
    storage: armazenamento,
    limits: { fileSize: TAMANHO_MAXIMO, files: LIMITE_IMAGENS },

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

// Aceita múltiplas imagens no campo "imagens" (e mantém suporte ao campo "imagem" para outras rotas como perfil)
const processarUpload = enviar.fields([
    { name: 'imagens', maxCount: LIMITE_IMAGENS },
    { name: 'imagem', maxCount: 1 }
]);

export const receberImagem = (req, res, next) => {
    processarUpload(req, res, async (erro) => {
        if (!erro) {
            const arquivosImagens = req.files?.imagens || [];
            const arquivoUnico = req.files?.imagem?.[0] || null;
            const todosArquivos = [...arquivosImagens, ...(arquivoUnico ? [arquivoUnico] : [])];

            // Valida a assinatura real de todas as imagens enviadas
            for (const arquivo of todosArquivos) {
                if (!ehImagemDeVerdade(arquivo.path)) {
                    // Se uma falhar, apaga todas as que subiram nessa requisição
                    await Promise.all(todosArquivos.map((arq) => apagarArquivoEnviado(arq)));
                    return res.status(400).json({
                        mensagem: `O arquivo "${arquivo.originalname}" não é uma imagem válida (JPG, PNG ou WEBP)`
                    });
                }
            }

            // Mantém req.file funcionando caso outra rota (ex: perfil) espere apenas 1 imagem
            if (arquivoUnico) {
                req.file = arquivoUnico;
            }

            // Disponibiliza a lista pronta para o conteudoController
            req.arquivosImagens = arquivosImagens;

            return next();
        }

        if (erro.code === 'LIMIT_FILE_SIZE') {
            return res.status(413).json({ mensagem: 'Uma das imagens é grande demais. O tamanho máximo é 5 MB por arquivo' });
        }

        if (erro.code === 'FORMATO_INVALIDO') {
            return res.status(400).json({ mensagem: 'Formato de imagem não permitido. Use JPG, PNG ou WEBP' });
        }

        if (erro.code === 'LIMIT_UNEXPECTED_FILE' || erro.code === 'LIMIT_FILE_COUNT') {
            return res.status(400).json({ mensagem: `Limite excedido. Envie no máximo ${LIMITE_IMAGENS} imagens` });
        }

        return next(erro);
    });
};
