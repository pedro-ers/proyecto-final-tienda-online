const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { randomUUID } = require('crypto');

// Carpeta donde se almacenarán las fotografías
const carpetaUploads = path.join(__dirname, '..', 'uploads');

// Crea la carpeta si todavía no existe
fs.mkdirSync(carpetaUploads, { recursive: true });

// Extensiones permitidas y sus correspondientes extensiones de archivo
const extensiones = {
    'image/jpeg': '.jpg',
    'image/png': '.png',
    'image/webp': '.webp'
};

// Configuración del almacenamiento
const storage = multer.diskStorage({
    destination: (req, file, callback) => {
        callback(null, carpetaUploads);
    },

    filename: (req, file, callback) => {
        const extension = extensiones[file.mimetype];
        const nombreArchivo = `producto-${Date.now()}-${randomUUID()}${extension}`;

        callback(null, nombreArchivo);
    }
});

// Validación del tipo de archivo
const fileFilter = (req, file, callback) => {
    if (extensiones[file.mimetype]) {
        callback(null, true);
    } else {
        callback(new Error('Formato no permitido. Utiliza JPG, PNG o WEBP.'));
    }
};

// Configuración de Multer
const upload = multer({
    storage,
    fileFilter,
    limits: {
        fileSize: 5 * 1024 * 1024
    }
});

// El Middleware para recibir una fotografía
const subirImagen = (req, res, next) => {
    upload.single('imagen')(req, res, (error) => {
        if (!error) {
            return next();
        }

        if (error instanceof multer.MulterError) {
            if (error.code === 'LIMIT_FILE_SIZE') {
                return res.status(400).json({
                    success: false,
                    mensaje: 'La imagen no puede superar los 5 MB.'
                });
            }

            return res.status(400).json({
                success: false,
                mensaje: 'Error al subir la imagen.'
            });
        }

        return res.status(400).json({
            success: false,
            mensaje: error.message
        });
    });
};

module.exports = subirImagen;
