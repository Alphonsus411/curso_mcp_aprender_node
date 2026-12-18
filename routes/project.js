// Cargar express(HTTP) y crear un router para manejar las rutas relacionadas con los proyectos.
const express = require('express');
const router = express.Router();

// Cargar controlador
const ProjectController = require('../controllers/project');

// Configurar multer para manejar la subida de archivos
const multer = require('multer');
const storage = multer.diskStorage({
    destination: ( req, file, cb) => {
        cb(null, './uploads/images');
    },
    filename: ( req, file, cb) => {
        cb(null, "project-" + Date.now() + "-" + file.originalname);
    }
});

// Middleware para manejar la subida de archivos
const upload = multer({ storage: storage });

// Definir rutas para los proyectos
router.post('/save', upload.single('image'), ProjectController.save);
router.get('/list', ProjectController.list);
router.get('/item/:id', ProjectController.item);
router.delete('/delete/:id', ProjectController.deleteProject);
router.put('/update', ProjectController.update);
router.put('/upload/:id', upload.single('file0'), ProjectController.uploadImage);
router.get('/image/:fileName', ProjectController.getImage);
router.get('/item/:id/image', ProjectController.getProjectImage);

// Exportar rutas
module.exports = router;