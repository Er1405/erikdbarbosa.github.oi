
import express from 'express';
import { exigirLogin } from '../middlewares/autenticacao.js';
import { receberImagem } from '../middlewares/uploadImagem.js';

import {
    listarConteudos,
    cadastrarConteudo,
    atualizarConteudo,
    excluirConteudo
} from '../controllers/conteudoController.js';

const router = express.Router();

// GET é público (qualquer pessoa pode consultar).
// POST, PUT e DELETE exigem login (exigirLogin).
// Em POST e PUT, receberImagem aceita uma imagem opcional (depois de conferir o login).

// Listar conteúdos
router.get('/', listarConteudos);

// Cadastrar conteúdo
router.post('/', exigirLogin, receberImagem, cadastrarConteudo);

// Atualizar conteúdo
router.put('/:id', exigirLogin, receberImagem, atualizarConteudo);

// Excluir conteúdo
router.delete('/:id', exigirLogin, excluirConteudo);

export default router;
