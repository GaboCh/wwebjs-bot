const axios = require('axios');
const { MessageMedia } = require('whatsapp-web.js');

/**
 * Realiza una llamada a la API de procesamiento de mensajes
 * @param {string} message - Mensaje enviado por el usuario
 * @param {string} phoneNumber - Número de WhatsApp del usuario
 * @param {string} user_id - ID del usuario en WhatsApp
 * @returns {Promise<string>} - Respuesta de la API
 */
const callAPI = async (message, phoneNumber, user_id) => {
    try {
        const response = await axios.post('http://127.0.0.1:5000/api/process', {
            text: message,
            history: [], // Aquí puedes usar getHistoryParse(phoneNumber)
            user_id: user_id
        });
        return response.data.reply;
    } catch (error) {
        console.error('❌ Error en la API:', error);
        return 'Hubo un error al procesar tu mensaje.';
    }
};

/**
 * Llama al endpoint para cargar un nuevo producto
 * @param {Object} producto - Datos del producto a cargar
 * @returns {Promise<Object>} - Respuesta de la API
 */
const obtenerProductos = async () => {
    try {
        const response = await axios.get('http://127.0.0.1:5000/api/productos'); // GET en lugar de POST
        return response.data;
    } catch (error) {
        console.error('❌ Error al obtener productos:', error);
        return { error: 'No se pudo obtener la lista de productos.' };
    }
};

/**
 * Llama al endpoint para recargar stock de un producto
 * @param {Object} producto - Datos del producto a recargar
 * @returns {Promise<Object>} - Respuesta de la API
 */
const recargarProducto = async (producto) => {
    try {
        const response = await axios.post('http://127.0.0.1:5000/api/recargar_productos', producto);
        return response.data;
    } catch (error) {
        console.error('❌ Error al recargar producto:', error);
        return { error: 'No se pudo recargar el producto.' };
    }
};


/**
 * Llama al backend para generar una orden desde el historial de conversación.
 * @param {string} user_id - ID del usuario en WhatsApp
 * @returns {Promise<Object>} - Respuesta de la API con la orden creada
 */
const crearOrdenDesdeHistorial = async (user_id) => {
    try {
        const response = await axios.post("http://127.0.0.1:5000/api/crear_orden_desde_historial", {
            user_id
        });

        return response.data;
    } catch (error) {
        console.error("❌ Error al crear la orden desde el historial:", error);
        return { error: "No se pudo generar la orden." };
    }
};


/**
 * Obtiene y envía la imagen de un producto a WhatsApp
 * @param {Object} msg - Objeto del mensaje recibido en WhatsApp
 * @param {string} productoId - ID del producto a buscar
 */
const enviarImagenProducto = async (msg, productoId) => {
    try {
        const response = await axios.get(`http://127.0.0.1:5000/api/producto/imagen/${productoId}`, { responseType: 'arraybuffer' });

        if (response.status === 200) {
            const imageData = Buffer.from(response.data, 'binary').toString('base64');
            const media = new MessageMedia('image/jpeg', imageData);
            await msg.reply(media);
        } else {
            await msg.reply("No encontré una imagen para este producto.");
        }
    } catch (error) {
        console.error('❌ Error al obtener la imagen:', error);
        await msg.reply("Hubo un problema al obtener la imagen del producto.");
    }
};

module.exports = { callAPI, obtenerProductos , recargarProducto, crearOrdenDesdeHistorial, enviarImagenProducto };
