# OMEGA7 R898 integrated Windows supervisor.
# Preserves native Hub root, token and worker authority. Does not auto-pair Hybrid Link.
[CmdletBinding()]
param(
    [string]$ApprovedRoot,
    [switch]$NoBrowser,
    [switch]$SelfTest,
    [switch]$NativeDesktop,
    [switch]$Connected
)
Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
$hubProcess = $null
$uiProcess = $null
$readyFile = $null
try {
    $package = $PSScriptRoot
    & powershell.exe -NoProfile -NonInteractive -ExecutionPolicy Bypass -File (Join-Path $package 'Verify-OMEGA-Package.ps1') -PackageRoot $package
    if ($LASTEXITCODE -ne 0) { throw 'Package integrity refused integrated startup' }
    if (-not $ApprovedRoot) {
        if ($SelfTest) { throw 'Self-test requires an explicit approved root' }
        if ($Connected) {
            Add-Type -AssemblyName System.Windows.Forms
            $picker = New-Object System.Windows.Forms.FolderBrowserDialog
            $picker.Description = 'Select your existing approved OMEGA project folder on a non-system drive'
            $picker.ShowNewFolderButton = $false
            if ($picker.ShowDialog() -ne [System.Windows.Forms.DialogResult]::OK) { $picker.Dispose(); throw 'No project folder authorized' }
            $ApprovedRoot = $picker.SelectedPath
            $picker.Dispose()
        } else { $ApprovedRoot = Read-Host 'Existing approved NON-SYSTEM project folder' }
    }
    if (-not $ApprovedRoot -or -not (Test-Path -LiteralPath $ApprovedRoot -PathType Container)) {
        throw 'Existing approved project directory required'
    }
    $rootItem = Get-Item -LiteralPath (Resolve-Path -LiteralPath $ApprovedRoot).Path -Force
    $root = $rootItem.FullName.TrimEnd([char[]]@('\','/'))
    # An approved project must be a directory beneath the drive root,
    # never a whole drive or a drive-relative path.
    if ($rootItem.FullName -eq [System.IO.Path]::GetPathRoot($rootItem.FullName)) {
        throw 'Select a specific approved project folder, not a drive root'
    }
    $drive = [System.IO.Path]::GetPathRoot($root)
    if (-not $drive -or $drive.StartsWith('\\') -or
        $drive.TrimEnd([char[]]@('\','/')).Equals($env:SystemDrive,[System.StringComparison]::OrdinalIgnoreCase)) {
        throw 'Approved root must be on a local non-system drive'
    }
    $cursor = $rootItem
    while ($null -ne $cursor) {
        if (($cursor.Attributes -band [System.IO.FileAttributes]::ReparsePoint) -ne 0) {
            throw 'Approved root contains an untrusted junction or symbolic link'
        }
        $cursor = $cursor.Parent
    }
    $worker = Join-Path $package 'OMEGA-Local-Hub\OMEGA-Local-Hub.exe'
    $server = Join-Path $package 'Start-OMEGA-Local.ps1'
    if (-not (Test-Path -LiteralPath $worker -PathType Leaf) -or
        -not (Test-Path -LiteralPath $server -PathType Leaf)) {
        throw 'Complete native worker and studio server are required'
    }
    if ($Connected -and $NativeDesktop) { throw 'Connected mode opens the full OMEGA7 workspace; do not combine it with NativeDesktop' }
    $gateway = Join-Path $package 'OMEGA-Connected-Studio\OMEGA-Connected-Studio.exe'
    if ($Connected -and -not (Test-Path -LiteralPath $gateway -PathType Leaf)) { throw 'Compiled connected Studio missing from verified package' }
    Write-Host 'OMEGA7 LOCAL STUDIO + BOUNDED WORKER' -ForegroundColor Cyan
    Write-Host ('Approved root: ' + $root)
    $hubArgs = @('--root',('"' + $root + '"'),'--port','8765')
    $tokenFile = Join-Path $root '.omega\hub-r881.token'
    $endpoint = 'http://127.0.0.1:8765/api/hub/status'
    $accepted = $false
    # Reuse only the existing worker that answers to this approved root's token.
    # No credential search, process termination, or arbitrary endpoint discovery.
    if ($Connected -and -not $SelfTest -and (Test-Path -LiteralPath $tokenFile -PathType Leaf)) {
        $tokenItem = Get-Item -LiteralPath $tokenFile -Force
        $omegaItem = Get-Item -LiteralPath (Split-Path -Parent $tokenFile) -Force
        if (($tokenItem.Attributes -band [System.IO.FileAttributes]::ReparsePoint) -ne 0 -or
            ($omegaItem.Attributes -band [System.IO.FileAttributes]::ReparsePoint) -ne 0 -or $tokenItem.Length -gt 512) {
            throw 'Approved local token path is not an ordinary bounded file'
        }
        $token = (Get-Content -LiteralPath $tokenFile -Raw -ErrorAction Stop).Trim()
        if ($token -match '^[A-Za-z0-9_-]{32,256}
        if (Test-Path -LiteralPath $tokenFile -PathType Leaf) {
            $token = (Get-Content -LiteralPath $tokenFile -Raw -ErrorAction Stop).Trim()
            if ($token.Length -ge 32 -and $token.Length -le 256) {
                try {
                    $status = Invoke-RestMethod -Uri $endpoint -Headers @{'X-Omega-Local-Token'=$token} -TimeoutSec 2 -ErrorAction Stop
                    if ($status.schema -eq 'OMEGA_LOCAL_EDGE_HUB_R881' -and $status.physicalPcAccepted -eq $false) {
                        $accepted = $true
                        break
                    }
                } catch {
                    # Worker may still be starting; never weaken authentication.
                }
            }
        }
        Start-Sleep -Milliseconds 250
    }
    if (-not $accepted) { throw 'Authenticated local worker never reached the expected bounded Hub schema' }
    Write-Host 'Local Hub authenticated on 127.0.0.1:8765. No native GPU or paired-PC claim.'
    if ($Connected) { Write-Host 'Open Local / Edge Hub and select Connect local workstation. No token copying required.' }
    else { Write-Host 'Select Local / Edge Hub in OMEGA7 and load your private token file.' }
    if ($NativeDesktop -or $SelfTest) {
        $desktop = Join-Path $package 'OMEGA-Desktop.exe'
        if (-not (Test-Path -LiteralPath $desktop -PathType Leaf)) { throw 'Native desktop executable missing' }
        $desktopArgs = @(('"' + $root + '"'))
        if ($SelfTest) { $desktopArgs += '--self-test' }
        $nativeProcess = Start-Process -FilePath $desktop -ArgumentList $desktopArgs -PassThru -Wait
        if ($nativeProcess.ExitCode -ne 0) { throw ('Native desktop exited with code ' + $nativeProcess.ExitCode) }
        if ($SelfTest) { Write-Host 'R1070 native desktop authenticated catalog, actual tensor job, receipt and UI construction PASS.' }
    }
    if ($SelfTest) {
        $readyFile = Join-Path (Join-Path $root '.omega') ('omega-r898-integrated-' + [guid]::NewGuid().ToString('N') + '.txt')
        $args = @('-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass',
                  '-File',('"' + $server + '"'),'-NoBrowser','-ReadyFile',('"' + $readyFile + '"'))
        $uiProcess = Start-Process -FilePath 'powershell.exe' -ArgumentList $args -PassThru -WindowStyle Hidden
        $url = $null
        for ($attempt = 0; $attempt -lt 80; $attempt++) {
            if ($uiProcess.HasExited) { throw 'Integrated UI exited before readiness' }
            if (Test-Path -LiteralPath $readyFile) {
                $url = (Get-Content -LiteralPath $readyFile -Raw).Trim()
                break
            }
            Start-Sleep -Milliseconds 250
        }
        if (-not $url -or $url -notmatch '^http://127\.0\.0\.1:[0-9]+/$') { throw 'Integrated UI loopback readiness failed' }
        $response = Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 8
        if ($response.StatusCode -ne 200 -or $response.Content -notmatch 'OMEGA') { throw 'Integrated UI content failed' }
        $post = Invoke-RestMethod -Uri $endpoint -Headers @{'X-Omega-Local-Token'=$token} -TimeoutSec 8
        if ($post.schema -ne 'OMEGA_LOCAL_EDGE_HUB_R881' -or $post.physicalPcAccepted -ne $false) {
            throw 'Integrated Hub was not ready alongside the UI'
        }
        Write-Host 'R898 INTEGRATED WIN PASS: compiled Hub + authenticated localhost + OMEGA7 real HTTP, governed boundary retained.'
        if ($Connected) {
            & $gateway --dist (Join-Path $package 'dist') --root $root --port 0 --offline --self-test
            if ($LASTEXITCODE -ne 0) { throw 'R797 compiled connected Studio proof failed' }
        }
    } elseif (-not $NativeDesktop) {
        # Foreground UI keeps the integrated launcher attached to one lifecycle.
        if ($Connected) {
            $gatewayArgs = @('--dist',(Join-Path $package 'dist'),'--root',$root,'--port','4177')
            if ($NoBrowser) { $gatewayArgs += '--no-browser' }
            & $gateway @gatewayArgs
            if ($LASTEXITCODE -ne 0) { throw ('Connected Studio exited with code ' + $LASTEXITCODE) }
        } else {
            & $server -NoBrowser:$NoBrowser -Port 4177
        }
    }
} finally {
    if ($null -ne $uiProcess -and -not $uiProcess.HasExited) {
        Stop-Process -Id $uiProcess.Id -Force -ErrorAction SilentlyContinue
    }
    if ($null -ne $hubProcess -and -not $hubProcess.HasExited) {
        Stop-Process -Id $hubProcess.Id -Force -ErrorAction SilentlyContinue
    }
    if ($readyFile -and (Test-Path -LiteralPath $readyFile)) {
        Remove-Item -LiteralPath $readyFile -Force -ErrorAction SilentlyContinue
    }
    Remove-Variable token -ErrorAction SilentlyContinue
}
) {
            try {
                $status = Invoke-RestMethod -Uri $endpoint -Headers @{'X-Omega-Local-Token'=$token} -TimeoutSec 2 -ErrorAction Stop
                $catalog = Invoke-RestMethod -Uri 'http://127.0.0.1:8765/api/hub/catalog' -Headers @{'X-Omega-Local-Token'=$token} -TimeoutSec 2 -ErrorAction Stop
                $accepted = $status.ok -eq $true -and $status.schema -eq 'OMEGA_LOCAL_EDGE_HUB_R881' -and $status.scope -eq 'LOCAL_LOOPBACK_ONLY' -and $status.physicalPcAccepted -eq $false -and $catalog.schema -eq 'OMEGA_LOCAL_OPERATION_CATALOG_R1070' -and $catalog.scope -eq 'LOCAL_LOOPBACK_ONLY' -and $catalog.operations -contains 'SPHERE_TENSOR_STEP'
            } catch { $accepted = $false }
        }
    }
    if ($accepted) { Write-Host 'Existing authenticated local Hub reused; this session does not own that worker.' }
    else { $hubProcess = Start-Process -FilePath $worker -ArgumentList $hubArgs -PassThru }
    for ($attempt = 0; -not $accepted -and $attempt -lt 120; $attempt++) {
        if ($null -eq $hubProcess -or $hubProcess.HasExited) { throw 'Native local worker exited without authenticated readiness. Existing processes were not stopped.' }
        if (Test-Path -LiteralPath $tokenFile -PathType Leaf) {
            $token = (Get-Content -LiteralPath $tokenFile -Raw -ErrorAction Stop).Trim()
            if ($token.Length -ge 32 -and $token.Length -le 256) {
                try {
                    $status = Invoke-RestMethod -Uri $endpoint -Headers @{'X-Omega-Local-Token'=$token} -TimeoutSec 2 -ErrorAction Stop
                    if ($status.schema -eq 'OMEGA_LOCAL_EDGE_HUB_R881' -and $status.physicalPcAccepted -eq $false) {
                        $accepted = $true
                        break
                    }
                } catch {
                    # Worker may still be starting; never weaken authentication.
                }
            }
        }
        Start-Sleep -Milliseconds 250
    }
    if (-not $accepted) { throw 'Authenticated local worker never reached the expected bounded Hub schema' }
    Write-Host 'Local Hub authenticated on 127.0.0.1:8765. No native GPU or paired-PC claim.'
    if ($Connected) { Write-Host 'Open Local / Edge Hub and select Connect local workstation. No token copying required.' }
    else { Write-Host 'Select Local / Edge Hub in OMEGA7 and load your private token file.' }
    if ($NativeDesktop -or $SelfTest) {
        $desktop = Join-Path $package 'OMEGA-Desktop.exe'
        if (-not (Test-Path -LiteralPath $desktop -PathType Leaf)) { throw 'Native desktop executable missing' }
        $desktopArgs = @(('"' + $root + '"'))
        if ($SelfTest) { $desktopArgs += '--self-test' }
        $nativeProcess = Start-Process -FilePath $desktop -ArgumentList $desktopArgs -PassThru -Wait
        if ($nativeProcess.ExitCode -ne 0) { throw ('Native desktop exited with code ' + $nativeProcess.ExitCode) }
        if ($SelfTest) { Write-Host 'R1070 native desktop authenticated catalog, actual tensor job, receipt and UI construction PASS.' }
    }
    if ($SelfTest) {
        $readyFile = Join-Path (Join-Path $root '.omega') ('omega-r898-integrated-' + [guid]::NewGuid().ToString('N') + '.txt')
        $args = @('-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass',
                  '-File',('"' + $server + '"'),'-NoBrowser','-ReadyFile',('"' + $readyFile + '"'))
        $uiProcess = Start-Process -FilePath 'powershell.exe' -ArgumentList $args -PassThru -WindowStyle Hidden
        $url = $null
        for ($attempt = 0; $attempt -lt 80; $attempt++) {
            if ($uiProcess.HasExited) { throw 'Integrated UI exited before readiness' }
            if (Test-Path -LiteralPath $readyFile) {
                $url = (Get-Content -LiteralPath $readyFile -Raw).Trim()
                break
            }
            Start-Sleep -Milliseconds 250
        }
        if (-not $url -or $url -notmatch '^http://127\.0\.0\.1:[0-9]+/$') { throw 'Integrated UI loopback readiness failed' }
        $response = Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 8
        if ($response.StatusCode -ne 200 -or $response.Content -notmatch 'OMEGA') { throw 'Integrated UI content failed' }
        $post = Invoke-RestMethod -Uri $endpoint -Headers @{'X-Omega-Local-Token'=$token} -TimeoutSec 8
        if ($post.schema -ne 'OMEGA_LOCAL_EDGE_HUB_R881' -or $post.physicalPcAccepted -ne $false) {
            throw 'Integrated Hub was not ready alongside the UI'
        }
        Write-Host 'R898 INTEGRATED WIN PASS: compiled Hub + authenticated localhost + OMEGA7 real HTTP, governed boundary retained.'
        if ($Connected) {
            & $gateway --dist (Join-Path $package 'dist') --root $root --port 0 --offline --self-test
            if ($LASTEXITCODE -ne 0) { throw 'R797 compiled connected Studio proof failed' }
        }
    } elseif (-not $NativeDesktop) {
        # Foreground UI keeps the integrated launcher attached to one lifecycle.
        if ($Connected) {
            $gatewayArgs = @('--dist',(Join-Path $package 'dist'),'--root',$root,'--port','4177')
            if ($NoBrowser) { $gatewayArgs += '--no-browser' }
            & $gateway @gatewayArgs
            if ($LASTEXITCODE -ne 0) { throw ('Connected Studio exited with code ' + $LASTEXITCODE) }
        } else {
            & $server -NoBrowser:$NoBrowser -Port 4177
        }
    }
} finally {
    if ($null -ne $uiProcess -and -not $uiProcess.HasExited) {
        Stop-Process -Id $uiProcess.Id -Force -ErrorAction SilentlyContinue
    }
    if ($null -ne $hubProcess -and -not $hubProcess.HasExited) {
        Stop-Process -Id $hubProcess.Id -Force -ErrorAction SilentlyContinue
    }
    if ($readyFile -and (Test-Path -LiteralPath $readyFile)) {
        Remove-Item -LiteralPath $readyFile -Force -ErrorAction SilentlyContinue
    }
    Remove-Variable token -ErrorAction SilentlyContinue
}
