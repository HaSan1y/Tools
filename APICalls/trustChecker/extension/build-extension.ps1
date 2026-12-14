param(
    [Parameter(Mandatory = $true)]
    [string]$ApiBaseUrl
)

$ErrorActionPreference = 'Stop'
$extensionSource = $PSScriptRoot
$projectRoot = Split-Path -Parent $extensionSource
$manifestPath = Join-Path $extensionSource 'manifest.json'
$manifest = Get-Content -Raw -LiteralPath $manifestPath | ConvertFrom-Json

try {
    $apiUri = [Uri]$ApiBaseUrl
} catch {
    throw 'ApiBaseUrl must be an absolute HTTP or HTTPS origin.'
}

if (-not $apiUri.IsAbsoluteUri -or $apiUri.Scheme -notin @('https', 'http')) {
    throw 'ApiBaseUrl must use HTTPS. HTTP is allowed only for localhost development.'
}
if ($apiUri.Scheme -eq 'http' -and $apiUri.Host -notin @('localhost', '127.0.0.1')) {
    throw 'HTTP is allowed only for localhost development; deployed APIs must use HTTPS.'
}
if ($apiUri.AbsolutePath -ne '/' -or $apiUri.Query -or $apiUri.Fragment -or $apiUri.UserInfo) {
    throw 'ApiBaseUrl must be an origin only, with no path, query, fragment, or credentials.'
}

$origin = $apiUri.GetLeftPart([UriPartial]::Authority).TrimEnd('/')
$version = $manifest.version
$buildRoot = Join-Path $projectRoot 'extension-build'
$buildDirectory = Join-Path $buildRoot "trust-checker-$version"
$zipPath = Join-Path $buildRoot "trust-checker-$version.zip"

if (Test-Path -LiteralPath $buildDirectory) {
    throw "Build directory already exists: $buildDirectory. Move or review it before rebuilding."
}
if (Test-Path -LiteralPath $zipPath) {
    throw "Build archive already exists: $zipPath. Move or review it before rebuilding."
}

New-Item -ItemType Directory -Path $buildDirectory -Force | Out-Null
$packageFiles = @(
    'background.js',
    'config.js',
    'manifest.json',
    'popup.html',
    'popup.js',
    'style.css',
    '16.png',
    '48.png',
    '128.png'
)
foreach ($file in $packageFiles) {
    $sourcePath = Join-Path $extensionSource $file
    if (-not (Test-Path -LiteralPath $sourcePath -PathType Leaf)) {
        throw "Required extension file is missing: $sourcePath"
    }
    Copy-Item -LiteralPath $sourcePath -Destination $buildDirectory
}

$releaseConfig = "globalThis.TRUST_CHECKER_API_BASE = '$origin';`n"
$utf8NoBom = [System.Text.UTF8Encoding]::new($false)
[System.IO.File]::WriteAllText((Join-Path $buildDirectory 'config.js'), $releaseConfig, $utf8NoBom)

$releaseManifestPath = Join-Path $buildDirectory 'manifest.json'
$releaseManifest = Get-Content -Raw -LiteralPath $releaseManifestPath | ConvertFrom-Json
$releaseManifest.host_permissions = @("$origin/*")
$releaseManifestJson = $releaseManifest | ConvertTo-Json -Depth 20
[System.IO.File]::WriteAllText($releaseManifestPath, $releaseManifestJson, $utf8NoBom)

Compress-Archive -Path (Join-Path $buildDirectory '*') -DestinationPath $zipPath
Write-Output "Extension archive created: $zipPath"
Write-Output "API origin: $origin"
