const mongoose = require('mongoose');

const connection = async () => {
    try {

      await mongoose.connect('mongodb://localhost:27017/bd-portafolio');

      console.log('Conexión a la base de datos establecida correctamente');

    } catch (error) {
        console.log(error);

        throw new Error('No se ha podido establecer la conexión con la base de datos');
    }
}

module.exports = connection;