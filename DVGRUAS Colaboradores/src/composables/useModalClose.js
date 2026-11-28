import { unref } from 'vue';

/**
 * Cierre de un modal hijo.
 *
 * Usa el método expuesto por `ModalShell` (ref del componente). Si la ref no
 * está disponible o falla, emite `close` directamente para que el botón nunca
 * quede sin respuesta.
 *
 * @param {import('vue').Ref} shellRef Ref al componente `ModalShell`.
 * @param {(evento: string) => void} [emit] Emisor del componente hijo.
 * @returns {() => void}
 */
export function useModalClose(shellRef, emit) {
  return function cerrarModal() {
    const shell = unref(shellRef);

    if (typeof shell?.requestClose === 'function') {
      try {
        shell.requestClose();
        return;
      } catch {
        // Si la instancia está rota, se cae al cierre directo.
      }
    }

    emit?.('close');
  };
}
