# Disable Docker Desktop startup
Write-Host "Disabling Docker Desktop auto-start..."
$regPath = "HKCU:\Software\Microsoft\Windows\CurrentVersion\Run"
Remove-ItemProperty -Path $regPath -Name "Docker Desktop" -ErrorAction SilentlyContinue

# Disable via startup approved
$startupPath = "HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\StartupApproved\Run"
if (Test-Path $startupPath) {
    $items = Get-ItemProperty -Path $startupPath -ErrorAction SilentlyContinue
    # Set disabled flag (03 = disabled)
    if ($items.PSObject.Properties.Name -contains "Docker Desktop") {
        Set-ItemProperty -Path $startupPath -Name "Docker Desktop" -Value ([byte[]](0x03,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00,0x00))
    }
}

# Disable Edge auto-launch
Write-Host "Disabling Microsoft Edge auto-launch..."
$edgeKeys = Get-ItemProperty -Path $regPath -ErrorAction SilentlyContinue
$edgeKey = $edgeKeys.PSObject.Properties | Where-Object { $_.Name -like "MicrosoftEdgeAutoLaunch*" }
if ($edgeKey) {
    Remove-ItemProperty -Path $regPath -Name $edgeKey.Name -ErrorAction SilentlyContinue
    Write-Host "  Removed: $($edgeKey.Name)"
}

# Disable Teams startup
Write-Host "Disabling Microsoft Teams auto-start..."
Remove-ItemProperty -Path $regPath -Name "com.squirrel.Teams.Teams" -ErrorAction SilentlyContinue
Remove-ItemProperty -Path $regPath -Name "Teams" -ErrorAction SilentlyContinue

# Also check startup folder
$startupFolder = "$env:APPDATA\Microsoft\Windows\Start Menu\Programs\Startup"
Remove-Item "$startupFolder\Docker Desktop.lnk" -Force -ErrorAction SilentlyContinue
Remove-Item "$startupFolder\Microsoft Edge.lnk" -Force -ErrorAction SilentlyContinue
Remove-Item "$startupFolder\Teams.lnk" -Force -ErrorAction SilentlyContinue

# Disable via Task Manager startup entries (WMI)
Write-Host ""
Write-Host "Checking WMI startup entries..."
Get-CimInstance Win32_StartupCommand | Where-Object { 
    $_.Name -like "*Docker*" -or $_.Name -like "*Edge*" -or $_.Name -like "*Teams*"
} | ForEach-Object {
    Write-Host "  Found startup entry: $($_.Name) -> $($_.Command)"
}

Write-Host ""
Write-Host "=== Startup programs disabled ==="
Write-Host "The following will no longer auto-start on boot:"
Write-Host "  - Docker Desktop"
Write-Host "  - Microsoft Edge (auto-launch)"
Write-Host "  - Microsoft Teams"
