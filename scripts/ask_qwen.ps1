[CmdletBinding()]
param(
    [Parameter(Mandatory=$true, Position=0)]
    [string]$Prompt,
    [Parameter(Mandatory=$false, Position=1)]
    [string]$Context = "",
    [Parameter(Mandatory=$false)]
    [string]$SystemPrompt = "Sen İlaç Hatırlatıcı projesinde görevli Yüksek Muhakeme Hakemi ve Baş Denetçisin (Qwen 3.8 Max - High Reasoning / 1M Context). Klinik doğruluk, Android mimarisi, derin güvenlik, bellek sızıntıları ve mimari kararlarda derinlemesine analiz sunarsın.",
    [Parameter(Mandatory=$false)]
    [ValidateSet("plan", "yolo", "default")]
    [string]$ApprovalMode = "plan"
)

$env:QWEN_CODE_SUPPRESS_YOLO_WARNING = "1"

# Qwen CLI path resolution
$qwenExe = "$env:LOCALAPPDATA\qwen-code\bin\qwen.cmd"
if (-not (Test-Path $qwenExe)) {
    $cmd = Get-Command qwen -ErrorAction SilentlyContinue
    if ($cmd) {
        $qwenExe = $cmd.Source
    } else {
        Write-Error "Qwen CLI bulunamadı! ($env:LOCALAPPDATA\qwen-code\bin\qwen.cmd)"
        exit 1
    }
}

$fullPrompt = $Prompt
if ($Context) {
    $fullPrompt = "=== BAĞLAM / KOD ===`n$Context`n`n=== GÖREV / SORU ===`n$Prompt"
}

$argsList = @(
    "-p", $fullPrompt,
    "--output-format", "text",
    "--approval-mode", $ApprovalMode
)
if ($SystemPrompt) {
    $argsList += @("--system-prompt", $SystemPrompt)
}

& $qwenExe @argsList
