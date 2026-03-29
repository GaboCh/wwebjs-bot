const histories = {};

const handleHistory = (phoneNumber, inside) => {
    if (!histories[phoneNumber]) {
        histories[phoneNumber] = [];
    }
    histories[phoneNumber].push(inside);
    console.log('history', histories);
}

const getHistory = (phoneNumber, k = 15) => {
    return (histories[phoneNumber] ?? []).slice(-k);
}

const getHistoryParse = (phoneNumber, k = 15) => {
    const limitHistory = (histories[phoneNumber] ?? []).slice(-k);
    return limitHistory.reduce((prev, current) => {
        const msg = current.role === 'user' ? `Usuario: "${current.content}"` : `\nAsistente: "${current.content}"\n`;
        return prev + msg;
    }, ``);
}

const clearHistory = (phoneNumber) => {
    delete histories[phoneNumber];
}

module.exports = { handleHistory, getHistory, getHistoryParse, clearHistory };
