// src/utils/Notify.js
// Version: 0.9
// Descrição: Sistema de feedback visual (Toasts).

window.Notify = {
    container: null,

    init() {
        if (!document.getElementById('toast-container')) {
            this.container = document.createElement('div');
            this.container.id = 'toast-container';
            // CSS Fallback inline
            this.container.style.cssText = "position: fixed; top: 20px; left: 50%; transform: translateX(-50%); z-index: 9999; display: flex; flex-direction: column; gap: 10px; pointer-events: none;";
            document.body.appendChild(this.container);
        } else {
            this.container = document.getElementById('toast-container');
        }
    },

    show(msg, type = 'info') {
        if (!this.container) this.init();
        // No seu Notify.js, dentro de show(msg, type):
        if (type === 'error') {
            if (window.AudioSystem) window.AudioSystem.play('error');
        }
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;

        // Ícones baseados no tipo
        let icon = 'ℹ️';
        if (type === 'success') icon = '✅';
        if (type === 'error') icon = '❌';
        if (type === 'warn') icon = '⚠️';
        if (type === 'cheat') icon = '🛠️';

        toast.innerHTML = `<span class="toast-icon">${icon}</span> ${msg}`;

        // Estilo inline básico de fallback
        if (!toast.classList.contains('toast')) {
            toast.style.background = "#222";
            toast.style.color = "#fff";
            toast.style.padding = "10px 20px";
            toast.style.borderRadius = "4px";
            toast.style.border = "1px solid #444";
            toast.style.fontFamily = "monospace";
        }

        this.container.appendChild(toast);

        // Som via SoundManager (se existir)
        if (window.SoundManager) {
            if (type === 'error') window.SoundManager.play('error');
            else window.SoundManager.play('build');
        }

        // Animação de entrada
        requestAnimationFrame(() => toast.classList.add('show'));

        // Remoção automática
        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    }
};

// Inicializa imediatamente para estar pronto no boot
window.addEventListener('DOMContentLoaded', () => window.Notify.init());