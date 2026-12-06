#!/usr/bin/env bash
#
# Helper remoto de despliegue del front estático dvgruas-dashboard.
# Lo ejecutan `scripts/deploy.ps1` y `scripts/deploy.sh` por SSH.
#
# Uso:
#   bash deploy-remote.sh deploy <destino> <release> <tar.gz> <mantener>
#   bash deploy-remote.sh rollback <destino> <release|->
#
# No toca Caddy, pm2, Postgres ni el backend.

set -euo pipefail

ACCION="${1:-}"
DESTINO="${2:-/var/www/dvgruas-dashboard}"
RELEASE="${3:-}"
TARBALL="${4:-}"
MANTENER="${5:-3}"
RELEASES="${DESTINO}-releases"

log() { echo "[deploy-remoto] $*"; }
error() { echo "[deploy-remoto] ERROR: $*" >&2; }
fallar() { error "$*"; exit 1; }

[ "$(id -u)" -eq 0 ] || fallar "debe ejecutarse como root."
[ -n "$ACCION" ] || fallar "falta la acción (deploy|rollback)."
[ "$MANTENER" -ge 2 ] 2>/dev/null || fallar "-Mantener debe ser >= 2."

# Evita rutas fuera de RELEASES si se pasa un nombre manipulado.
if [ -n "$RELEASE" ] && [ "$RELEASE" != "-" ] &&
    ! [[ "$RELEASE" =~ ^[A-Za-z0-9][A-Za-z0-9._-]*$ ]]; then
    fallar "nombre de release no válido: $RELEASE"
fi

# Lista releases de más nueva a más antigua.
listar_releases() {
    if [ ! -d "$RELEASES" ]; then
        return 0
    fi

    find "$RELEASES" -mindepth 1 -maxdepth 1 -type d \
        -printf '%T@ %p\n' 2>/dev/null |
        sort -nr |
        cut -d' ' -f2-
}

# Mueve el symlink activo de forma atómica.
activar_release() {
    local objetivo="$1"

    rm -f "${DESTINO}.nuevo"
    ln -s "$objetivo" "${DESTINO}.nuevo"
    mv -Tf "${DESTINO}.nuevo" "$DESTINO"
}

case "$ACCION" in
    deploy)
        [ -n "$RELEASE" ] || fallar "falta el nombre de la release."
        [ -n "$TARBALL" ] || fallar "falta el tar.gz."
        [ -f "$TARBALL" ] || fallar "no existe el tar.gz: $TARBALL"

        mkdir -p "$RELEASES"

        ACTIVA="$RELEASES/$RELEASE"
        rm -rf "$ACTIVA"
        mkdir -p "$ACTIVA"

        log "extrayendo en $ACTIVA..."
        tar -xzf "$TARBALL" -C "$ACTIVA"
        rm -f "$TARBALL"

        [ -s "$ACTIVA/index.html" ] || fallar "la release no contiene index.html."
        grep -q 'id="app"' "$ACTIVA/index.html" ||
            fallar 'index.html no contiene id="app".'

        chmod -R 755 "$ACTIVA"

        PREVIA=""
        RESPALDO=""

        if [ -L "$DESTINO" ]; then
            PREVIA="$(readlink -f "$DESTINO" || true)"
        elif [ -e "$DESTINO" ]; then
            RESPALDO="${DESTINO}.bak.$(date +%Y%m%d-%H%M%S)"
            log "backup del contenido anterior: $RESPALDO"
            mv "$DESTINO" "$RESPALDO"
        fi

        log "activando release..."
        activar_release "$ACTIVA"

        # Conserva MANTENER releases en total, incluida la activa.
        LIMITE=$((MANTENER - 1))
        [ "$LIMITE" -ge 1 ] || LIMITE=1
        CONTADOR=0

        while IFS= read -r RUTA; do
            [ -n "$RUTA" ] || continue
            [ "$RUTA" = "$ACTIVA" ] && continue

            CONTADOR=$((CONTADOR + 1))
            if [ "$CONTADOR" -gt "$LIMITE" ]; then
                log "eliminando release antigua: $RUTA"
                rm -rf "$RUTA"
            fi
        done < <(listar_releases)

        echo "ACTIVA=$ACTIVA"
        if [ -n "$PREVIA" ]; then
            echo "ANTERIOR=$PREVIA"
        fi
        if [ -n "$RESPALDO" ]; then
            echo "BACKUP=$RESPALDO"
        fi
        ;;

    rollback)
        ACTUAL=""
        if [ -L "$DESTINO" ]; then
            ACTUAL="$(readlink -f "$DESTINO" || true)"
        fi

        OBJETIVO=""

        if [ -n "$RELEASE" ] && [ "$RELEASE" != "-" ]; then
            OBJETIVO="$RELEASES/$RELEASE"
            [ -d "$OBJETIVO" ] ||
                fallar "no existe la release solicitada: $OBJETIVO"
        else
            while IFS= read -r RUTA; do
                [ -n "$RUTA" ] || continue
                [ "$RUTA" = "$ACTUAL" ] && continue
                OBJETIVO="$RUTA"
                break
            done < <(listar_releases)
        fi

        if [ -z "$OBJETIVO" ]; then
            RESPALDO="$(
                find "$(dirname "$DESTINO")" \
                    -mindepth 1 -maxdepth 1 -type d \
                    -name "$(basename "$DESTINO").bak.*" \
                    -printf '%T@ %p\n' 2>/dev/null |
                    sort -nr |
                    head -1 |
                    cut -d' ' -f2- || true
            )"

            [ -n "$RESPALDO" ] ||
                fallar "no hay release anterior ni backup para restaurar."

            log "restaurando backup: $RESPALDO"
            rm -f "$DESTINO"
            mv "$RESPALDO" "$DESTINO"

            echo "RESTAURADO=$DESTINO"
            exit 0
        fi

        log "rollback a $OBJETIVO..."
        activar_release "$OBJETIVO"

        echo "ACTIVA=$OBJETIVO"
        if [ -n "$ACTUAL" ]; then
            echo "ANTERIOR=$ACTUAL"
        fi
        ;;

    *)
        fallar "acción desconocida: $ACCION"
        ;;
esac
