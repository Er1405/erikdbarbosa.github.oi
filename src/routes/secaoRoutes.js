
import express from 'express';
import { exigirLogin } from '../middlewares/autenticacao.js';

import {
    listarSecoes,
    cadastrarSecao,
    atualizarSecao,
    excluirSecao
} from '../controllers/secaoController.js';

const router = express.Router();

// GET é público (qualquer pessoa pode consultar).
// POST, PUT e DELETE exigem login (exigirLogin).

// Listar seções
router.get('/', listarSecoes);

// Cadastrar seção
router.post('/', exigirLogin, cadastrarSecao);

// Atualizar seção
router.put('/:id', exigirLogin, atualizarSecao);

// Excluir seção
router.delete('/:id', exigirLogin, excluirSecao);

export default router;
