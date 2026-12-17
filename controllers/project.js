const fs = require('fs');
const path = require('path');
const { isValidObjectId } = require('mongoose');
const Project = require('../models/project');

// Extensiones de imagen permitidas al subir archivos (en minúsculas y con el punto)
const ALLOWED_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.gif', '.webp'];

const save = (req, res) => {

    // Recibo datos
    let body = req.body;
    console.log('DEBUG content-type:', req.headers['content-type'], '| body:', body);

    // Validar datos
    if(!body.name || !body.description) {
        return res.status(400).send({
            status: 'error',
            message: 'Faltan datos por enviar'
        });
    }

    // Crear el objeto
    let projectToSave = new Project(body);

    // Guardar el objeto en la base de datos
    projectToSave.save().then(project => {

        return res.status(200).send({
            status: 'success',
            project
        });

    }).catch(error => {
         return res.status(500).send({
            status: 'error',
            message: 'Error al guardar el proyecto',
            error
        });
    });
}


const list = (req, res) => {

    Project.find()
    .then(projects => {
        
        if(!projects){
            return res.status(404).send({
                status: 'error',
                message: 'No hay proyectos para mostrar'
            });
        }

        return res.status(200).send({
            status: 'success',
            projects
        });

    }).catch(error => {
        return res.status(500).send({
            status: 'error',
            message: 'Error al obtener los proyectos',
            error
        });
    });
}


const item = (req, res) => {
   
    let id = req.params.id;

    // Validar que el id tenga formato de ObjectId antes de consultar
    if(!isValidObjectId(id)){
        return res.status(400).send({
            status: 'error',
            message: 'El id del proyecto no es válido'
        });
    }

    Project.findById(id)
    .then(project => {
        
        if(!project){
            return res.status(404).send({
                status: 'error',
                message: 'No se encontró el proyecto'
            });
        }

        return res.status(200).send({
            status: 'success',
            project
        });
    }).catch(error => {
        return res.status(500).send({
            status: 'error',
            message: 'Error al obtener el proyecto',
            error
        });
    });
}


const deleteProject = (req, res) => {
   
    let id = req.params.id;

    // Validar que el id tenga formato de ObjectId antes de consultar
    if(!isValidObjectId(id)){
        return res.status(400).send({
            status: 'error',
            message: 'El id del proyecto no es válido'
        });
    }

    Project.findByIdAndDelete(id)
    .then(project => {
        
        if(!project){
            return res.status(404).send({
                status: 'error',
                message: 'No se encontró el proyecto a eliminar'
            });
        }

        return res.status(200).send({
            status: 'success',
            project
        });
    }).catch(error => {
        return res.status(500).send({
            status: 'error',
            message: 'Error al eliminar el proyecto',
            error
        });
    });
}

const update = (req, res) => {

    let body = req.body;

    // Validar que el id tenga formato de ObjectId antes de consultar
    if(!body || !body._id){
        return res.status(400).send({
            status: 'error',
            message: 'No se han enviado los datos del proyecto a actualizar'
        });
    }

    if(!isValidObjectId(body._id)){
        return res.status(400).send({
            status: 'error',
            message: 'El id del proyecto no es válido'
        });
    }

    Project.findByIdAndUpdate(body._id, body, { new: true, runValidators: true })
    .then(projectUpdated => {

        if(!projectUpdated){
            return res.status(404).send({
                status: 'error',
                message: 'No se encontró el proyecto a actualizar'
            });
        }

        return res.status(200).send({
            status: 'success',
            projectUpdated
        });
        
    }).catch(error => {

        // Errores de validación del esquema (p. ej. campos obligatorios vacíos): fallo del cliente
        if(error.name === 'ValidationError'){
            return res.status(400).send({
                status: 'error',
                message: 'Datos no válidos',
                fields: Object.keys(error.errors)
            });
        }

        return res.status(500).send({
            status: 'error',
            message: 'Error al actualizar el proyecto',
            error
        });
    });

}

// Extrae del archivo subido por multer su ruta (normalizada, con "/") y su nombre
const extractPath = (file) => {
    return {
        path: file.path.split(path.sep).join('/'),
        fileName: path.basename(file.path)
    };
};

// Extrae la extensión del archivo subido, en minúsculas y con el punto (p. ej. ".png")
const extractExtension = (file) => {
    return path.extname(file.originalname).toLowerCase();
};

const uploadImage = (req, res) => {

    let id = req.params.id;

    // Multer ya ha guardado el archivo en disco: si algo falla, hay que borrarlo para no dejar huérfanos
    const removeFile = () => {
        if(req.file){
            fs.unlink(req.file.path, () => {});
        }
    };

    if(!req.file){
        return res.status(400).send({
            status: 'error',
            message: 'No se ha enviado ninguna imagen (campo "file0")'
        });
    }

    // Solo se aceptan imágenes: el mimetype lo envía el cliente, así que se comprueba también la extensión
    const extension = extractExtension(req.file);

    if(!req.file.mimetype.startsWith('image/') || !ALLOWED_EXTENSIONS.includes(extension)){
        removeFile();
        return res.status(400).send({
            status: 'error',
            message: 'El archivo enviado no es una imagen válida (png, jpg, jpeg, gif o webp)'
        });
    }

    if(!isValidObjectId(id)){
        removeFile();
        return res.status(400).send({
            status: 'error',
            message: 'El id del proyecto no es válido'
        });
    }

    // Guardar en MongoDB el nombre del archivo en el campo "image" del proyecto
    const { path: filePath, fileName } = extractPath(req.file);

    Project.findByIdAndUpdate(id, { image: fileName }, { new: true })
    .then(projectUpdated => {

        if(!projectUpdated){
            removeFile();
            return res.status(404).send({
                status: 'error',
                message: 'No se encontró el proyecto'
            });
        }

        return res.status(200).send({
            status: 'success',
            project: projectUpdated,
            file: fileName,
            path: filePath,
            extension
        });

    }).catch(error => {
        removeFile();
        return res.status(500).send({
            status: 'error',
            message: 'Error al guardar la imagen del proyecto',
            error
        });
    });
}


module.exports = {
    save,
    list,
    item,
    deleteProject,
    update,
    uploadImage
};