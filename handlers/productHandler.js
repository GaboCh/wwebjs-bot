const { recargarProducto } = require('../services/apiService');

/**
 * Maneja la actualización del catálogo de productos.
 * @returns {Promise<void>}
 */
const handleRecargarProductos = async () => {
    try {
        console.log("🔄 Actualizando catálogo de productos...");
        
        // Llamar a la API para obtener productos actualizados
        const apiResponse = await recargarProducto();

        if (!apiResponse || apiResponse.error) {
            console.error("❌ No se pudo actualizar la lista de productos.");
            return;
        }

        // Guardar los productos en memoria (puedes modificar esto según tu lógica)
        global.productosActualizados = apiResponse;

        console.log("✅ Catálogo de productos actualizado correctamente.");
    } catch (error) {
        console.error("❌ Error al actualizar productos:", error);
    }
};

// Exportar la función
module.exports = { handleRecargarProductos };
