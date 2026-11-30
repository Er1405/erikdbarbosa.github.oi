
import express from 'express';
import cors from 'cors';

import { pastaUploads } from './config/uploads.js';
import authRoutes from './routes/authRoutes.js';
import usuarioRoutes from './routes/usuarioRoutes.js';
import perfilRoutes from './routes/perfilRoutes.js';
import instituicaoRoutes from './routes/instituicaoRoutes.js';
import materiaRoutes from './routes/materiaRoutes.js';
import secaoRoutes from './routes/secaoRoutes.js';
import conteudoRoutes from './routes/conteudoRoutes.js';
import bimestreRoutes from './routes/bimestreRoutes.js';

const app = express();

app.use(cors({
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json());

app.get('/api/status', (req, res) => {
    return res.status(200).json({
        mensagem: 'Backend do Portfólio Escolar funcionando!'
    });
});

let pastaServida = null;
let servidorDeImagens = null;

app.use('/uploads', (req, res, next) => {
    const pasta = pastaUploads();

    if (pasta !== pastaServida) {
        pastaServida = pasta;

        servidorDeImagens = express.static(pasta, {
            index: false,
            setHeaders: (resposta) => resposta.setHeader('X-Content-Type-Options', 'nosniff')
        });
    }

    return servidorDeImagens(req, res, next);
});

app.use('/auth', authRoutes);
app.use('/usuarios', usuarioRoutes);
app.use('/perfil', perfilRoutes);
app.use('/instituicoes', instituicaoRoutes);
app.use('/materias', materiaRoutes);
app.use('/secoes', secaoRoutes);
app.use('/conteudos', conteudoRoutes);
app.use('/bimestres', bimestreRoutes);

app.use((erro, req, res, next) => {
    if (erro.type === 'entity.parse.failed') {
        return res.status(400).json({ mensagem: 'JSON inválido' });
    }

    console.error(erro);

    return res.status(500).json({
        mensagem: 'Erro interno do servidor'
    });
});

app.use((req, res) => {
    return res.status(404).json({
        mensagem: 'Rota não encontrada'
    });
});

export default app;
