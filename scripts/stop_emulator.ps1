# Frees every port the local test stack uses, then clears the emulator hub lock
# (a stale lock makes the next start report a false "multiple instances" error).
Get-NetTCPConnection -LocalPort 8080,9099,9000,4400,9150,9199,3000,3001 -State Listen -ErrorAction SilentlyContinue |
  ForEach-Object { Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue }
Remove-Item "$env:LOCALAPPDATA\Temp\hub-ambrits-attendance.json" -ErrorAction SilentlyContinue
Write-Output "Emulator and dev server stopped."
