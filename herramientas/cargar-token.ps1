# Guarda el token de API de Cloudflare en las variables de entorno de tu usuario.
# El token no se ve en pantalla, no queda en el historial y se prueba antes de guardarlo.
# Uso: powershell -ExecutionPolicy Bypass -File herramientas\cargar-token.ps1

$cuenta = 'da5ecb9bd808e34a91d9a36d17aab970'

Write-Host ''
Write-Host 'Pega el token de Cloudflare y apreta Enter.' -ForegroundColor Yellow
Write-Host '(Mientras lo pegas no se ve nada: es a proposito.)' -ForegroundColor Yellow
$seguro = Read-Host -AsSecureString 'Token'
$bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($seguro)
try { $token = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($bstr) }
finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr) }
$token = $token.Trim()

if ($token.Length -lt 20) {
    Write-Host 'Eso no parece un token. No se guardo nada.' -ForegroundColor Red
    return
}

Write-Host 'Probando el token con Cloudflare...'
$sirve = $false
foreach ($url in @("https://api.cloudflare.com/client/v4/user/tokens/verify",
                   "https://api.cloudflare.com/client/v4/accounts/$cuenta/tokens/verify")) {
    try {
        $r = Invoke-RestMethod -Uri $url -Headers @{ Authorization = "Bearer $token" } -ErrorAction Stop
        if ($r.success -and $r.result.status -eq 'active') { $sirve = $true; break }
    } catch { }
}

if (-not $sirve) {
    Write-Host 'Cloudflare dice que ese token no sirve (o esta vencido). No se guardo nada.' -ForegroundColor Red
    return
}

[Environment]::SetEnvironmentVariable('CLOUDFLARE_API_TOKEN', $token, 'User')
Write-Host ''
Write-Host 'LISTO: el token funciona y quedo guardado.' -ForegroundColor Green
Write-Host 'Volve al chat y avisale a Claude.' -ForegroundColor Green
