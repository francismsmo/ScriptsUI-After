param([string]$id)
$ErrorActionPreference = 'Stop'
$b = Join-Path $PSScriptRoot $id
try {
    $p = [IO.File]::ReadAllLines("$b.par")
    $n = $p | Where-Object { $_ -ne '' } | ForEach-Object { [double]::Parse($_, [Globalization.CultureInfo]::InvariantCulture) }
    Add-Type -Path (Join-Path $PSScriptRoot 'LinhaCentral.cs') -ReferencedAssemblies 'System.Core', 'System.Drawing'
    [void][LinhaCentral]::Run("$b.png", "$b.txt", [int]$n[0], ($n[1] -eq 1), $n[2], $n[3], $n[4], $n[5], $n[6], [int]$n[7])
} catch {
    [IO.File]::WriteAllText("$b.txt", 'ERRO ' + $_.Exception.Message + "`nFIM")
}
