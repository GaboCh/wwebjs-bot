const { Client, MessageMedia } = require('whatsapp-web.js');
const puppeteer = require('puppeteer-core');
const qrcode = require('qrcode-terminal');
const axios = require('axios');
const { handleHistory, getHistoryParse } = require('./handleHistory');
const ffmpeg = require('fluent-ffmpeg');  // Módulo para convertir formatos de audio
const ffmpegPath = require('ffmpeg-static'); // Encuentra la ruta de ffmpeg
const { enviarImagenProducto, obtenerProductos } = require('./services/apiService');
const { handleRecargarProductos } = require('./handlers/productHandler');
const { handleCrearOrdenDesdeHistorial } = require("./handlers/orderHandler");



// Configurar la ruta de ffmpeg
ffmpeg.setFfmpegPath(ffmpegPath);

/**
 * Función para realizar una llamada a la API Flask
 * @param {string} message - Mensaje recibido
 * @param {string} phoneNumber - Número de teléfono del usuario
 * @param {string} user_id - ID del usuario
 * @returns {Promise<string>} - Respuesta de la API
 */
const callAPI = async (message, phoneNumber, user_id) => {
    try {
        const history = getHistoryParse(phoneNumber);
        const response = await axios.post('http://127.0.0.1:5000/api/process', {
            text: message,
            history: history,
            user_id: user_id
        });
        return response.data.reply;
    } catch (error) {
        console.error('Error al llamar a la API:', error);
        return 'Lo siento, hubo un error al procesar tu mensaje.';
    }
};

// Crear e inicializar cliente de WhatsApp
const client = new Client({
    puppeteer: {
        executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
        headless: false,
        slowMo: 50,
    },
    logger: console
});

// Generar código QR para autenticación
client.on('qr', qr => {
    qrcode.generate(qr, { small: true });
});

// Evento cuando el cliente está listo
client.once('ready', () => {
    console.log('Listo! Whatsapp conectado.');
});

// Inicializar cliente de WhatsApp
client.initialize();

/**
 * Función para introducir un retraso (delay) en la ejecución
 * @param {number} ms - Milisegundos a esperar
 * @returns {Promise<void>}
 */
const delay = ms => new Promise(res => setTimeout(res, ms));

// Obtener productos al iniciar
let PRODUCTS = {}; // 💡 Ahora es una variable global
(async () => {
    PRODUCTS = await obtenerProductos();
    console.log("📦 Productos cargados en memoria.");
})();

/**
 * Convierte un archivo de audio WAV a OGG con codec OPUS
 * @param {string} inputPath - Ruta del archivo WAV de entrada
 * @param {string} outputPath - Ruta del archivo OGG de salida
 * @returns {Promise<string>} - Ruta del archivo convertido
 */
const convertToOpusOgg = (inputPath, outputPath) => {
    return new Promise((resolve, reject) => {
        ffmpeg(inputPath)
            .audioCodec('libopus')
            .format('ogg')
            .on('end', () => {
                console.log(`Conversión completada: ${outputPath}`);
                resolve(outputPath);
            })
            .on('error', (err) => {
                console.error('Error al convertir el audio:', err);
                reject(err);
            })
            .save(outputPath);
    });
};

// Evento cuando se recibe un mensaje
client.on('message', async (msg) => {
    try {
        client.on('message', async (msg) => {
            // 🔄 Llamar a la función para actualizar productos en cada mensaje recibido
            await handleRecargarProductos();
        });
        const mensaje = msg.body.toLowerCase();
        // Verificar si el mensaje es de un chat individual
        if (!msg.from.endsWith('@c.us')) return;

        const chat = await msg.getChat();
        const user_id = chat.id.user;
        const phoneNumber = msg.from;

        // Almacenar mensaje en el historial
        handleHistory(phoneNumber, { role: 'user', content: msg.body });

        // Llamar a la API para obtener una respuesta
        await delay(7000);
        const apiResponse = await callAPI(msg.body, phoneNumber, user_id);
        handleHistory(phoneNumber, { role: 'assistant', content: apiResponse });

        // Detección de preguntas o saludos
        if (msg.body.match(/(hola|cómo|qué|quién|cuándo|dónde|por qué|cuál|cuáles|\?)/i)) {
            await chat.sendStateTyping();
            await delay(5000);
            await msg.reply(apiResponse);
        } else {
            await chat.sendStateTyping();
            await delay(5000);
            await client.sendMessage(phoneNumber, apiResponse);
        }

        // Si el usuario confirma la compra, se genera la orden desde el historial
        if (mensaje.includes("confirmar compra")) {
            await handleCrearOrdenDesdeHistorial(msg, client, user_id);
            return;
        }

        // Manejo de mensajes que soliciten audio
        if (msg.body.match(/(Audio|audio)/i)) {
            await delay(3000);
            await chat.sendStateTyping();
            await chat.sendStateRecording();

            try {
                // Llamada a la API para generar el audio
                const voiceResponse = await axios.post('http://127.0.0.1:5001/predict', {
                    text_prompt: apiResponse,
                    reference_audio: "C:\\llama\\openvoice-api-python\\Reference _audio\\mujer1.wav",
                    use_microphone: false,
                    parameter_8: "ES",
                    speed: 0.8
                });

                if (voiceResponse.data.files && voiceResponse.data.files.length > 0) {
                    const audioPath = voiceResponse.data.files[0];
                    const outputAudioPath = audioPath.replace('.wav', '.ogg');

                    // Convertir el archivo a formato OGG
                    await convertToOpusOgg(audioPath, outputAudioPath);

                    // Enviar el archivo de audio
                    const audioMessage = MessageMedia.fromFilePath(outputAudioPath);
                    await client.sendMessage(msg.from, audioMessage, { sendAudioAsVoice: true });
                } else {
                    throw new Error('No se generó ningún archivo de audio');
                }
            } catch (audioError) {
                console.error('Error al generar o enviar el audio:', audioError);
                await client.sendMessage(msg.from, 'Lo siento, hubo un error al generar el audio.');
            }
        }

        // Manejo de solicitud de imágenes
        if (mensaje.includes("imagen de")) {
            const palabras = mensaje.split(" ");
            const productoNombre = palabras.slice(2).join(" ").toLowerCase().trim(); // Normalización del nombre

            // Asegurarse de que PRODUCTS está actualizado antes de buscar
            if (Object.keys(PRODUCTS).length === 0) {
                PRODUCTS = await obtenerProductos();
            }

            const productoEncontrado = Object.entries(PRODUCTS).find(([id, prod]) =>
                prod.nombre.toLowerCase().trim() === productoNombre
            );

            if (productoEncontrado) {
                const productoId = productoEncontrado[0];
                await enviarImagenProducto(msg, productoId);
            } else {
                await msg.reply("No encontré el producto que mencionaste.");
            }
        }

    } catch (error) {
        console.error('Error al procesar el mensaje:', error);
        await client.sendMessage(msg.from, 'Lo siento, hubo un error al procesar tu solicitud.');
    }
});

