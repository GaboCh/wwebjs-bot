const { crearOrdenDesdeHistorial } = require("../services/apiService");

/**
 * Maneja la creación de órdenes desde el historial y las envía por WhatsApp.
 * @param {Object} msg - Mensaje de WhatsApp recibido
 * @param {Object} client - Cliente de WhatsApp
 * @returns {Promise<void>}
 */
const handleCrearOrdenDesdeHistorial = async (msg, client, usuario) => {
    try {
        const user_id = usuario;
        const phoneNumber = msg.from;

        // 🔹 Llamar al backend para obtener la orden desde el historial
        const apiResponse = await crearOrdenDesdeHistorial(user_id);

        if (apiResponse.error) {
            await msg.reply("❌ No se pudo generar la orden. Inténtalo de nuevo.");
            return;
        }

        // 🔹 Formatear la orden para enviarla por WhatsApp
        let mensajeOrden = `🛒 *Orden Generada desde Historial* 🛒\n`;
        mensajeOrden += `📌 *ID de Orden:* ${apiResponse.order_id}\n`;
        mensajeOrden += `📜 *Historial Usado:* ${apiResponse.history_used}\n`;
        mensajeOrden += `📦 *Producto:* ${apiResponse.product.nombre} - Precio: ${apiResponse.product.precio}\n`;
        mensajeOrden += `✅ *Confirmación:* ${apiResponse.reply}\n`;

        // 🔹 Enviar la orden al usuario
        //await client.sendMessage(phoneNumber, mensajeOrden);

        // 🔹 Enviar la orden al encargado de envíos/pagos
        const encargadoPhone = "593958802089@c.us"; // Cambia esto al número real del encargado
        await client.sendMessage(encargadoPhone, `📢 *Nueva Orden para Procesar* 📢\n${mensajeOrden}`);

        console.log(`✅ Orden enviada al usuario y a ${encargadoPhone} para verificación.`);
        return;
    } catch (error) {
        console.error("❌ Error al procesar la orden desde historial:", error);
        await msg.reply("Hubo un error al procesar tu orden.");
    }
};

module.exports = { handleCrearOrdenDesdeHistorial };
