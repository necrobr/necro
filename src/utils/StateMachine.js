// src/utils/StateMachine.js
// Version: 1.0 (Architecture Base)

window.State = class State {
    enter(entity) {}
    execute(entity) {}
    exit(entity) {}
};

window.StateMachine = class StateMachine {
    constructor(owner) {
        this.owner = owner;
        this.currentState = null;
        this.previousState = null;
    }

    changeState(newState) {
        if (!newState) return;

        // Salva estado anterior (útil para "voltar ao trabalho" depois de fugir)
        this.previousState = this.currentState;

        // Sai do estado atual
        if (this.currentState) {
            this.currentState.exit(this.owner);
        }

        // Entra no novo estado
        this.currentState = newState;
        
        // Sincroniza com a propriedade antiga para compatibilidade com Save/Render
        // (Isso mantém o resto do seu jogo funcionando sem quebrar tudo)
        if (this.owner) {
            this.owner.state = newState.name || 'unknown'; 
        }

        this.currentState.enter(this.owner);
    }

    update() {
        if (this.currentState) {
            this.currentState.execute(this.owner);
        }
    }

    // Retorna para o estado anterior
    revert() {
        if (this.previousState) {
            this.changeState(this.previousState);
        }
    }
};