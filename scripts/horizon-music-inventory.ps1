# Read-only source inventory for the owner's music archive.
# Run locally on Windows. Only the output JSON is written; no music is modified.
param(
  [string]$Root = 'J:\',
  [string]$Output = 'J:\OMEGA-Managed-Workspace\horizon-music-inventory.json'
)
$ErrorActionPreference = 'Stop'
$rootItem = Get-Item -LiteralPath $Root
if (-not $rootItem.PSIsContainer) { throw 'Root must be a directory.' }
$parent = Split-Path -Parent $Output
if (-not (Test-Path -LiteralPath $parent -PathType Container)) { throw 'Output directory must already exist.' }
if (Test-Path -LiteralPath $Output) { throw 'Output already exists; choose a new filename to preserve the prior inventory.' }
$extensions = @('.mp3','.wav','.flac','.m4a','.aac','.ogg','.opus','.aiff','.aif','.wma','.alac','.mid','.midi')
$stack = New-Object 'System.Collections.Generic.Stack[string]'
$records = New-Object 'System.Collections.Generic.List[object]'
$errors = New-Object 'System.Collections.Generic.List[object]'
$stack.Push($rootItem.FullName)
$dirs = 0
$skipped = 0
while ($stack.Count -gt 0) {
  $dir = $stack.Pop()
  $dirs++
  try {
    foreach ($item in (Get-ChildItem -LiteralPath $dir -Force -ErrorAction Stop)) {
      if (($item.Attributes -band [IO.FileAttributes]::ReparsePoint) -ne 0) { $skipped++; continue }
      if ($item.PSIsContainer) { $stack.Push($item.FullName); continue }
      if ($extensions -contains $item.Extension.ToLowerInvariant()) {
        $records.Add([pscustomobject]@{
          title = $item.BaseName
          path = $item.FullName
          folder = $item.DirectoryName
          extension = $item.Extension.ToLowerInvariant()
          bytes = $item.Length
          modifiedUtc = $item.LastWriteTimeUtc.ToString('o')
        })
      }
    }
  } catch { $errors.Add([pscustomobject]@{ folder=$dir; error=$_.Exception.Message }) }
}
$result = [ordered]@{
  schema='HORIZON_LOCAL_AUDIO_INVENTORY_V1'
  root=$rootItem.FullName
  createdUtc=[DateTime]::UtcNow.ToString('o')
  complete=($errors.Count -eq 0 -and $skipped -eq 0)
  directoriesVisited=$dirs
  reparsePointsSkipped=$skipped
  errors=$errors.ToArray()
  count=$records.Count
  tracks=$records.ToArray()
}
# CreateNew prevents overwriting an earlier receipt even if another process races.
$json = $result | ConvertTo-Json -Depth 6
$stream = [IO.File]::Open($Output,[IO.FileMode]::CreateNew,[IO.FileAccess]::Write,[IO.FileShare]::None)
try {
  $writer = New-Object IO.StreamWriter($stream, (New-Object Text.UTF8Encoding($false)))
  try { $writer.Write($json) } finally { $writer.Dispose() }
} finally { $stream.Dispose() }
Write-Output ("Audio candidates: {0}; directories: {1}; errors: {2}; skipped reparse points: {3}; inventory: {4}" -f $records.Count,$dirs,$errors.Count,$skipped,$Output)
