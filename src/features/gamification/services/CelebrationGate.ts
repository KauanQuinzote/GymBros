type Listener = (held: boolean) => void;

let holds = 0;
const listeners = new Set<Listener>();
const notify = () => listeners.forEach((listener) => listener(holds > 0));

/**
 * Segura a celebração de conquistas enquanto outra tela precisa do foco (ex.: modal de fim de
 * treino). Cada `hold()` devolve uma função que libera só aquele hold; chamá-la de novo não faz nada.
 */
export const CelebrationGate = {
  hold(): () => void {
    holds += 1;
    notify();
    let released = false;
    return () => {
      if (released) return;
      released = true;
      holds = Math.max(0, holds - 1);
      notify();
    };
  },

  isHeld: (): boolean => holds > 0,

  subscribe(listener: Listener): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },

  /** Apenas para testes. */
  resetForTests() {
    holds = 0;
    listeners.clear();
  },
};
