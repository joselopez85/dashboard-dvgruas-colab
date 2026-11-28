/**
 * Pila compartida de modales abiertos.
 *
 * El estado vive en el módulo (no en cada instancia de `ModalShell`) para que
 * varios modales simultáneos (selector de usuario sobre el formulario) se
 * apilen en orden, solo el superior atienda al teclado y el bloqueo del scroll
 * del body se libere cuando se cierra el último.
 */
const pila = [];
let abiertos = 0;
let paddingAnterior = '';

/** Profundidad del próximo modal que se monte (1 = primero). */
export function profundidadModal() {
  return pila.length + 1;
}

/** Registra un modal y bloquea el scroll si es el primero. */
export function registrarModal(id) {
  abiertos += 1;
  pila.push(id);

  if (abiertos !== 1) return;

  const scrollbar = window.innerWidth - document.documentElement.clientWidth;
  paddingAnterior = document.body.style.paddingRight;

  if (scrollbar > 0) {
    document.body.style.paddingRight = `${scrollbar}px`;
  }

  document.body.classList.add('modal-open');
}

/** Quita un modal y libera el scroll cuando no queda ninguno. */
export function desregistrarModal(id) {
  abiertos = Math.max(0, abiertos - 1);

  const indice = pila.lastIndexOf(id);
  if (indice >= 0) pila.splice(indice, 1);

  if (abiertos !== 0) return;

  document.body.classList.remove('modal-open');
  document.body.style.paddingRight = paddingAnterior;
}

/** `true` si el modal indicado es el que está encima de todos. */
export function esModalSuperior(id) {
  return pila[pila.length - 1] === id;
}
