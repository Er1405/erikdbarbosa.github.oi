import { Sequelize } from 'sequelize';
import mysql2 from 'mysql2';
import dotenv from 'dotenv';
import { readFileSync } from 'node:fs';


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
        process.env.DB_NAME,
        process.env.DB_USER,
        process.env.DB_PASSWORD,
        {
            host: process.env.DB_HOST,
            port: Number(process.env.DB_PORT || 3306),
            dialect: 'mysql',
            dialectModule: mysql2,
            dialectOptions: {
                ssl: {
                    ca: readFileSync(
                        new URL('../../certs/ca.pem', import.meta.url)
                    ),
                    rejectUnauthorized: true
                }
            },
            logging: false
        }
    );