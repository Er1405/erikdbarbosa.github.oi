import { DataTypes } from 'sequelize';
import { conexao } from '../config/conexao.js';

// Apresentação pessoal da página "Quem Sou Eu?".
// Existe UMA única apresentação (uma linha nesta tabela). O conteúdo é cadastrado pelo site.
const perfilModel = conexao.define('Perfil', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },

    nome: {
        type: DataTypes.STRING(100),
        allowNull: false
    },

    // Frase curta abaixo do nome (opcional). Ex.: "Aluno do SESI e do SENAI"
    subtitulo: {
        type: DataTypes.STRING(150),
        allowNull: true
    },

    texto: {
        type: DataTypes.TEXT,
        allowNull: false
    },

    // Caminho da foto/imagem (ex.: /uploads/abc123.png)
    imagem: {
        type: DataTypes.STRING(255),
        allowNull: true
    }
}, {
    tableName: 'perfil',
    timestamps: true
});

export default perfilModel;
