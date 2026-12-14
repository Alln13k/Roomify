# Isolated Windows Actions runner only. No account or tool configuration.
$ErrorActionPreference = 'Stop'
if ($env:GITHUB_ACTIONS -ne 'true') { throw 'CI only' }
$timer = [Diagnostics.Stopwatch]::StartNew()
$app = Start-Process -FilePath 'src-tauri/target/release/roomify.exe' -PassThru
try {
    while (!$app.HasExited -and $app.MainWindowHandle -eq 0 -and $timer.Elapsed.TotalSeconds -lt 30) {
        Start-Sleep -Milliseconds 25
        $app.Refresh()
    }
    if ($app.HasExited -or !$app.MainWindowHandle) { throw 'No visible main window observed' }
    Write-Output "Main window observed (ms): $($timer.ElapsedMilliseconds)"
    Start-Sleep -Seconds 10
    $snapshot = Get-CimInstance Win32_Process -Property ProcessId,ParentProcessId,WorkingSetSize
    $ids = @($app.Id)
    do {
        $children = @($snapshot | Where-Object { $_.ParentProcessId -in $ids -and $_.ProcessId -notin $ids })
        foreach ($child in $children) { $ids += $child.ProcessId }
    } while ($children.Count)
    $bytes = ($snapshot | Where-Object ProcessId -In $ids | Measure-Object WorkingSetSize -Sum).Sum
    Write-Output "Processes including descendants: $($ids.Count), summed working sets (bytes): $bytes"
    if (!$app.CloseMainWindow() -or !$app.WaitForExit(15000)) { throw 'Normal close not observed' }
    Start-Sleep -Seconds 3
    $remaining = @(Get-Process | Where-Object Id -In $ids)
    Write-Output "Sampled processes still present 3s after exit: $($remaining.Count)"
} finally {
    if (!$app.HasExited) { $null = $app.CloseMainWindow() }
}
