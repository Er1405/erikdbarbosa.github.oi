
import multer from 'multer';
import {
    FORMATOS_ACEITOS,
    TAMANHO_MAXIMO,
    ehImagemDeVerdade,
    enviarImagem,
    apagarArquivoEnviado
} from '../config/uploads.js';

const LIMITE_IMAGENS = 10;

const enviar = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: TAMANHO_MAXIMO,
        files: LIMITE_IMAGENS
    },
    fileFilter: (req, arquivo, cb) => {
        const extensao = arquivo.originalname
            ? arquivo.originalname.split('.').pop().toLowerCase()
            : '';

        const extensaoOk = ['jpg', 'jpeg', 'png', 'webp'].includes(extensao);

        if (!FORMATOS_ACEITOS[arquivo.mimetype] || !extensaoOk) {
            const erro = new Error('Formato não permitido');
            erro.code = 'FORMATO_INVALIDO';
            return cb(erro);
        }

        return cb(null, true);
    }
});

const processarUpload = enviar.fields([
    { name: 'imagens', maxCount: LIMITE_IMAGENS },
    { name: 'imagem', maxCount: 1 }
]);

export const receberImagem = (req, res, next) => {
    processarUpload(req, res, async (erro) => {
        if (erro) {
            if (erro.code === 'LIMIT_FILE_SIZE') {
                return res.status(413).json({
                    mensagem: 'Uma das imagens é grande demais. O tamanho máximo é 5 MB por arquivo'
                });
            }

            if (erro.code === 'FORMATO_INVALIDO') {
                return res.status(400).json({
                    mensagem: 'Formato de imagem não permitido. Use JPG, PNG ou WEBP'
                });
            }

            if (
                erro.code === 'LIMIT_UNEXPECTED_FILE' ||
                erro.code === 'LIMIT_FILE_COUNT'
            ) {
                return res.status(400).json({
                    mensagem: `Limite excedido. Envie no máximo ${LIMITE_IMAGENS} imagens`
                });
            }

            return next(erro);
        }

        const arquivosImagens = req.files?.imagens || [];
        const arquivoUnico = req.files?.imagem?.[0] || null;

        const todosArquivos = [
            ...arquivosImagens,
            ...(arquivoUnico ? [arquivoUnico] : [])
        ];

        try {
            for (const arquivo of todosArquivos) {
                if (!ehImagemDeVerdade(arquivo.buffer)) {
                    return res.status(400).json({
                        mensagem: `O arquivo "${arquivo.originalname}" não é uma imagem válida (JPG, PNG ou WEBP)`
                    });
                }
            }

            for (const arquivo of todosArquivos) {
                const resultado = await enviarImagem(
                    arquivo.buffer,
                    arquivo.mimetype
                );

                arquivo.filename = resultado.url;
                arquivo.path = resultado.url;
                arquivo.supabaseObjectPath = resultado.storagePath;
                arquivo.localFileName = resultado.localFileName;
            }

            if (arquivoUnico) req.file = arquivoUnico;

            req.arquivosImagens = arquivosImagens;

            return next();
        } catch (erroUpload) {
            console.error('Erro no upload:', erroUpload);

            await Promise.allSettled(
                todosArquivos.map((arquivo) => apagarArquivoEnviado(arquivo))
            );

            return res.status(500).json({
                mensagem: 'Não foi possível enviar a imagem. Verifique a configuração do armazenamento.'
            });
        }
    });
};
