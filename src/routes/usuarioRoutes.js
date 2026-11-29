import express from 'express';
import { exigirLogin, exigirAdmin } from '../middlewares/autenticacao.js';
import {
    listarUsuarios,
    cadastrarUsuario,
    atualizarUsuario,
    excluirUsuario
} from '../controllers/usuarioController.js';

const router = express.Router();

// Todas as rotas de usuários exigem LOGIN e ser ADMINISTRADOR.
// Visitante recebe 401; usuário comum recebe 403.
router.use(exigirLogin, exigirAdmin);

router.get('/', listarUsuarios);
router.post('/', cadastrarUsuario);
router.put('/:id', atualizarUsuario);
router.delete('/:id', excluirUsuario);

export default router;
