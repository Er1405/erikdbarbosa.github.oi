import { perfilModel } from '../models/index.js';
import { caminhoPublico, apagarArquivoEnviado, apagarImagem } from '../config/uploads.js';

// A apresentação da página "Quem Sou Eu?" é única: existe no máximo UMA linha na tabela.
const buscarPerfil = () => perfilModel.findOne({ order: [['id', 'ASC']] });

// GET /perfil (público)  ->  a apresentação, ou null se ainda não foi preenchida
export const obterPerfil = async (req, res) => {
    try {
        const perfil = await buscarPerfil();
        return res.status(200).json(perfil);
    } catch (error) {
        console.error(error);
        return res.status(500).json({ mensagem: 'Erro ao buscar a apresentação' });
    }
};

// PUT /perfil (exige login)  ->  cria a apresentação na primeira vez e depois atualiza.
// Aceita uma imagem opcional (campo "imagem"). removerImagem=true remove a imagem atual.
export const salvarPerfil = async (req, res) => {
    try {
        const { nome, subtitulo, texto } = req.body ?? {};

        if (typeof nome !== 'string' || nome.trim().length < 2 || nome.trim().length > 100) {
            await apagarArquivoEnviado(req.file);
            return res.status(400).json({ mensagem: 'O nome deve ter entre 2 e 100 caracteres' });
        }

        if (typeof texto !== 'string' || !texto.trim()) {
            await apagarArquivoEnviado(req.file);
            return res.status(400).json({ mensagem: 'O texto da apresentação é obrigatório' });
        }

        if (texto.length > 60000) {
            await apagarArquivoEnviado(req.file);
            return res.status(400).json({ mensagem: 'O texto é grande demais (máximo de 60000 caracteres)' });
        }

        if (subtitulo !== undefined && subtitulo !== null && (typeof subtitulo !== 'string' || subtitulo.trim().length > 150)) {
            await apagarArquivoEnviado(req.file);
            return res.status(400).json({ mensagem: 'O subtítulo deve ter no máximo 150 caracteres' });
        }

        const dados = {
            nome: nome.trim(),
            subtitulo: subtitulo && subtitulo.trim() ? subtitulo.trim() : null,
            texto: texto.trim()
        };

        const perfil = await buscarPerfil();
        const imagemAntiga = perfil?.imagem;

        if (req.file) {
            dados.imagem = caminhoPublico(req.file.filename);
        } else if (req.body?.removerImagem === 'true' || req.body?.removerImagem === true) {
            dados.imagem = null;
        }

        const salvo = perfil ? await perfil.update(dados) : await perfilModel.create(dados);

        // Depois de salvar, apaga a imagem antiga que não é mais usada
        if (dados.imagem !== undefined && imagemAntiga && imagemAntiga !== dados.imagem) {
            await apagarImagem(imagemAntiga);
        }

        return res.status(200).json({ mensagem: 'Apresentação salva com sucesso', perfil: salvo });
    } catch (error) {
        console.error(error);
        await apagarArquivoEnviado(req.file);
        return res.status(500).json({ mensagem: 'Erro ao salvar a apresentação' });
    }
};
