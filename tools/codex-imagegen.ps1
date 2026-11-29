<#
.SYNOPSIS
  Generates one game graphic with OpenAI Codex CLI (built-in image generation,
  ChatGPT subscription login) and saves it into the right assets subfolder.

.DESCRIPTION
  Division of work: Claude Code writes code, Codex CLI only draws graphics.
  - Refuses to run unless Codex is logged in with a ChatGPT account.
  - Removes OPENAI_API_KEY / CODEX_API_KEY from the child process, so a paid
    API key is never used.
  - Codex runs in an empty temporary folder (workspace-write sandbox), so it
    cannot touch the game code. This script copies the result into assets.
  - Never overwrites an existing file unless -Force is given.
  Folder layout follows ART_STYLE.md.

.EXAMPLE
  powershell -ExecutionPolicy Bypass -File tools\codex-imagegen.ps1 -Category items -Name war_horn -Subject "a battered war horn bound with iron rings"
#>
[CmdletBinding()]
param(
  [Parameter(Mandatory)] [ValidateSet('items','subclasses','enemies','characters','backgrounds','ui')] [string]$Category,
  [Parameter(Mandatory)] [ValidatePattern('^[a-z0-9_]+$')] [string]$Name,
  [Parameter(Mandatory)] [string]$Subject,
  # Final edge length in px (backgrounds: width; ui: longest edge; both keep the aspect); 0 keeps the generated size. Default: 64 for items, 0 otherwise.
  [int]$Size = -1,
  [string]$Model,
  # pixel = matches the existing 64x64 item icons; painterly = larger illustrations.
  # Default: pixel for items, painterly otherwise.
  [ValidateSet('','pixel','painterly')] [string]$Style = '',
  # Opaque: ask for a filled, non-transparent image (e.g. tileable ui textures).
  [switch]$Opaque,
  [switch]$Force
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Add-Type -AssemblyName System.Drawing

# --- target path (ART_STYLE.md) -------------------------------------------
$folders = @{ items = 'assets\items'; subclasses = 'assets\subclasses'; enemies = 'assets\enemies'; characters = 'assets'; backgrounds = 'assets\backgrounds'; ui = 'assets\ui' }
$targetDir = Join-Path $root $folders[$Category]
$target = Join-Path $targetDir "$Name.png"
if ($Size -lt 0) { $Size = if ($Category -eq 'items') { 64 } else { 0 } }
if ((Test-Path $target) -and -not $Force) { throw "File exists: $target (use -Force to replace it)." }

# --- make sure codex is reachable and uses the ChatGPT login ---------------
$env:Path = [Environment]::GetEnvironmentVariable('Path','User') + ';' + [Environment]::GetEnvironmentVariable('Path','Machine') + ';' + $env:Path
if (-not (Get-Command codex -ErrorAction SilentlyContinue)) { throw 'Codex CLI not found. Install: npm install -g @openai/codex' }
Remove-Item Env:OPENAI_API_KEY, Env:CODEX_API_KEY -ErrorAction SilentlyContinue
$ErrorActionPreference = 'Continue'
$status = (cmd /c "codex login status 2>&1" | Out-String)
$ErrorActionPreference = 'Stop'
if ($status -notmatch 'ChatGPT') { throw "Codex is not logged in with ChatGPT (status: $($status.Trim())). Run: codex login" }

# --- prompt ------------------------------------------------------------------
$styleByCategory = @{
  items      = 'a single inventory item icon, centered, whole object visible with a small margin, bold readable silhouette that still reads at 64x64 px, strong contrast against a dark UI card'
  subclasses = 'a character portrait for a subclass selection screen and a round medallion'
  enemies    = 'a single enemy figure, full body, facing left toward the player'
  characters = 'a single hero figure, full body, facing right'
  ui         = 'a reusable game interface element (frame, ornament, banner, button or texture) seen straight on, flat orthographic front view, perfectly symmetric, crisp clean edges, designed to be sliced and stretched by CSS (9-slice); ornate gold-plated dark iron with blood-red accents'
  backgrounds = 'a wide horizontal landscape scene (16:9) that fills the whole frame edge to edge, used as a full-screen game menu background; keep the center calmer and darker so menu buttons and the title stay readable'
}
if (-not $Style) { $Style = if ($Category -in 'items','backgrounds') { 'pixel' } else { 'painterly' } }
$styleText = @{
  pixel     = 'grimdark fantasy PIXEL ART in the style of a 64x64 game sprite: large clean chunky pixels, crisp 1-pixel dark outline around the whole silhouette, limited palette, simple hard-edged shading, no blur, no anti-aliasing, no painterly detail; worn metal, leather and bone, muted colors with gold and blood-red accents'
  painterly = 'grimdark fantasy, painterly game art, dark worn metal, leather and bone, muted palette with gold and blood-red accents'
}[$Style]
if ($Category -eq 'backgrounds' -and $Style -eq 'pixel') { $styleText = 'grimdark fantasy PIXEL ART scene in the style of a 16-bit game background: chunky clearly visible pixels, limited muted palette of dark browns, cold greys and deep blood-red with a few warm ember highlights, hard-edged dithering, no blur, no anti-aliasing, no painterly detail' }
$backgroundText = if ($Category -eq 'backgrounds' -or $Opaque) { 'Opaque full-bleed scene, no transparency, no frame, no text, no letters, no watermark, no UI.' } else { 'fully TRANSPARENT (alpha), no backdrop, no frame, no text, no letters, no watermark, no UI.' }
$prompt = @"
You are only an illustrator for the game "Zelazny Szal" (grimdark fantasy auto-battler).
Use your built-in image generation tool to create exactly ONE image:

Subject: $Subject
Format: $($styleByCategory[$Category]).
Style: $styleText.
Background: $backgroundText

Save the result as a PNG file named "$Name.png" in the current working directory.
Rules: do not write or edit any code or other files, do not use any API key, SDK or paid API,
do not install anything. If the image generation tool is unavailable, reply exactly IMAGEGEN_UNAVAILABLE and stop.
"@

# --- run codex in an isolated temp folder -------------------------------------
$work = Join-Path $env:TEMP ("zelazny-imagegen-" + [guid]::NewGuid().ToString('N').Substring(0,8))
New-Item -ItemType Directory -Path $work | Out-Null
$lastMsg = Join-Path $work '_last_message.txt'
$started = Get-Date
$codexArgs = @('exec','--skip-git-repo-check','--ephemeral','-s','workspace-write','-C',$work,'-o',$lastMsg)
if ($Model) { $codexArgs += @('-m',$Model) }
$codexArgs += '-'
Write-Host "Codex: generating '$Name' ($Category) in $work ..."
$ErrorActionPreference = 'Continue'
$prompt | & codex.cmd @codexArgs 2>&1 | ForEach-Object { "$_" }
$exit = $LASTEXITCODE
$ErrorActionPreference = 'Stop'
$reply = if (Test-Path $lastMsg) { Get-Content $lastMsg -Raw } else { '' }
if ($reply -match 'IMAGEGEN_UNAVAILABLE') { throw 'Codex reports that image generation is unavailable for this account. Nothing paid was used.' }

# --- locate the generated png -------------------------------------------------
$png = Get-ChildItem $work -Filter *.png -File | Sort-Object LastWriteTime -Descending | Select-Object -First 1
if (-not $png) {
  # Fallback: Codex keeps generated images under CODEX_HOME\generated_images
  $codexHome = if ($env:CODEX_HOME) { $env:CODEX_HOME } else { Join-Path $env:USERPROFILE '.codex' }
  $png = Get-ChildItem (Join-Path $codexHome 'generated_images') -Recurse -Include *.png -File -ErrorAction SilentlyContinue |
         Where-Object { $_.LastWriteTime -ge $started } | Sort-Object LastWriteTime -Descending | Select-Object -First 1
}
if (-not $png) { throw "No PNG produced (codex exit code $exit). Last reply: $reply" }

# --- post-process: square canvas, keep alpha, resize ---------------------------
$src = [System.Drawing.Image]::FromFile($png.FullName)
try {
  $bmp = New-Object System.Drawing.Bitmap $src
  $corners = @($bmp.GetPixel(0,0), $bmp.GetPixel($bmp.Width-1,0), $bmp.GetPixel(0,$bmp.Height-1), $bmp.GetPixel($bmp.Width-1,$bmp.Height-1))
  $transparent = ($corners | Where-Object { $_.A -gt 16 }).Count -eq 0
  $bmp.Dispose()
  $edge = if ($Size -gt 0) { $Size } else { [Math]::Max($src.Width, $src.Height) }
  $w = $edge; $h = $edge
  if ($Size -eq 0) { $w = $src.Width; $h = $src.Height }
  elseif ($Category -eq 'backgrounds') { $w = $Size; $h = [int][Math]::Round($src.Height * $Size / $src.Width) }
  elseif ($Category -eq 'ui') { $k = $Size / [Math]::Max($src.Width, $src.Height); $w = [Math]::Max(1, [int][Math]::Round($src.Width * $k)); $h = [Math]::Max(1, [int][Math]::Round($src.Height * $k)) }
  $out = New-Object System.Drawing.Bitmap $w, $h, ([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [System.Drawing.Graphics]::FromImage($out)
  $g.Clear([System.Drawing.Color]::Transparent)
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $scale = [Math]::Min($w / $src.Width, $h / $src.Height)
  $dw = [int]($src.Width * $scale); $dh = [int]($src.Height * $scale)
  $g.DrawImage($src, [int](($w - $dw) / 2), [int](($h - $dh) / 2), $dw, $dh)
  $g.Dispose()
  New-Item -ItemType Directory -Force -Path $targetDir | Out-Null
  $out.Save($target, [System.Drawing.Imaging.ImageFormat]::Png)
  $out.Dispose()
} finally { $src.Dispose() }

# keep the full-resolution original next to the temp work folder for review
$raw = Join-Path $work ("$Name.original.png")
if ($png.FullName -ne $raw) { Copy-Item $png.FullName $raw -Force }

Write-Host "Saved:    $target ($w x $h)"
Write-Host "Original: $raw"
if (-not $transparent -and $Category -ne 'backgrounds' -and -not $Opaque) { Write-Warning 'The generated image corners are not transparent - check the background before using the icon in game.' }
[pscustomobject]@{ Target = $target; Original = $raw; Transparent = $transparent; CodexExit = $exit }
