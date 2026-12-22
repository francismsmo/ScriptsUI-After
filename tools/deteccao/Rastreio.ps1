param([string]$id)
$ErrorActionPreference = 'Stop'
$b = Join-Path $PSScriptRoot $id
try {
    $p = [IO.File]::ReadAllLines("$b.par") | Where-Object { $_ -ne '' } | ForEach-Object { [double]::Parse($_, [Globalization.CultureInfo]::InvariantCulture) }
    Add-Type -Path (Join-Path $PSScriptRoot 'Rastreio.cs') -ReferencedAssemblies 'System.Core', 'System.Drawing'
    [MesmoRastreio]::Run($PSScriptRoot, $id, [double[]]$p, "$b.txt")
} catch {
    [IO.File]::WriteAllText("$b.txt", 'ERRO ' + $_.Exception.Message + "`nFIM")
}
