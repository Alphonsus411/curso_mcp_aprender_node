// Cargar express(HTTP) y crear un router para manejar las rutas relacionadas con los proyectos.
const express = require('express');
const router = express.Router();

// Cargar controlador
const ProjectController = require('../controllers/project');

// Definir rutas para los proyectos
router.post('/save', ProjectController.save);
router.get('/list', ProjectController.list);
router.get('/item/:id', ProjectController.item);
router.delete('/delete/:id', ProjectController.deleteProject);
router.put('/update', ProjectController.update);

// Exportar rutas
module.exports = router;