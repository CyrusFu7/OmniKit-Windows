$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
if (Test-Path 'OmniKit') {throw 'Use a clean source folder for each build.'}
if (!(Test-Path 'electron.zip')) {
  Invoke-WebRequest -UseBasicParsing -Uri 'https://github.com/electron/electron/releases/download/v45.8.3/electron-v45.8.3-win32-x64.zip' -OutFile electron.zip
}
Push-Location ui
try {
  npm.cmd ci
  if ($LASTEXITCODE) {throw 'npm ci failed'}
  npm.cmd run build
  if ($LASTEXITCODE) {throw 'Vite build failed'}
  node package-win.mjs
  if ($LASTEXITCODE) {throw 'Electron packaging failed'}
  node files.mjs
  if ($LASTEXITCODE) {throw 'File list failed'}
} finally { Pop-Location }
New-Item -ItemType Directory -Path scratch -Force | Out-Null
Compress-Archive -Path OmniKit -DestinationPath OmniKit-1.1.0-Windows-x64.zip
makensis.exe setup.nsi
if ($LASTEXITCODE) {throw 'NSIS build failed'}
Get-FileHash OmniKit-Setup-1.1.0-x64.exe,OmniKit-1.1.0-Windows-x64.zip -Algorithm SHA256
