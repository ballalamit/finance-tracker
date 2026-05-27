# Move Downloads contents from C: to D:
$source = "$env:USERPROFILE\Downloads"
$dest = "D:\Downloads"

# Create destination folder
if (-not (Test-Path $dest)) {
    New-Item -ItemType Directory -Path $dest -Force | Out-Null
    Write-Host "Created D:\Downloads"
}

Write-Host "Moving files from $source to $dest ..."
Write-Host ""

$items = Get-ChildItem $source
$moved = 0
$failed = 0

foreach ($item in $items) {
    try {
        $destPath = Join-Path $dest $item.Name
        if (Test-Path $destPath) {
            # If already exists on D:, rename with suffix
            $baseName = [System.IO.Path]::GetFileNameWithoutExtension($item.Name)
            $ext = [System.IO.Path]::GetExtension($item.Name)
            $destPath = Join-Path $dest "${baseName}_copy${ext}"
        }
        Move-Item -Path $item.FullName -Destination $destPath -Force
        $moved++
    } catch {
        Write-Host "  FAILED: $($item.Name) - $($_.Exception.Message)"
        $failed++
    }
}

Write-Host ""
Write-Host "=== Done ==="
Write-Host "Moved: $moved items"
Write-Host "Failed: $failed items"
Write-Host "Destination: $dest"
