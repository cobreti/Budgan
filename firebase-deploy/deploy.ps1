<#
.SYNOPSIS
  Builds the Budgan PWA and deploys it to Firebase Hosting.
.PARAMETER ProjectId
  Firebase project ID. Defaults to the FIREBASE_PROJECT_ID environment variable.
.PARAMETER SkipTests
  Build without running the unit tests.
.PARAMETER SkipBuild
  Deploy what is already in firebase-deploy/dist.
#>
[CmdletBinding()]
param(
    [string]$ProjectId = $env:FIREBASE_PROJECT_ID,
    [switch]$SkipTests,
    [switch]$SkipBuild
)

$ErrorActionPreference = 'Stop'

if (-not $ProjectId) {
    throw 'No Firebase project ID. Pass -ProjectId <id> or set FIREBASE_PROJECT_ID.'
}
if (-not (Get-Command firebase -ErrorAction SilentlyContinue)) {
    throw "The Firebase CLI is not installed. Run 'npm install -g firebase-tools', then 'firebase login'."
}

if (-not $SkipBuild) {
    & (Join-Path $PSScriptRoot 'build.ps1') -SkipTests:$SkipTests
}
if (-not (Test-Path (Join-Path $PSScriptRoot 'dist' 'index.html'))) {
    throw 'Nothing to deploy in firebase-deploy/dist. Run without -SkipBuild.'
}

Push-Location $PSScriptRoot
try {
    & firebase deploy --only hosting --project $ProjectId
    if ($LASTEXITCODE -ne 0) {
        throw "firebase deploy failed with exit code $LASTEXITCODE."
    }
}
finally {
    Pop-Location
}
