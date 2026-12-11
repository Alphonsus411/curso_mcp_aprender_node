// Importar las dependencias necesarias
const connection = require('./database/connection');
const express = require('express');
const cors = require('cors');


// Conexión a la base de datos
connection();

// Crear el servidor Express
const app = express();
const port = process.env.PORT || 3000;

// Configurar el cors para permitir solicitudes desde cualquier origen
app.use(cors());

// Convertir los datos del body a objetos
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Cargar rutas
const projectRoutes = require('./routes/project');

app.use('/api/project', projectRoutes);

//Crear endpoints de prueba

app.get("/", (req, res) => {

    console.log("La ruta raíz se ha ejecutado correctamente");

    return res.status(200).send([
        {
     curso: "Master en Frameworks JS",
     autor: "Victor Robles",
     url: "victorroblesweb.es"   
    },
    {
     curso: "Master en React",
     autor: "Victor Robles",
     url: "victorroblesweb.es"
    }
])  

});

app.get('/pruebitas', (req, res) => {

    console.log('Se ha ejecutado mi endpoint de prueba');

    return res.status(200).send(`
        <section>
            <h1>Estoy aprendiendo Node.js</h1>
            <h2>Con Victor Robles Web</h2>
            <p>Esto es una prueba de una ruta.</p>
        </section>
    `);

});

// Poner el servidor a escuchar
app.listen(port, () => {
  console.log(`Servidor escuchando en el puerto ${port}`);
});