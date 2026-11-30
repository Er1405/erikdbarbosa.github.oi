
import { Sequelize } from 'sequelize';
import mysql2 from 'mysql2';
import dotenv from 'dotenv';

const emTeste = process.env.NODE_ENV === 'test';

if (!emTeste) {
    dotenv.config({ quiet: true });
}

export const conexao = emTeste
    ? new Sequelize({
        dialect: 'sqlite',
        storage: ':memory:',
        logging: false
    })
    : new Sequelize(
        process.env.DB_NAME || 'portifolio',
        process.env.DB_USER || 'root',
        process.env.DB_PASSWORD || '123456789',
        {
            host: process.env.DB_HOST || 'localhost',
            dialect: process.env.DB_DIALECT || 'mysql',
            dialectModule: mysql2,
            logging: false
        }
    );
