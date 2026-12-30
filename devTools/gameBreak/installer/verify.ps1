$ErrorActionPreference = 'Stop'
$key = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\GameBreak'
$setup = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..\GameBreak-Setup.exe')).Path
$target = Join-Path $PSScriptRoot ('obj\Setup test ' + [guid]::NewGuid().ToString('N'))
$links = foreach ($location in 'DesktopDirectory','Programs') {
    Join-Path ([Environment]::GetFolderPath($location)) 'GameBreak 游戏间歇助手.lnk'
}
if ((Test-Path -LiteralPath $key) -or ($links | Where-Object { Test-Path -LiteralPath $_ }) -or
    (Get-Process -Name GameBreak,CS2Bili -ErrorAction SilentlyContinue)) {
    throw 'Existing shortcuts, process or installation found. No changes made.'
}
function Invoke-SetupTest([string]$Program,[string]$Arguments,[int]$Code=0) {
    $process = Start-Process -FilePath $Program -ArgumentList $Arguments -WindowStyle Hidden -PassThru
    if (-not $process.WaitForExit(20000) -or $process.ExitCode -ne $Code) {
        throw "Unexpected exit code $($process.ExitCode) in $Program"
    }
}
$sentinel = Join-Path $target 'keep.txt'
$app = Join-Path $target 'GameBreak.exe'
try {
    Invoke-SetupTest $setup ('/S /D="' + $target + '"')
    if ((Get-ItemProperty -LiteralPath $key).InstallLocation -ne $target) { throw 'No uninstall entry' }
    if ((Get-FileHash -LiteralPath $app).Hash -ne (Get-FileHash -LiteralPath (Join-Path $PSScriptRoot 'obj\app\GameBreak.exe')).Hash) { throw 'Payload mismatch' }
    $shell = New-Object -ComObject WScript.Shell
    foreach ($link in $links) {
        if ($shell.CreateShortcut($link).TargetPath -ne $app) { throw 'Shortcut mismatch' }
    }
    'PASS installation, registry, desktop and start menu'
    Invoke-SetupTest $app '--check'
    'PASS installed application self-test'
    Set-Content -LiteralPath $sentinel -Value 'untouched'
    Invoke-SetupTest $setup ('/S /NOLINK /D="' + $target + '"')
    foreach ($link in $links) { if (Test-Path -LiteralPath $link) { throw 'Shortcut retained' } }
    'PASS upgrade without shortcuts'
}
finally {
    if ((Test-Path -LiteralPath $key) -and (Get-ItemProperty -LiteralPath $key).InstallLocation -eq $target) {
        Invoke-SetupTest (Join-Path $target 'Uninstall.exe') '/S'
        for ($i=0; $i -lt 60 -and (Test-Path -LiteralPath $key); $i++) { Start-Sleep -Milliseconds 100 }
    }
}
if ((Test-Path -LiteralPath $key) -or (Test-Path -LiteralPath $app) -or
    (Get-Content -LiteralPath $sentinel) -ne 'untouched') { throw 'Uninstall failed' }
Invoke-SetupTest $setup ('/S /NOLINK /D="' + $target + '"') 1
if ((Get-Content -LiteralPath $sentinel) -ne 'untouched') { throw 'Protected file changed' }
Remove-Item -LiteralPath $sentinel
if (-not (Get-ChildItem -Force -LiteralPath $target)) { Remove-Item -LiteralPath $target }
'PASS uninstall, non-empty folder protection and preservation of user files'
