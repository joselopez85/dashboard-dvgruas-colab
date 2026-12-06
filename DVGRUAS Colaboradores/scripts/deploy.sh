#!/usr/bin/env bash
#
# Despliegue del front estático dvgruas-dashboard al VPS (Linux/macOS).
#
# Compila en local, sube SOLO dist/ y publica mediante releases + symlink.
# No toca Caddy, pm2, Postgres ni el backend.
#
# Uso:
#   scripts/deploy.sh
#   scripts/deploy.sh --yes
#   scripts/deploy.sh --sin-build --yes
#   scripts/deploy.sh --sin-ci --yes
#   scripts/deploy.sh --clave ~/.ssh/id_ed25519 --yes
#   scripts/deploy.sh --rollback --yes
#   scripts/deploy.sh --rollback --release 20261205-153000-a1b2c3d --yes
#
# Requisitos: bash, git, node, npm, ssh, scp, tar y curl.
# La autenticación SSH usa clave/ssh-agent. No hay contraseñas.

set -euo pipefail

SERVIDOR="${SERVIDOR:-root@187.33.153.13}"
DESTINO="${DESTINO:-/var/www/dvgruas-dashboard}"
DOMINIO="${DOMINIO:-https://dvgruas.cc}"
MANTENER="${MANTENER:-3}"
SIN_BUILD=0
SIN_CI=0
YES=0
ROLLBACK=0
RELEASE=""
CLAVE=""

uso() {
    sed -n '2,22p' "$0" | sed 's/^# \{0,1\}//'
}

while [ "$#" -gt 0 ]; do
    case "$1" in
        --servidor)
            SERVIDOR="$2"
            shift 2
            ;;
        --destino)
            DESTINO="$2"
            shift 2
            ;;
        --dominio)
            DOMINIO="$2"
            shift 2
            ;;
        --mantener)
            MANTENER="$2"
            shift 2
            ;;
        --release)
            RELEASE="$2"
            shift 2
            ;;
        --clave)
            CLAVE="$2"
            shift 2
            ;;
        --sin-build)
            SIN_BUILD=1
            shift
            ;;
        --sin-ci)
            SIN_CI=1
            shift
            ;;
        --yes|-y)
            YES=1
            shift
            ;;
        --rollback)
            ROLLBACK=1
            shift
            ;;
        --help|-h)
            uso
            exit 0
            ;;
        *)
            echo "[deploy] Opción desconocida: $1" >&2
            exit 1
            ;;
    esac
done

DOMINIO="${DOMINIO%/}"
RAIZ_APP="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SELLO="$(date +%Y%m%d-%H%M%S)"
SSH_ARGS=(-o ConnectTimeout=15)
SCP_ARGS=(-o ConnectTimeout=15)

if [ -n "$CLAVE" ]; then
    SSH_ARGS+=(-i "$CLAVE")
    SCP_ARGS+=(-i "$CLAVE")
fi

HELPER_LOCAL="$RAIZ_APP/scripts/deploy-remote.sh"
HELPER_SUBIDA=""
HELPER_REMOTO="/tmp/dvgruas-deploy-remote-${SELLO}.sh"
TAR_REMOTO="/tmp/dvgruas-dashboard-${SELLO}.tar.gz"
TAR_LOCAL="$(mktemp "${TMPDIR:-/tmp}/dvgruas-dashboard-${SELLO}.XXXXXX")"

log() { echo "[deploy] $*"; }
fallar() { echo "[deploy] ERROR: $*" >&2; exit 1; }

limpiar_local() {
    rm -f "$TAR_LOCAL" "$HELPER_SUBIDA"
}
trap limpiar_local EXIT

exigir() {
    command -v "$1" >/dev/null 2>&1 || fallar "falta el comando '$1'."
}

confirmar() {
    local palabra="$1"
    local mensaje="$2"

    [ "$YES" -eq 1 ] && return 0

    printf '\n%s\n' "$mensaje"
    read -r -p "Escribe $palabra para continuar: " respuesta
    [ "$respuesta" = "$palabra" ] || fallar "operación cancelada."
}

comprobar_node() {
    local version mayor menor
    version="$(node -v 2>/dev/null || true)"
    [ -n "$version" ] || fallar "no se pudo ejecutar 'node -v'."

    version="${version#v}"
    mayor="${version%%.*}"
    resto="${version#*.}"
    menor="${resto%%.*}"

    ok=0
    if [ "$mayor" -eq 22 ] && [ "$menor" -ge 18 ]; then ok=1; fi
    if [ "$mayor" -eq 24 ] && [ "$menor" -ge 12 ]; then ok=1; fi
    if [ "$mayor" -gt 24 ]; then ok=1; fi
    [ "$ok" -eq 1 ] || fallar "Node $version no cumple ^22.18.0 || >=24.12.0."

    log "Node: $version"
}

comando_remoto() {
    local accion="$1"
    local release="$2"

    printf 'bash %q %q %q %q' \
        "$HELPER_REMOTO" "$accion" "$DESTINO" "$release"
}

verificar_sitio() {
    local intento html reset favicon

    for intento in 1 2 3 4 5 6; do
        if html="$(curl -fsS --max-time 10 "$DOMINIO/")" &&
            printf '%s' "$html" | grep -q 'id="app"' &&
            reset="$(curl -sS -o /dev/null -w '%{http_code}' --max-time 10 "$DOMINIO/reset-password")" &&
            favicon="$(curl -sS -o /dev/null -w '%{http_code}' --max-time 10 "$DOMINIO/assets/images/favicon.png")" &&
            [ "$reset" = "200" ] &&
            [ "$favicon" = "200" ]; then
            return 0
        fi

        log "verificación $intento/6 fallida (reset=${reset:-error} favicon=${favicon:-error})."
        sleep 2
    done

    return 1
}

resumen() {
    local commit="$1"
    local activa="$2"
    local anterior="$3"
    local backup="$4"

    echo
    echo "Resumen del despliegue"
    echo "  Dominio:      $DOMINIO"
    echo "  Servidor:     $SERVIDOR"
    echo "  Commit:       $commit"
    echo "  Release:      $activa"
    echo "  Anterior:     ${anterior:-sin release anterior}"
    [ -n "$backup" ] && echo "  Backup:       $backup"
    echo "  Releases:     ${DESTINO}-releases"
    echo
    echo "Rollback:"
    echo "  $0 --rollback --yes"
}

cd "$RAIZ_APP"

[ -f package.json ] || fallar "no se encontró package.json en $RAIZ_APP."
[ -f "$HELPER_LOCAL" ] || fallar "falta el helper remoto: $HELPER_LOCAL."
[ "$MANTENER" -ge 2 ] 2>/dev/null || fallar "--mantener debe ser 2 o mayor."

HELPER_SUBIDA="$(mktemp "${TMPDIR:-/tmp}/dvgruas-deploy-remote-${SELLO}.XXXXXX")"
tr -d '\r' < "$HELPER_LOCAL" > "$HELPER_SUBIDA"

if [ -n "$RELEASE" ] && ! [[ "$RELEASE" =~ ^[A-Za-z0-9][A-Za-z0-9._-]*$ ]]; then
    fallar "el nombre de release solo admite letras, números, punto, guion y guion bajo."
fi

exigir ssh
exigir curl

if [ -n "$CLAVE" ] && [ ! -f "$CLAVE" ]; then
    fallar "no existe la clave SSH indicada: $CLAVE"
fi

if [ "$ROLLBACK" -eq 1 ]; then
    exigir scp

    confirmar "ROLLBACK" "Se va a revertir el frontend a la release anterior.

  Servidor: $SERVIDOR
  Destino:  $DESTINO
  Release:  ${RELEASE:-la anterior}"

    log "comprobando conexión SSH..."
    ssh "${SSH_ARGS[@]}" "$SERVIDOR" "true" ||
        fallar "no se pudo conectar al VPS. Revisa la clave SSH o instala la clave pública."

    log "subiendo helper remoto..."
    scp "${SCP_ARGS[@]}" "$HELPER_SUBIDA" "${SERVIDOR}:${HELPER_REMOTO}"

    OBJETIVO="${RELEASE:--}"
    log "ejecutando rollback..."
    SALIDA="$(ssh "${SSH_ARGS[@]}" "$SERVIDOR" "$(comando_remoto rollback "$OBJETIVO")")"
    printf '%s\n' "$SALIDA"

    ACTIVA="$(printf '%s\n' "$SALIDA" | sed -n 's/^ACTIVA=//p' | tail -1)"
    ANTERIOR="$(printf '%s\n' "$SALIDA" | sed -n 's/^ANTERIOR=//p' | tail -1)"

    verificar_sitio || fallar "el rollback se ejecutó, pero la verificación pública falló."

    ssh "${SSH_ARGS[@]}" "$SERVIDOR" "rm -f $(printf %q "$HELPER_REMOTO")" >/dev/null 2>&1 || true
    resumen "" "$ACTIVA" "$ANTERIOR" ""

    log "rollback completado."
    exit 0
fi

exigir git
exigir tar
exigir scp

# El repositorio Git real es la carpeta padre del proyecto:
# .../dvgruas (contiene DVGRUAS Colaboradores).
RAIZ_REPO="$(git -C "$RAIZ_APP" rev-parse --show-toplevel)"
[ -n "$RAIZ_REPO" ] || fallar "no se pudo localizar la raíz del repositorio Git desde $RAIZ_APP."
log "repo Git: $RAIZ_REPO"
log "app:      $RAIZ_APP"

if [ "$SIN_BUILD" -eq 0 ]; then
    exigir node
    exigir npm
    comprobar_node
fi

RAMA="$(git -C "$RAIZ_REPO" rev-parse --abbrev-ref HEAD)"
[ "$RAMA" = "main" ] || fallar "la rama actual es '$RAMA'. Despliega desde main."

ESTADO="$(git -C "$RAIZ_REPO" status --porcelain)"
if [ -n "$ESTADO" ]; then
    printf '%s\n' "$ESTADO" >&2
    fallar "hay cambios sin commitear en $RAIZ_REPO. Commitea o descarta antes de desplegar."
fi

COMMIT_LARGO="$(git -C "$RAIZ_REPO" rev-parse HEAD)"
COMMIT_CORTO="$(git -C "$RAIZ_REPO" rev-parse --short HEAD)"
COMMIT_TEXTO="$(git -C "$RAIZ_REPO" log -1 --pretty=format:'%h %s')"

NOMBRE_RELEASE="${SELLO}-${COMMIT_CORTO}"

confirmar "DEPLOY" "Se va a publicar el frontend en producción.

  Servidor: $SERVIDOR
  Dominio:  $DOMINIO
  Commit:   $COMMIT_TEXTO
  Release:  $NOMBRE_RELEASE
  Destino:  $DESTINO"

log "comprobando conexión SSH..."
ssh "${SSH_ARGS[@]}" "$SERVIDOR" "true" ||
    fallar "no se pudo conectar al VPS. Instala la clave pública o revisa --clave."

if [ "$SIN_BUILD" -eq 0 ]; then
    if [ "$SIN_CI" -eq 1 ]; then
        [ -d node_modules ] || fallar "no existe node_modules. Ejecuta 'npm ci' una vez sin --sin-ci."
        log "se omite npm ci (--sin-ci)."
    else
        log "npm ci..."
        if ! npm ci; then
            fallar "npm ci falló. Si node_modules está bloqueado (Vite en Windows), páralo o usa --sin-ci."
        fi
    fi

    log "npm run build..."
    VITE_API_URL="https://api.dvgruas.cc/api" npm run build
else
    log "se omite el build (--sin-build)."
fi

[ -s dist/index.html ] || fallar "no existe dist/index.html."
grep -q 'id="app"' dist/index.html ||
    fallar 'dist/index.html no contiene id="app".'

log "empaquetando dist/..."
tar -czf "$TAR_LOCAL" -C dist .

log "subiendo helper y paquete..."
scp "${SCP_ARGS[@]}" "$HELPER_SUBIDA" "${SERVIDOR}:${HELPER_REMOTO}"
scp "${SCP_ARGS[@]}" "$TAR_LOCAL" "${SERVIDOR}:${TAR_REMOTO}"

log "publicando release $NOMBRE_RELEASE..."
SALIDA="$(ssh "${SSH_ARGS[@]}" "$SERVIDOR" "bash $(printf %q "$HELPER_REMOTO") deploy $(printf %q "$DESTINO") $(printf %q "$NOMBRE_RELEASE") $(printf %q "$TAR_REMOTO") $(printf %q "$MANTENER")")"
printf '%s\n' "$SALIDA"

ACTIVA="$(printf '%s\n' "$SALIDA" | sed -n 's/^ACTIVA=//p' | tail -1)"
ANTERIOR="$(printf '%s\n' "$SALIDA" | sed -n 's/^ANTERIOR=//p' | tail -1)"
BACKUP="$(printf '%s\n' "$SALIDA" | sed -n 's/^BACKUP=//p' | tail -1)"

log "verificando $DOMINIO..."
if ! verificar_sitio; then
    log "verificación fallida; restaurando la release anterior..."

    if ! ROLLBACK_SALIDA="$(ssh "${SSH_ARGS[@]}" "$SERVIDOR" "bash $(printf %q "$HELPER_REMOTO") rollback $(printf %q "$DESTINO") -")"; then
        fallar "la verificación falló y el rollback automático también falló. Revisa /var/www manualmente."
    fi

    printf '%s\n' "$ROLLBACK_SALIDA"
    ssh "${SSH_ARGS[@]}" "$SERVIDOR" "rm -f $(printf %q "$HELPER_REMOTO")" >/dev/null 2>&1 || true
    fallar "la verificación pública falló. Se restauró la versión anterior."
fi

ssh "${SSH_ARGS[@]}" "$SERVIDOR" "rm -f $(printf %q "$HELPER_REMOTO")" >/dev/null 2>&1 || true
resumen "$COMMIT_LARGO" "$ACTIVA" "$ANTERIOR" "$BACKUP"

log "despliegue completado."
