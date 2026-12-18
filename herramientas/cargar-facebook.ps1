# Carga el token de la pagina de Facebook de LADO A en el Worker de Cloudflare
# (secretos FACEBOOK_PAGE_TOKEN y FACEBOOK_PAGE_ID).
# Acepta el token de USUARIO ampliado (el del depurador de tokens) o el de la PAGINA:
# si es de usuario, saca solo el de la pagina LADO A con me/accounts.
# El token no se ve en pantalla. Antes de cargarlo se prueba y se pide confirmacion.
# Necesita el token de Cloudflare guardado (herramientas\cargar-token.ps1).
# Uso: powershell -ExecutionPolicy Bypass -File herramientas\cargar-facebook.ps1

$cuenta = 'da5ecb9bd808e34a91d9a36d17aab970'
$worker = 'ladoanoticias'
$graph  = 'https://graph.facebook.com/v26.0'
$paginaLadoA = '1540125052517374'   # ID de la pagina de Facebook LADO A

function Get-Graph($ruta, $token) {
    $sep = if ($ruta.Contains('?')) { '&' } else { '?' }
    Invoke-RestMethod -Uri ($graph + '/' + $ruta + $sep + 'access_token=' + [uri]::EscapeDataString($token)) -ErrorAction Stop
}
function Get-ErrorText($err) {
    $txt = $err.ErrorDetails.Message
    if (-not $txt -and $err.Exception.Response) {
        try { $txt = (New-Object IO.StreamReader($err.Exception.Response.GetResponseStream())).ReadToEnd() } catch { }
    }
    if ($txt) {
        try { $j = $txt | ConvertFrom-Json; if ($j.error.message) { return $j.error.message } } catch { }
        return $txt
    }
    return $err.Exception.Message
}

$cf = [Environment]::GetEnvironmentVariable('CLOUDFLARE_API_TOKEN', 'User')
if (-not $cf) { $cf = $env:CLOUDFLARE_API_TOKEN }
if (-not $cf) {
    Write-Host 'Primero hay que guardar el token de Cloudflare (herramientas\cargar-token.ps1).' -ForegroundColor Red
    return
}

Write-Host ''
Write-Host 'Pega el token de Facebook y apreta Enter.' -ForegroundColor Yellow
Write-Host '(Mientras lo pegas no se ve nada: es a proposito.)' -ForegroundColor Yellow
$seguro = Read-Host -AsSecureString 'Token de Facebook'
$bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($seguro)
try { $tok = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($bstr) }
finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr) }
$tok = $tok.Trim()
if ($tok.Length -lt 50) { Write-Host 'Eso no parece un token de Facebook. No se cargo nada.' -ForegroundColor Red; return }

Write-Host 'Probando el token con Facebook...'
$pagina = $null; $pageToken = $null; $userToken = $null

# 1) Si es token de usuario: buscar la pagina LADO A en me/accounts
try {
    $cuentas = Get-Graph 'me/accounts?fields=id,name,access_token&limit=100' $tok
    $userToken = $tok
    $p = @($cuentas.data | Where-Object { $_.name -match 'lado\s*a' }) | Select-Object -First 1
    if (-not $p) {
        # Las paginas de un portfolio comercial a veces no salen en me/accounts: se piden directo por su numero
        try { $p = Get-Graph ($paginaLadoA + '?fields=id,name,access_token') $tok } catch { $p = $null }
    }
    if (-not $p -or -not $p.access_token) {
        $vistas = @($cuentas.data | ForEach-Object { $_.name }) -join ', '
        if (-not $vistas) { $vistas = 'ninguna' }
        Write-Host ('Ese token no ve la pagina LADO A (paginas que ve: ' + $vistas + '). No se cargo nada.') -ForegroundColor Red
        return
    }
    $pagina = @{ id = [string]$p.id; name = $p.name }; $pageToken = $p.access_token
    Write-Host 'Era un token de usuario: saque el de la pagina.'
} catch {
    # 2) Si no, tiene que ser token de pagina
    try {
        $yo = Get-Graph 'me?fields=id,name,category' $tok
        $pagina = @{ id = [string]$yo.id; name = $yo.name }; $pageToken = $tok
    } catch {
        Write-Host ('Facebook dice que el token no sirve: ' + (Get-ErrorText $_)) -ForegroundColor Red
        Write-Host 'No se cargo nada.' -ForegroundColor Red
        return
    }
}

Write-Host ('Pagina: ' + $pagina.name + '  (ID ' + $pagina.id + ')')
if ($pagina.name -notmatch 'lado\s*a') { Write-Host 'Ojo: esa pagina no parece ser LADO A. No se cargo nada.' -ForegroundColor Red; return }

# 3) Cuando vence (solo se puede saber si vino el token de usuario)
if ($userToken) {
    try {
        $d = (Get-Graph ('debug_token?input_token=' + [uri]::EscapeDataString($pageToken)) $userToken).data
        $faltan = @('pages_manage_posts', 'pages_read_engagement') | Where-Object { $d.scopes -notcontains $_ }
        if ($faltan) { Write-Host ('Al token le faltan permisos: ' + ($faltan -join ', ') + '. No se cargo nada.') -ForegroundColor Red; return }
        if ([long]$d.expires_at -eq 0) {
            Write-Host 'Vencimiento: NUNCA (bien).' -ForegroundColor Green
        } else {
            $vence = [DateTimeOffset]::FromUnixTimeSeconds([long]$d.expires_at).ToLocalTime().ToString('dd/MM/yyyy HH:mm')
            Write-Host ('Ojo: este token vence el ' + $vence + '. Para que no venza, primero hay que AMPLIAR el token de usuario en el depurador.') -ForegroundColor Yellow
            $sigo = Read-Host 'Lo cargo igual? Escribi s y Enter para si'
            if ($sigo -notmatch '^\s*s') { Write-Host 'No se cargo nada.'; return }
        }
    } catch { Write-Host 'No pude ver cuando vence (no importa, sigo).' -ForegroundColor Yellow }
}

# 4) Que el token de la pagina funcione
try {
    $chk = Get-Graph ($pagina.id + '?fields=id,name') $pageToken
    if ([string]$chk.id -ne $pagina.id) { throw 'otra pagina' }
    Write-Host 'Token de la pagina: funciona' -ForegroundColor Green
} catch {
    Write-Host ('Facebook no acepta el token de la pagina: ' + (Get-ErrorText $_) + '. No se cargo nada.') -ForegroundColor Red
    return
}

# 5) Confirmar y cargar en Cloudflare
Write-Host ''
$ok = Read-Host 'Cargo este token en Cloudflare para la web de LADO A? Escribi s y Enter para si'
if ($ok -notmatch '^\s*s') { Write-Host 'No se cargo nada.'; return }

$h = @{ Authorization = "Bearer $cf"; 'Content-Type' = 'application/json' }
$url = "https://api.cloudflare.com/client/v4/accounts/$cuenta/workers/scripts/$worker/secrets"
foreach ($s in @(@{ name = 'FACEBOOK_PAGE_TOKEN'; text = $pageToken }, @{ name = 'FACEBOOK_PAGE_ID'; text = $pagina.id })) {
    $body = @{ name = $s.name; text = $s.text; type = 'secret_text' } | ConvertTo-Json
    try {
        $r = Invoke-RestMethod -Method Put -Uri $url -Headers $h -Body $body -ErrorAction Stop
        if (-not $r.success) { throw 'error' }
        Write-Host ('Cargado en Cloudflare: ' + $s.name) -ForegroundColor Green
    } catch {
        Write-Host ('Cloudflare no dejo cargar ' + $s.name + ': ' + (Get-ErrorText $_)) -ForegroundColor Red
        return
    }
}
Write-Host ''
Write-Host 'LISTO: Facebook quedo conectado. Volve al chat y avisale a Claude.' -ForegroundColor Green
