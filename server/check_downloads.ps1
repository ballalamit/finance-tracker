$downloads = "$env:USERPROFILE\Downloads"
Write-Host "=== Downloads Folder: $downloads ==="
$items = Get-ChildItem $downloads -ErrorAction SilentlyContinue
$totalSize = ($items | Measure-Object Length -Sum -ErrorAction SilentlyContinue).Sum
# Include subfolder sizes
$allItems = Get-ChildItem $downloads -Recurse -ErrorAction SilentlyContinue
$totalSize = ($allItems | Where-Object { -not $_.PSIsContainer } | Measure-Object Length -Sum).Sum
Write-Host "Total size: $([math]::Round($totalSize/1MB, 0)) MB ($($items.Count) items)"
Write-Host ""
Write-Host "=== Largest items ==="
$items | Sort-Object { if ($_.PSIsContainer) { (Get-ChildItem $_.FullName -Recurse -ErrorAction SilentlyContinue | Measure-Object Length -Sum).Sum } else { $_.Length } } -Descending | Select-Object -First 20 | ForEach-Object {
    if ($_.PSIsContainer) {
        $size = (Get-ChildItem $_.FullName -Recurse -ErrorAction SilentlyContinue | Measure-Object Length -Sum).Sum
        Write-Host "[DIR]  $([math]::Round($size/1MB,1)) MB  $($_.Name)"
    } else {
        Write-Host "[FILE] $([math]::Round($_.Length/1MB,1)) MB  $($_.Name)"
    }
}
