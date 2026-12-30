param([switch]$ReusePayload)
$ErrorActionPreference = 'Stop'
Push-Location -LiteralPath $PSScriptRoot
try {
    $csc = Join-Path $env:SystemRoot 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
    if (-not (Test-Path -LiteralPath $csc)) { throw 'Windows .NET Framework 4.x compiler is required.' }
    New-Item -ItemType Directory -Path 'obj' -Force | Out-Null
    & $csc /nologo /codepage:65001 /out:obj\Art.exe /r:System.Drawing.dll Art.cs
    if ($LASTEXITCODE) { throw 'Art build failed.' }
    & .\obj\Art.exe
    if ($LASTEXITCODE) { throw 'Art generation failed.' }
    if (-not $ReusePayload) {
        dotnet publish ..\src\GameBreak.csproj -c Release -r win-x64 --self-contained true -p:IncludeNativeLibrariesForSelfExtract=true -p:EnableCompressionInSingleFile=true -o obj\app
        if ($LASTEXITCODE) { throw 'Publish failed.' }
    }
    $opts = @('/nologo','/codepage:65001','/target:winexe','/platform:x64','/optimize+','/win32icon:..\src\GameBreak.ico',
        '/r:System.Drawing.dll','/r:System.Windows.Forms.dll','/r:Microsoft.CSharp.dll')
    & $csc @opts /define:REMOVE /out:obj\Uninstall.exe Engine.cs Uninstall.cs
    if ($LASTEXITCODE) { throw 'Uninstaller build failed.' }
    & $csc @opts /out:..\GameBreak-Setup.exe /resource:obj\app\GameBreak.exe,App /resource:obj\Uninstall.exe,Remove /resource:..\README.md,Guide /resource:obj\hero.png,GameBreak.Hero.png /resource:obj\badge.png,GameBreak.Badge.png Engine.cs Setup.cs GlossyButton.cs InstallerForm.cs
    if ($LASTEXITCODE) { throw 'Setup build failed.' }
    Get-Item -LiteralPath ..\GameBreak-Setup.exe | Select-Object FullName,Length
}
finally { Pop-Location }
