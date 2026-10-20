$psi = New-Object System.Diagnostics.ProcessStartInfo
$psi.FileName = "powershell.exe"
$psi.Arguments = "-NoExit -Command Set-Location 'c:\Users\SHAZ\OneDrive\Desktop\attendance\hrms-ui-preview'; Write-Host 'Git Push - Select your account in the GCM popup' -ForegroundColor Cyan; git push hrms HEAD:main"
$psi.UseShellExecute = $true
$psi.WindowStyle = [System.Diagnostics.ProcessWindowStyle]::Normal
[System.Diagnostics.Process]::Start($psi)
