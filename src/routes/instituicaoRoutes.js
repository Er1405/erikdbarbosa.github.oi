import express from 'express';
import { exigirLogin } from '../middlewares/autenticacao.js';
import {
    listarInstituicoes,
    cadastrarInstituicao,
    atualizarInstituicao,
    excluirInstituicao
} from '../controllers/instituicaoController.js';
const router = express.Router();

// GET é público (qualquer pessoa pode consultar).
// POST, PUT e DELETE exigem login (exigirLogin).

// Listar
router.get('/', listarInstituicoes);
// Cadastrar 
router.post('/', exigirLogin, cadastrarInstituicao);
// Atualizar 
router.put('/:id', exigirLogin, atualizarInstituicao);
// Excluir 
router.delete('/:id', exigirLogin, excluirInstituicao);
export default router;