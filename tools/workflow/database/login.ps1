# Copy the scene database login from its host to this Windows user, then test it.
# powershell -ExecutionPolicy Bypass -File tools/workflow/database/login.ps1 USER@HOST
param(
    [Parameter(Mandatory)][string]$Server,
    [string]$EnvFile = '/mnt/sda/kowloon-db/env',
    [int]$Port = 8787
)
$ErrorActionPreference = 'Stop'

$login = @{}
foreach ($line in (ssh $Server "cat '$EnvFile'")) {
    $name, $value = $line -split '=', 2
    if ($name -in 'SCENE_DB_USER', 'SCENE_DB_PASSWORD') { $login[$name] = $value }
}
if ($LASTEXITCODE -or -not $login.SCENE_DB_USER -or -not $login.SCENE_DB_PASSWORD) {
    throw "Could not read the login from $Server"
}
$login.SCENE_DB_URL = "http://$(($Server -split '@')[-1]):$Port"

# Test before saving, so a bad login never replaces a working one.
$pair = [Text.Encoding]::UTF8.GetBytes("$($login.SCENE_DB_USER):$($login.SCENE_DB_PASSWORD)")
$headers = @{ Authorization = 'Basic ' + [Convert]::ToBase64String($pair) }
$reply = Invoke-RestMethod "$($login.SCENE_DB_URL)/raw" -Method Post -Headers $headers -Body '{"sql":"SELECT 1"}' -ContentType 'application/json' -TimeoutSec 20
if (-not $reply.success) { throw 'The database did not accept the login' }

foreach ($name in $login.Keys) { [Environment]::SetEnvironmentVariable($name, $login[$name], 'User') }
"Login works and is saved for $($login.SCENE_DB_USER). Reopen terminals and agents."
