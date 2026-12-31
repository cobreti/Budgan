<#
.SYNOPSIS
  Builds the Budgan PWA and stages it in firebase-deploy/dist for Firebase Hosting.
.PARAMETER SkipTests
  Build without running the unit tests.
#>
[CmdletBinding()]
param(
    [switch]$SkipTests
)

$ErrorActionPreference = 'Stop'

$webDir = Join-Path $PSScriptRoot '..' 'web'
$buildDir = Join-Path $webDir 'dist' 'budgan' 'browser'
$stageDir = Join-Path $PSScriptRoot 'dist'

# A failing native command does not stop a PowerShell script by itself.
function Invoke-Npm {
    & npm @args
    if ($LASTEXITCODE -ne 0) {
        throw "'npm $args' failed with exit code $LASTEXITCODE."
    }
}

Push-Location $webDir
try {
    Invoke-Npm ci
    if (-not $SkipTests) {
        Invoke-Npm test '--' '--watch=false'
    }
    Invoke-Npm run build:pwa
}
finally {
    Pop-Location
}

if (-not (Test-Path (Join-Path $buildDir 'index.html'))) {
    throw "Build output not found in $buildDir."
}

if (Test-Path $stageDir) {
    Remove-Item $stageDir -Recurse -Force
}
Copy-Item $buildDir $stageDir -Recurse

Write-Host "Build staged in $stageDir"
