import { DataTypes } from 'sequelize';
import { conexao } from '../config/conexao.js';

// Usuários autorizados a alterar o portfólio.
// Não existe cadastro público: os usuários são criados com o script "npm run criar-usuario".
const usuarioModel = conexao.define('Usuario', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },

    nome: {
        type: DataTypes.STRING(100),
        allowNull: false,

        validate: {
            len: {
                args: [2, 100],
                msg: 'O nome deve ter entre 2 e 100 caracteres'
            }
        }
    },

    email: {
        type: DataTypes.STRING(150),
        allowNull: false,
        unique: 'uq_usuario_email',

        validate: {
            isEmail: {
                msg: 'Informe um e-mail válido'
            }
        }
    },

    // Guardamos apenas o HASH (bcrypt) da senha. A senha em texto puro nunca é salva.
    senhaHash: {
        type: DataTypes.STRING(255),
        allowNull: false
    },

    // admin   = administra o portfólio E gerencia usuários (cria contas)
    // usuario = administra o portfólio, mas NÃO gerencia usuários
    // O papel só pode ser definido por um administrador (veja usuarioController.js).
    papel: {
        type: DataTypes.ENUM('admin', 'usuario'),
        allowNull: false,
        defaultValue: 'usuario'
    }
}, {
    tableName: 'usuarios',
    timestamps: true,

    // Por padrão o hash da senha NÃO é carregado nas consultas (evita vazar por engano).
    defaultScope: {
        attributes: { exclude: ['senhaHash'] }
    },

    // Só o login usa este escopo, porque precisa conferir a senha.
    scopes: {
        comSenha: {
            attributes: { include: ['senhaHash'] }
        }
    }
});

export default usuarioModel;
