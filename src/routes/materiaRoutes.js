
import express from 'express';
import { exigirLogin } from '../middlewares/autenticacao.js';

import {
    listarMaterias,
    cadastrarMateria,
    atualizarMateria,
    excluirMateria
} from '../controllers/materiaController.js';

const router = express.Router();

// GET é público (qualquer pessoa pode consultar).
// POST, PUT e DELETE exigem login (exigirLogin).

// Listar matérias
router.get('/', listarMaterias);

// Cadastrar matéria
router.post('/', exigirLogin, cadastrarMateria);

// Atualizar matéria
router.put('/:id', exigirLogin, atualizarMateria);

// Excluir matéria
router.delete('/:id', exigirLogin, excluirMateria);

export default router;
