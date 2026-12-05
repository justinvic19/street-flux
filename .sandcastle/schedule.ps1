param([ValidateSet('register', 'enable', 'disable', 'remove', 'status')][string]$Action = 'status')
$ErrorActionPreference = 'Stop'
$wrapper = Join-Path $PSScriptRoot 'windows.mjs'
$recordPath = Join-Path $PSScriptRoot 'runtime/scheduler.json'
$node = (Get-Command node.exe).Source
$record = $null
if (Test-Path -LiteralPath $recordPath) {
    $record = Get-Content -LiteralPath $recordPath -Raw | ConvertFrom-Json
    if ($record.version -ne 1 -or $record.taskNamePrefix -notmatch '^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$' -or $record.taskName -notmatch '^[^\\/\x00-\x1f*?\[\]]{1,238}$' -or $record.projectId -notmatch '^[a-z0-9][a-z0-9-]{0,47}$' -or $record.repository -notmatch '^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$') { throw 'Invalid local scheduler identity; inspect the installed task before changing it.' }
}
if ($Action -eq 'register') {
    if ($record) { throw 'A scheduler identity is already registered. Disable/remove it before replacing the project.' }
    & $node $wrapper check-ready
    if ($LASTEXITCODE -ne 0) { throw 'Real readiness must pass before registering the schedule.' }
    $project = & $node $wrapper project | ConvertFrom-Json
    if ($LASTEXITCODE -ne 0 -or $project.taskNamePrefix -notmatch '^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$') { throw 'Cannot determine the approved project identity.' }
    $record = [PSCustomObject]@{ version = 1; taskName = $project.taskNamePrefix + '-' + $env:USERNAME; projectId = $project.id; repository = $project.repository; taskNamePrefix = $project.taskNamePrefix }
}
if (!$record) {
    if ($Action -eq 'status') { Write-Output 'No timer registered by this installation.'; return }
    throw 'No local scheduler identity. Inspect/remove any legacy task before registering this version.'
}
$arguments = '"' + $wrapper + '" tick --expected-project-id "' + $record.projectId + '" --expected-repository "' + $record.repository + '" --expected-task-prefix "' + $record.taskNamePrefix + '"'
$task = Get-ScheduledTask -TaskName $record.taskName -ErrorAction SilentlyContinue
if ($task -and ($task.Actions.Execute -ne $node -or $task.Actions.Arguments -ne $arguments)) { throw 'An unrelated or legacy task uses this name. No task was changed.' }
switch ($Action) {
    'register' {
        if ($task) { throw 'This task already exists. Inspect it before registering.' }
        $taskAction = New-ScheduledTaskAction -Execute $node -Argument $arguments -WorkingDirectory (Split-Path $PSScriptRoot)
        $trigger = New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(1) -RepetitionInterval (New-TimeSpan -Minutes 10)
        $principal = New-ScheduledTaskPrincipal -UserId ([Security.Principal.WindowsIdentity]::GetCurrent().Name) -LogonType Interactive -RunLevel Limited
        $settings = New-ScheduledTaskSettingsSet -MultipleInstances IgnoreNew -StartWhenAvailable -ExecutionTimeLimit (New-TimeSpan -Hours 1)
        $definition = New-ScheduledTask -Action $taskAction -Trigger $trigger -Principal $principal -Settings $settings
        $definition.Settings.Enabled = $false
        New-Item -ItemType Directory -Path (Split-Path $recordPath) -Force | Out-Null
        $record | ConvertTo-Json | Set-Content -LiteralPath $recordPath -Encoding UTF8
        Register-ScheduledTask -TaskName $record.taskName -InputObject $definition | Out-Null
    }
    'enable' {
        & $node $wrapper check-ready
        if ($LASTEXITCODE -ne 0) { throw 'Readiness failed; schedule remains disabled.' }
        $state = & $node $wrapper status | ConvertFrom-Json
        if ($LASTEXITCODE -ne 0 -or !$state.armed -or $state.paused -or $state.job.id -ne $record.projectId -or $state.job.repository -ne $record.repository -or $state.job.taskNamePrefix -ne $record.taskNamePrefix) { throw 'Explicitly arm/resume the same approved project first.' }
        Enable-ScheduledTask -TaskName $record.taskName | Out-Null
    }
    'disable' {
        if ($task) { Disable-ScheduledTask -TaskName $record.taskName | Out-Null }
        & $node $wrapper disable
        if ($LASTEXITCODE -ne 0) { throw 'Windows timer disabled, but controller disarming failed. Inspect any active worker before recovery.' }
    }
    'remove' {
        if ($task) { Disable-ScheduledTask -TaskName $record.taskName | Out-Null }
        & $node $wrapper disable
        if ($LASTEXITCODE -ne 0) { throw 'Windows timer disabled, but controller disarming failed. Identity retained for inspection.' }
        if ($task) { Unregister-ScheduledTask -TaskName $record.taskName -Confirm:$false }
        Remove-Item -LiteralPath $recordPath
    }
}
Get-ScheduledTask -TaskName $record.taskName -ErrorAction SilentlyContinue | Select-Object TaskName, State
