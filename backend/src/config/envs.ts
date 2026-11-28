import * as dotenv from 'dotenv';
import * as path from 'path';
import * as joi from 'joi';

// Configurar dotenv
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const enVarsSchema = joi
    .object({
        PORT: joi.number().default(3000),
        NODE_ENV: joi.string().valid('development', 'production', 'test').default('development'),
        HOST: joi.string().default('localhost'),
        DB_PORT: joi.number().default(5432),
        DB_NAME: joi.string().required() || 'sabroso_db',
        DB_USERNAME: joi.string().required(),
        DB_PASSWORD: joi.string().required(),
        CLOUDINARY_CLOUD_NAME: joi.string().required(),
        CLOUDINARY_API_KEY: joi.string().required(),
        CLOUDINARY_API_SECRET: joi.string().required(),
        // Variables de MercadoPago
        MERCADOPAGO_ACCESS_TOKEN: joi.string().required(),
        FRONTEND_URL: joi.string().default('http://localhost:5173'),
        BACKEND_URL: joi.string().default('http://localhost:3000'),
        // Variables de Auth0
        AUTH0_ISSUER_URI: joi.string().required(),
        AUTH0_AUDIENCE: joi.string().required()
    })
    .unknown()
    .required();

const { error, value: envVars } = enVarsSchema.validate(process.env);

if (error) {
    throw new Error(`Config validation error: ${error.message}`);
}

interface EnvVars {
    PORT: number;
    NODE_ENV: string;
    HOST: string;
    DB_PORT: number;
    DB_USERNAME: string;
    DB_PASSWORD: string;
    DB_NAME: string;
    CLOUDINARY_CLOUD_NAME: string;
    CLOUDINARY_API_KEY: string;
    CLOUDINARY_API_SECRET: string;
    MERCADOPAGO_ACCESS_TOKEN: string;
    FRONTEND_URL: string;
    BACKEND_URL: string;
    AUTH0_ISSUER_URI: string;
    AUTH0_AUDIENCE: string;
}

export const envConfig: EnvVars = {
    PORT: envVars.PORT,
    NODE_ENV: envVars.NODE_ENV,
    HOST: envVars.HOST,
    DB_PORT: envVars.DB_PORT,
    DB_USERNAME: envVars.DB_USERNAME,
    DB_PASSWORD: envVars.DB_PASSWORD,
    DB_NAME: envVars.DB_NAME,
    CLOUDINARY_CLOUD_NAME: envVars.CLOUDINARY_CLOUD_NAME,
    CLOUDINARY_API_KEY: envVars.CLOUDINARY_API_KEY,
    CLOUDINARY_API_SECRET: envVars.CLOUDINARY_API_SECRET,
    MERCADOPAGO_ACCESS_TOKEN: envVars.MERCADOPAGO_ACCESS_TOKEN,
    FRONTEND_URL: envVars.FRONTEND_URL,
    BACKEND_URL: envVars.BACKEND_URL,
    AUTH0_ISSUER_URI: envVars.AUTH0_ISSUER_URI,
    AUTH0_AUDIENCE: envVars.AUTH0_AUDIENCE
};
