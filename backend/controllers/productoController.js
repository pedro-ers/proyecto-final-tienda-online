const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
const Producto = require('../models/Producto');

const carpetaUploads = path.join(__dirname, '..', 'uploads');

const fallo = (res, codigo, message) => {
    return res.status(codigo).json({
        success: false,
        message
    });
};

const escaparRegex = (texto) => {
    return texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
};

const borrarArchivoSubido = async (file) => {
    if (!file || !file.path) return;

    try {
        await fs.promises.unlink(file.path);
    } catch (error) {
        if (error.code !== 'ENOENT') {
            console.error('Error al eliminar la fotografía:', error);
        }
    }
};

const borrarImagenGuardada = async (rutaImagen) => {
    if (typeof rutaImagen !== 'string') return;
    if (!rutaImagen.startsWith('uploads/')) return;

    const nombreArchivo = rutaImagen.slice('uploads/'.length);

    if (!/^producto-[\w.-]+$/.test(nombreArchivo)) return;

    try {
        await fs.promises.unlink(
            path.join(carpetaUploads, nombreArchivo)
        );
    } catch (error) {
        if (error.code !== 'ENOENT') {
            console.error('Error al eliminar la fotografía anterior:', error);
        }
    }
};

const mensajeValidacion = (error) => {
    if (error.name === 'CastError') {
        return `El valor del campo ${error.path} no es válido`;
    }

    return Object.values(error.errors || {})
        .map((e) => e.message)
        .join('. ') || 'Los datos proporcionados no son válidos';
};

// GET /productos?buscar=mouse&categoria=perifericos
exports.listar = async (req, res) => {
    try {
        const buscar = typeof req.query.buscar === 'string'
            ? req.query.buscar.trim()
            : '';

        const categoria = typeof req.query.categoria === 'string'
            ? req.query.categoria.trim().toLowerCase()
            : '';

        const filtro = {};

        if (buscar) {
            filtro.nombre = {
                $regex: escaparRegex(buscar),
                $options: 'i'
            };
        }

        if (categoria) {
            filtro.categoria = categoria;
        }

        const productos = await Producto.find(filtro)
            .sort({ fechaCreacion: -1 });

        res.status(200).json({
            success: true,
            data: productos
        });
    } catch (error) {
        console.error(error);
        fallo(res, 500, 'Error al listar los productos');
    }
};

// GET /productos/categorias
exports.categorias = async (req, res) => {
    try {
        const categorias = await Producto.distinct('categoria');

        res.status(200).json({
            success: true,
            data: categorias.sort()
        });
    } catch (error) {
        console.error(error);
        fallo(res, 500, 'Error al obtener las categorías');
    }
};

// GET /productos/:id
exports.obtener = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return fallo(res, 404, 'Producto no encontrado');
        }

        const producto = await Producto.findById(req.params.id);

        if (!producto) {
            return fallo(res, 404, 'Producto no encontrado');
        }

        res.status(200).json({
            success: true,
            data: producto
        });
    } catch (error) {
        console.error(error);
        fallo(res, 500, 'Error al obtener el producto');
    }
};

// POST /productos
exports.crear = async (req, res) => {
    try {
        if (!req.file) {
            return fallo(res, 400, 'La foto del producto es obligatoria');
        }

        // req.body es undefined si la petición llega sin cuerpo.
        const { nombre, descripcion, precio, categoria, stock } = req.body || {};

        const producto = await Producto.create({
            nombre,
            descripcion,
            precio,
            categoria,
            stock,
            imagen: `uploads/${req.file.filename}`
        });

        res.status(201).json({
            success: true,
            message: 'Producto creado',
            data: producto
        });
    } catch (error) {
        await borrarArchivoSubido(req.file);

        if (
            error.name === 'ValidationError' ||
            error.name === 'CastError'
        ) {
            return fallo(res, 400, mensajeValidacion(error));
        }

        console.error(error);
        fallo(res, 500, 'Error al crear el producto');
    }
};

// PUT /productos/:id
exports.actualizar = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            await borrarArchivoSubido(req.file);
            return fallo(res, 404, 'Producto no encontrado');
        }

        const producto = await Producto.findById(req.params.id);

        if (!producto) {
            await borrarArchivoSubido(req.file);
            return fallo(res, 404, 'Producto no encontrado');
        }

        const imagenAnterior = producto.imagen;
        const body = req.body || {};

        ['nombre', 'descripcion', 'precio', 'categoria', 'stock'].forEach((campo) => {
            if (body[campo] !== undefined) {
                producto[campo] = body[campo];
            }
        });

        if (req.file) {
            producto.imagen = `uploads/${req.file.filename}`;
        }

        await producto.save();

        if (req.file && imagenAnterior !== producto.imagen) {
            await borrarImagenGuardada(imagenAnterior);
        }

        res.status(200).json({
            success: true,
            message: 'Producto actualizado',
            data: producto
        });
    } catch (error) {
        await borrarArchivoSubido(req.file);

        if (
            error.name === 'ValidationError' ||
            error.name === 'CastError'
        ) {
            return fallo(res, 400, mensajeValidacion(error));
        }

        console.error(error);
        fallo(res, 500, 'Error al actualizar el producto');
    }
};

// DELETE /productos/:id
exports.eliminar = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return fallo(res, 404, 'Producto no encontrado');
        }

        const producto = await Producto.findByIdAndDelete(req.params.id);

        if (!producto) {
            return fallo(res, 404, 'Producto no encontrado');
        }

        await borrarImagenGuardada(producto.imagen);

        res.status(200).json({
            success: true,
            message: 'Producto eliminado correctamente'
        });
    } catch (error) {
        console.error(error);
        fallo(res, 500, 'Error al eliminar el producto');
    }
};
