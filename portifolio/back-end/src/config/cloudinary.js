import { v2 as cloudinary } from 'cloudinary';

if (process.env.CLOUDINARY_URL) {
    const dados = new URL(process.env.CLOUDINARY_URL);

    cloudinary.config({
        cloud_name: dados.hostname,
        api_key: dados.username,
        api_secret: decodeURIComponent(dados.password)
    });
} else {
    cloudinary.config({
        cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
        api_key: process.env.CLOUDINARY_API_KEY,
        api_secret: process.env.CLOUDINARY_API_SECRET
    });
}

export default cloudinary;