// src/core/EventBus.js
// Version: 0.9
// Descrição: Barramento de eventos para comunicação entre módulos.

window.EventBus = {
    listeners: {},

    // Registra um ouvinte para um evento
    on(event, callback) {
        if (!this.listeners[event]) {
            this.listeners[event] = [];
        }
        this.listeners[event].push(callback);
    },

    // Remove um ouvinte
    off(event, callback) {
        if (!this.listeners[event]) return;
        this.listeners[event] = this.listeners[event].filter(cb => cb !== callback);
    },

    // Dispara um evento com dados
    emit(event, data) {
        if (this.listeners[event]) {
            this.listeners[event].forEach(callback => {
                try {
                    callback(data);
                } catch (e) {
                    console.error(`Erro no EventBus [${event}]:`, e);
                }
            });
        }
    }
};