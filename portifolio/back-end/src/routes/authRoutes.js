import express from 'express';
import { login, usuarioAtual, cadastrarComCodigo } from '../controllers/authController.js';
import { exigirLogin } from '../middlewares/autenticacao.js';

const router = express.Router();

// Login (público): recebe e-mail e senha e devolve o token
router.post('/login', login);

// Cadastro aberto somente para quem possui o código secreto definido no .env.
router.post('/cadastro', cadastrarComCodigo);

// Dados do usuário logado (exige token)
router.get('/me', exigirLogin, usuarioAtual);

// O cadastro exige um código guardado somente no .env; a API sempre cria papel 'usuario'.

export default router;
