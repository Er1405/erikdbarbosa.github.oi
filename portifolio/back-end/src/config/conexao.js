import { Sequelize } from 'sequelize';
import dotenv from 'dotenv';

// Nos testes (npm test) usamos um banco SQLite NA MEMÓRIA.
// Assim os testes nunca mexem nos dados reais do MySQL.
const emTeste = process.env.NODE_ENV === 'test';

// Lê o arquivo .env (senha do MySQL, JWT_SECRET...). O dotenv funciona em qualquer versão do Node.
// Nos testes não lemos o .env, para os testes nunca dependerem dos seus dados.
if (!emTeste) {
    dotenv.config({ quiet: true }); // quiet = não imprime a mensagem de aviso do dotenv
}

// A senha do MySQL vem SOMENTE do arquivo .env (DB_PASSWORD). Nunca escreva a senha aqui no código.
export const conexao = emTeste
    ? new Sequelize({ dialect: 'sqlite', storage: ':memory:', logging: false })
    : new Sequelize(
        process.env.DB_NAME || 'portifolio',
        process.env.DB_USER || 'root',
        process.env.DB_PASSWORD || '123456789',
        {
            host: process.env.DB_HOST || 'localhost',
            dialect: process.env.DB_DIALECT || 'mysql',
            logging: false // tire esta linha se quiser ver os comandos SQL no terminal
        }
    );
