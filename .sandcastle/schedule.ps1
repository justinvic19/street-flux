param([ValidateSet('register', 'enable', 'disable', 'remove', 'status')][string]$Action = 'status')
$ErrorActionPreference = 'Stop'
$wrapper = Join-Path $PSScriptRoot 'windows.mjs'
$node = (Get-Command node.exe).Source
$project = & $node $wrapper project | ConvertFrom-Json
if ($LASTEXITCODE -ne 0 -or $project.taskNamePrefix -notmatch '^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$') { throw 'Cannot determine the configured project task identity.' }
$taskName = $project.taskNamePrefix + '-' + $env:USERNAME
$task = Get-ScheduledTask -TaskName $taskName -ErrorAction SilentlyContinue
if ($task -and ($task.Actions.Execute -ne $node -or $task.Actions.Arguments -ne ('"' + $wrapper + '" tick'))) {
    throw 'An unrelated task uses this name. No task was changed.'
}
switch ($Action) {
    'register' {
        & $node $wrapper check-ready
        if ($LASTEXITCODE -ne 0) { throw 'Real readiness must pass before registering the schedule.' }
        if ($task) { throw 'This schedule already exists. Inspect status or enable it explicitly.' }
        $taskAction = New-ScheduledTaskAction -Execute $node -Argument ('"' + $wrapper + '" tick') -WorkingDirectory (Split-Path $PSScriptRoot)
        $trigger = New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(1) -RepetitionInterval (New-TimeSpan -Minutes 10)
        $principal = New-ScheduledTaskPrincipal -UserId ([Security.Principal.WindowsIdentity]::GetCurrent().Name) -LogonType Interactive -RunLevel Limited
        $settings = New-ScheduledTaskSettingsSet -MultipleInstances IgnoreNew -StartWhenAvailable -ExecutionTimeLimit (New-TimeSpan -Hours 1)
        $definition = New-ScheduledTask -Action $taskAction -Trigger $trigger -Principal $principal -Settings $settings
        $definition.Settings.Enabled = $false
        Register-ScheduledTask -TaskName $taskName -InputObject $definition | Out-Null
    }
    'enable' {
        & $node $wrapper check-ready
        if ($LASTEXITCODE -ne 0) { throw 'Readiness failed; schedule remains disabled.' }
        $state = & $node $wrapper status | ConvertFrom-Json
        if (!$state.armed -or $state.paused) { throw 'Explicitly arm and resume the approved job first.' }
        Enable-ScheduledTask -TaskName $taskName | Out-Null
    }
    'disable' {
        & $node $wrapper disable
        if ($task) { Disable-ScheduledTask -TaskName $taskName | Out-Null }
    }
    'remove' {
        & $node $wrapper disable
        if ($LASTEXITCODE -ne 0) { throw 'Could not disarm the runner; inspect it before removing its schedule.' }
        if ($task) { Unregister-ScheduledTask -TaskName $taskName -Confirm:$false }
    }
}
Get-ScheduledTask -TaskName $taskName -ErrorAction SilentlyContinue | Select-Object TaskName, State
