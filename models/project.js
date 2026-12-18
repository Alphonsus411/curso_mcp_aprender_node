// Importar la librería Mongoose
const path = require('path');
const { Schema, model } = require('mongoose');


// Crear un esquema (estructura de cada documento) para el modelo "Project"
const ProjectSchema = new Schema({
    name: {
        type: String,
        required: true,
        trim: true
    },
    description: {
        type: String,
        required: true,
    },
    state: {
        type: String,
        required: true,
        default: 'In progress'
    },
    image: {
        type: String,
        default: "default.jpg"
    },
    created_at: {
        type: Date,
        default: Date.now
    }
});



// Carpeta donde se guardan las imágenes de los proyectos
const UPLOADS_DIR = path.join('uploads', 'images');

// Devuelve la ruta absoluta de la imagen del proyecto (basename evita salir de la carpeta de imágenes)
ProjectSchema.methods.getImagePath = function () {
    return path.resolve(UPLOADS_DIR, path.basename(this.image || 'default.jpg'));
};


// Crear el modelo, indicarle la colección donde se van a guardar los documentos
// Exportar el modelo para poder usarlo en otros archivos

module.exports = model('Project', ProjectSchema, 'projects');

