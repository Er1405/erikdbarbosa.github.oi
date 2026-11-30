import express from 'express';
import { exigirLogin } from '../middlewares/autenticacao.js';
import { receberImagem } from '../middlewares/uploadImagem.js';
import { obterPerfil, salvarPerfil } from '../controllers/perfilController.js';

const router = express.Router();

// Ver a apresentação "Quem Sou Eu?" (público)
router.get('/', obterPerfil);

// Cadastrar/atualizar a apresentação (exige login). A ordem importa:
// primeiro confere o login, depois recebe a imagem.
router.put('/', exigirLogin, receberImagem, salvarPerfil);

export default router;
