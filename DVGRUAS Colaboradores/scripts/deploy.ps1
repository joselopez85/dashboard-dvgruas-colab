# Despliegue del front estático dvgruas-dashboard al VPS.
#
# Compila en local, sube SOLO dist/ y publica mediante releases + symlink.
# No toca Caddy, pm2, Postgres ni el backend.
#
# Uso:
#   powershell -ExecutionPolicy Bypass -File scripts/deploy.ps1
#   powershell -ExecutionPolicy Bypass -File scripts/deploy.ps1 -Yes
#   powershell -ExecutionPolicy Bypass -File scripts/deploy.ps1 -SinBuild -Yes
#   powershell -ExecutionPolicy Bypass -File scripts/deploy.ps1 -SinCi -Yes
#   powershell -ExecutionPolicy Bypass -File scripts/deploy.ps1 -Clave "$env:USERPROFILE\.ssh\id_ed25519" -Yes
#   powershell -ExecutionPolicy Bypass -File scripts/deploy.ps1 -Rollback -Yes
#   powershell -ExecutionPolicy Bypass -File scripts/deploy.ps1 -Rollback -Release 20261205-153000-a1b2c3d -Yes
#
# Requisitos: PowerShell 5.1+, git, node, npm, ssh, scp, tar y curl.exe.
# La autenticación SSH usa la clave/ssh-agent del usuario. No hay contraseñas.

[CmdletBinding()]
param(
    [string]$Servidor = "root@187.33.153.13",
    [string]$Destino = "/var/www/dvgruas-dashboard",
    [string]$Dominio = "https://dvgruas.cc",
    [switch]$SinBuild,
    [switch]$SinCi,
    [switch]$Yes,
    [switch]$Rollback,
    [string]$Release = "",
    [string]$Clave = "",
    [int]$Mantener = 3
)

$ErrorActionPreference = "Stop"

$SshArgs = @("-o", "ConnectTimeout=15")
$ScpArgs = @("-o", "ConnectTimeout=15")

if ($Clave) {
    $SshArgs += @("-i", $Clave)
    $ScpArgs += @("-i", $Clave)
}

$RaizApp = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$Dominio = $Dominio.TrimEnd("/")
$Sello = Get-Date -Format "yyyyMMdd-HHmmss"
$RutaHelperLocal = Join-Path $PSScriptRoot "deploy-remote.sh"
$RutaHelperSubida = Join-Path ([System.IO.Path]::GetTempPath()) "dvgruas-deploy-remote-$Sello.sh"
$RutaHelperRemoto = "/tmp/dvgruas-deploy-remote-$Sello.sh"
$RutaTarRemoto = "/tmp/dvgruas-dashboard-$Sello.tar.gz"
$TarLocal = Join-Path ([System.IO.Path]::GetTempPath()) "dvgruas-dashboard-$Sello.tar.gz"

function Log([string]$mensaje) {
    Write-Host "[deploy] $mensaje"
}

# Prepara una copia del helper con LF y sin BOM. Evita que un checkout de
# Windows con CRLF rompa el script al ejecutarlo con bash en el VPS.
function PrepararHelperSubida() {
    $texto = [System.IO.File]::ReadAllText($RutaHelperLocal)
    $texto = $texto.Replace("`r`n", "`n").Replace("`r", "`n")
    $utf8SinBom = New-Object System.Text.UTF8Encoding($false)
    [System.IO.File]::WriteAllText($RutaHelperSubida, $texto, $utf8SinBom)
    return $RutaHelperSubida
}

function ComillaShell([string]$valor) {
    return "'" + $valor.Replace("'", "'\''") + "'"
}

function ExigirComando([string]$nombre) {
    if (-not (Get-Command $nombre -ErrorAction SilentlyContinue)) {
        throw "Falta el comando '$nombre' en el PATH."
    }
}

function Ejecutar([string]$programa, [string[]]$argumentos) {
    & $programa @argumentos

    if ($LASTEXITCODE -ne 0) {
        throw "'$programa' terminó con código $LASTEXITCODE."
    }
}

function Confirmar([string]$palabra, [string]$mensaje) {
    if ($Yes) { return }

    Write-Host ""
    Write-Host $mensaje
    $respuesta = Read-Host "Escribe $palabra para continuar"

    if ($respuesta -cne $palabra) {
        throw "Operación cancelada."
    }
}

function ComprobarNode() {
    $version = (& node -v).Trim()

    if ($LASTEXITCODE -ne 0 -or -not $version) {
        throw "No se pudo ejecutar 'node -v'."
    }

    $numeros = $version.TrimStart("v").Split(".")
    $mayor = [int]$numeros[0]
    $menor = [int]$numeros[1]
    $valida =
        ($mayor -eq 22 -and $menor -ge 18) -or
        ($mayor -eq 24 -and $menor -ge 12) -or
        ($mayor -gt 24)

    if (-not $valida) {
        throw "Node $version no cumple ^22.18.0 || >=24.12.0."
    }

    Log "Node: $version"
}

function InvocarRemoto([string[]]$argumentos) {
    $partes = @(
        "bash",
        (ComillaShell $RutaHelperRemoto)
    ) + ($argumentos | ForEach-Object { ComillaShell $_ })

    $comando = $partes -join " "
    $salida = @(& ssh @SshArgs $Servidor $comando 2>&1)
    $codigo = $LASTEXITCODE

    $salida | ForEach-Object { Write-Host $_ }

    if ($codigo -ne 0) {
        throw "El despliegue remoto falló con código $codigo."
    }

    return $salida
}

function ValorSalida([object[]]$salida, [string]$clave) {
    $prefijo = "$clave="

    foreach ($linea in $salida) {
        $texto = [string]$linea

        if ($texto.StartsWith($prefijo)) {
            return $texto.Substring($prefijo.Length)
        }
    }

    return ""
}

function VerificarSitio() {
    for ($intento = 1; $intento -le 6; $intento++) {
        $html = @(& curl.exe -fsS --max-time 10 "$Dominio/")
        $codigoHtml = $LASTEXITCODE
        $tieneApp = (($html -join "`n") -match 'id="app"')

        $codigoReset = (& curl.exe -sS -o NUL -w "%{http_code}" --max-time 10 "$Dominio/reset-password").Trim()
        $codigoFavicon = (& curl.exe -sS -o NUL -w "%{http_code}" --max-time 10 "$Dominio/assets/images/favicon.png").Trim()

        if (
            $codigoHtml -eq 0 -and
            $tieneApp -and
            $codigoReset -eq "200" -and
            $codigoFavicon -eq "200"
        ) {
            return $true
        }

        Log "verificación $intento/6 fallida (home=$codigoHtml reset=$codigoReset favicon=$codigoFavicon)."
        Start-Sleep -Seconds 2
    }

    return $false
}

function LimpiarRemoto() {
    try {
        $comando = "rm -f $(ComillaShell $RutaHelperRemoto) $(ComillaShell $RutaTarRemoto)"
        & ssh @SshArgs $Servidor $comando | Out-Null
    } catch {
        # La limpieza es best-effort.
    }
}

function Resumen(
    [string]$commit,
    [string]$activa,
    [string]$anterior,
    [string]$backup
) {
    Write-Host ""
    Write-Host "Resumen del despliegue"
    Write-Host "  Dominio:      $Dominio"
    Write-Host "  Servidor:     $Servidor"
    if ($commit) {
        Write-Host "  Commit:       $commit"
    }
    Write-Host "  Release:      $activa"
    Write-Host "  Anterior:     $(if ($anterior) { $anterior } else { 'sin release anterior' })"
    if ($backup) {
        Write-Host "  Backup:       $backup"
    }
    Write-Host "  Releases:     $Destino-releases"
    Write-Host ""
    Write-Host "Rollback:"
    Write-Host "  powershell -ExecutionPolicy Bypass -File `"$PSCommandPath`" -Rollback -Yes"
}

try {
    Set-Location $RaizApp

    if (-not (Test-Path (Join-Path $RaizApp "package.json"))) {
        throw "No se encontró package.json en $RaizApp."
    }

    if (-not (Test-Path $RutaHelperLocal)) {
        throw "Falta el helper remoto: $RutaHelperLocal"
    }

    if ($Mantener -lt 2) {
        throw "-Mantener debe ser 2 o mayor."
    }

    if ($Release -and $Release -notmatch "^[A-Za-z0-9][A-Za-z0-9._-]*$") {
        throw "El nombre de release solo admite letras, números, punto, guion y guion bajo."
    }

    ExigirComando "ssh"
    ExigirComando "curl.exe"

    if ($Clave -and -not (Test-Path -LiteralPath $Clave)) {
        throw "No existe la clave SSH indicada: $Clave"
    }

    if ($Rollback) {
        ExigirComando "scp"

        Confirmar "ROLLBACK" @"
Se va a revertir el frontend a la release anterior.

  Servidor: $Servidor
  Destino:  $Destino
  Release:  $(if ($Release) { $Release } else { 'la anterior' })
"@

        Log "comprobando conexión SSH..."
        & ssh @SshArgs $Servidor "true"
        if ($LASTEXITCODE -ne 0) {
            throw "No se pudo conectar al VPS. Revisa la clave SSH o instala la clave pública."
        }

        Log "subiendo helper remoto..."
        PrepararHelperSubida | Out-Null
        Ejecutar "scp" ($ScpArgs + @($RutaHelperSubida, "${Servidor}:$RutaHelperRemoto"))

        $objetivo = if ($Release) { $Release } else { "-" }
        Log "ejecutando rollback..."
        $salida = InvocarRemoto @("rollback", $Destino, $objetivo)
        $activa = ValorSalida $salida "ACTIVA"
        $anterior = ValorSalida $salida "ANTERIOR"

        if (-not (VerificarSitio)) {
            throw "El rollback se ejecutó, pero la verificación pública falló."
        }

        LimpiarRemoto
        Resumen (ValorSalida $salida "COMMIT") $activa $anterior ""

        Log "rollback completado."
        exit 0
    }

    ExigirComando "git"
    ExigirComando "tar"
    ExigirComando "scp"

    # El repositorio Git real es la carpeta padre del proyecto:
    # ...\dvgruas (contiene DVGRUAS Colaboradores).
    $RaizRepo = (& git -C $RaizApp rev-parse --show-toplevel).Trim()
    if ($LASTEXITCODE -ne 0 -or -not $RaizRepo) {
        throw "No se pudo localizar la raíz del repositorio Git desde $RaizApp."
    }
    Log "repo Git: $RaizRepo"
    Log "app:      $RaizApp"

    if (-not $SinBuild) {
        ExigirComando "node"
        ExigirComando "npm"
        ComprobarNode
    }

    $rama = (& git -C $RaizRepo rev-parse --abbrev-ref HEAD).Trim()
    if ($LASTEXITCODE -ne 0) {
        throw "No se pudo leer la rama actual."
    }
    if ($rama -ne "main") {
        throw "La rama actual es '$rama'. Despliega desde main."
    }

    $estado = @(& git -C $RaizRepo status --porcelain)
    if ($LASTEXITCODE -ne 0) {
        throw "git status falló."
    }
    if ($estado.Count -gt 0) {
        $estado | ForEach-Object { Write-Host $_ }
        throw "Hay cambios sin commitear en $RaizRepo. Commitea o descarta antes de desplegar."
    }

    $commitLargo = (& git -C $RaizRepo rev-parse HEAD).Trim()
    $commitCorto = (& git -C $RaizRepo rev-parse --short HEAD).Trim()
    $commitTexto = (& git -C $RaizRepo log -1 "--pretty=format:%h %s")

    if ($LASTEXITCODE -ne 0) {
        throw "No se pudo leer el commit actual."
    }

    $nombreRelease = "$Sello-$commitCorto"

    Confirmar "DEPLOY" @"
Se va a publicar el frontend en producción.

  Servidor: $Servidor
  Dominio:  $Dominio
  Commit:   $commitTexto
  Release:  $nombreRelease
  Destino:  $Destino
"@

    Log "comprobando conexión SSH..."
    & ssh @SshArgs $Servidor "true"
    if ($LASTEXITCODE -ne 0) {
        throw "No se pudo conectar al VPS. Instala la clave pública o revisa -Clave."
    }

    if (-not $SinBuild) {
        $env:VITE_API_URL = "https://api.dvgruas.cc/api"

        if ($SinCi) {
            if (-not (Test-Path (Join-Path $RaizApp "node_modules"))) {
                throw "No existe node_modules. Ejecuta 'npm ci' una vez sin -SinCi."
            }
            Log "se omite npm ci (-SinCi)."
        } else {
            Log "npm ci..."
            try {
                Ejecutar "npm" @("ci")
            } catch {
                $detalle = $_.Exception.Message

                if ($detalle -match "EPERM|-4048") {
                    throw @"
npm ci no pudo borrar node_modules porque un proceso lo tiene bloqueado.
Cierra el servidor de desarrollo de Vite (Ctrl+C) o ejecuta:
  powershell -ExecutionPolicy Bypass -File "$PSCommandPath" -SinCi
"@
                }

                throw
            }
        }

        Log "npm run build..."
        Ejecutar "npm" @("run", "build")
    } else {
        Log "se omite el build (-SinBuild)."
    }

    $indexLocal = Join-Path $RaizApp "dist\index.html"
    if (-not (Test-Path $indexLocal)) {
        throw "No existe dist\index.html."
    }

    $htmlLocal = Get-Content -Raw $indexLocal
    if ($htmlLocal -notmatch 'id="app"') {
        throw 'dist/index.html no contiene id="app".'
    }

    Log "empaquetando dist/..."
    Ejecutar "tar" @("-czf", $TarLocal, "-C", (Join-Path $RaizApp "dist"), ".")

    Log "subiendo helper y paquete..."
    PrepararHelperSubida | Out-Null
    Ejecutar "scp" ($ScpArgs + @($RutaHelperSubida, "${Servidor}:$RutaHelperRemoto"))
    Ejecutar "scp" ($ScpArgs + @($TarLocal, "${Servidor}:$RutaTarRemoto"))

    Log "publicando release $nombreRelease..."
    $salida = InvocarRemoto @(
        "deploy",
        $Destino,
        $nombreRelease,
        $RutaTarRemoto,
        "$Mantener"
    )

    $activa = ValorSalida $salida "ACTIVA"
    $anterior = ValorSalida $salida "ANTERIOR"
    $backup = ValorSalida $salida "BACKUP"

    Log "verificando https://$($Dominio.Replace('https://', ''))..."
    if (-not (VerificarSitio)) {
        Log "verificación fallida; restaurando la release anterior..."

        try {
            $rollbackSalida = InvocarRemoto @("rollback", $Destino, "-")
            $activaRestaurada = ValorSalida $rollbackSalida "ACTIVA"
            $restaurada = ValorSalida $rollbackSalida "RESTAURADO"

            if ($activaRestaurada) {
                Log "rollback automático a: $activaRestaurada"
            } elseif ($restaurada) {
                Log "backup restaurado: $restaurada"
            }
        } catch {
            throw "La verificación falló y el rollback automático también falló. Revisa /var/www manualmente."
        }

        LimpiarRemoto
        throw "La verificación pública falló. Se restauró la versión anterior."
    }

    LimpiarRemoto
    Resumen $commitLargo $activa $anterior $backup

    Log "despliegue completado."
    exit 0
} catch {
    Write-Host "[deploy] ERROR: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
} finally {
    if (Test-Path $TarLocal) {
        Remove-Item -Force $TarLocal -ErrorAction SilentlyContinue
    }
    if (Test-Path $RutaHelperSubida) {
        Remove-Item -Force $RutaHelperSubida -ErrorAction SilentlyContinue
    }
}
