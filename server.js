require('dotenv').config(); // Carga las variables del archivo .env

const express = require('express');
const mongoose = require('mongoose');
const path = require('path');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Lee la variable del archivo .env
const MONGO_URI = process.env.MONGODB_URI;

mongoose.connect(MONGO_URI)
    .then(() => console.log("Conectado a MongoDB Atlas exitosamente"))
    .catch(err => console.error("Error conectando a MongoDB:", err));

// Esquema flexible (NoSQL) que soporta unidades discretas y a granel
const productoSchema = new mongoose.Schema({
    nombre: { type: String, required: true },
    tipo: { type: String, enum: ['unidad', 'granel'], required: true },
    cantidad: { type: Number, required: true }, // Ej: 15 unidades o 2.5 kg/litros
    unidadMedida: { type: String }, // Ej: 'kg', 'g', 'litros', 'ml' (solo para granel)
    stockMinimo: { type: Number, default: 0 },
    categoria: { type: String } // Ej: 'Bebidas', 'Carnes', 'Utensilios'
}, { timestamps: true });

const Producto = mongoose.model('Producto', productoSchema);

// API: Obtener todos los productos
app.get('/api/productos', async (req, res) => {
    try {
        const productos = await Producto.find().sort({ createdAt: -1 });
        res.json(productos);
    } catch (error) {
        res.status(500).json({ error: "Error al obtener el inventario" });
    }
});

// API: Agregar un producto nuevo
app.get('/api/productos', async (req, res) => {
    try {
        const productos = await Producto.find();
        res.json(productos);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/productos', async (req, res) => {
    try {
        const nuevoProducto = new Producto(req.body);
        await nuevoProducto.save();
        res.status(201).json(nuevoProducto);
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

// API: Eliminar un producto
app.delete('/api/productos/:id', async (req, res) => {
    try {
        await Producto.findByIdAndDelete(req.params.id);
        res.json({ mensaje: "Producto eliminado correctamente" });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Servidor corriendo en el puerto ${PORT}`);
});

// API: Obtener lista de categorías únicas existentes
app.api_categorias = app.get('/api/categorias', async (req, res) => {
  try {
    // distinct busca todos los valores únicos del campo 'categoria'
    const categorias = await Producto.distinct('categoria');
    // Filtramos posibles nulos o vacíos
    res.json(categorias.filter(c => c && c.trim() !== ''));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// API: Modificar stock (sumar o restar cantidad)
app.patch('/api/productos/:id', async (req, res) => {
  try {
    const { cantidadCambio } = req.body;
    const producto = await Producto.findById(req.params.id);
    if (!producto) return res.status(404).json({ error: "Producto no encontrado" });

    producto.cantidad += cantidadCambio;
    if (producto.cantidad < 0) producto.cantidad = 0; // Evita stocks negativos
    
    await producto.save();
    res.json(producto);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});