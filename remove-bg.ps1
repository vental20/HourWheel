# Remove blue background around the icon: crop the cream rounded square, make corners transparent
Add-Type -AssemblyName System.Drawing

$src = Join-Path $PSScriptRoot "assets\icon-src.png"
$img = New-Object System.Drawing.Bitmap($src)

# Detect cream square bounds (cream: R > B; blue background: B > R)
function Test-Cream($c) { return ($c.R -gt $c.B) -and ($c.A -gt 200) }

$midY = [int]($img.Height / 2)
$midX = [int]($img.Width / 2)

$left = 0;  for ($x = 0; $x -lt $img.Width; $x++)  { if (Test-Cream $img.GetPixel($x, $midY)) { $left = $x; break } }
$right = $img.Width - 1; for ($x = $img.Width - 1; $x -ge 0; $x--) { if (Test-Cream $img.GetPixel($x, $midY)) { $right = $x; break } }
$top = 0;   for ($y = 0; $y -lt $img.Height; $y++)  { if (Test-Cream $img.GetPixel($midX, $y)) { $top = $y; break } }
$bottom = $img.Height - 1; for ($y = $img.Height - 1; $y -ge 0; $y--) { if (Test-Cream $img.GetPixel($midX, $y)) { $bottom = $y; break } }

$w = $right - $left + 1
$h = $bottom - $top + 1
Write-Host "square bounds: left=$left top=$top w=$w h=$h"

# Draw onto transparent canvas with rounded-rect clip
$size = [Math]::Max($w, $h)
$out = New-Object System.Drawing.Bitmap($size, $size)
$g = [System.Drawing.Graphics]::FromImage($out)
$g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$g.Clear([System.Drawing.Color]::Transparent)

# corner radius = 20% of side; inset 4px to avoid leftover blue fringe
$inset = 4
$r = [int]($size * 0.20)
$d = $r * 2
$path = New-Object System.Drawing.Drawing2D.GraphicsPath
$rect = New-Object System.Drawing.Rectangle($inset, $inset, ($size - 2 * $inset), ($size - 2 * $inset))
$path.AddArc($rect.X, $rect.Y, $d, $d, 180, 90)
$path.AddArc($rect.Right - $d, $rect.Y, $d, $d, 270, 90)
$path.AddArc($rect.Right - $d, $rect.Bottom - $d, $d, $d, 0, 90)
$path.AddArc($rect.X, $rect.Bottom - $d, $d, $d, 90, 90)
$path.CloseFigure()

$g.SetClip($path)
$srcRect = New-Object System.Drawing.Rectangle($left, $top, $w, $h)
$dstRect = New-Object System.Drawing.Rectangle(0, 0, $size, $size)
$g.DrawImage($img, $dstRect, $srcRect, [System.Drawing.GraphicsUnit]::Pixel)
$g.Dispose()
$img.Dispose()

$out.Save((Join-Path $PSScriptRoot "assets\icon-src.png"), [System.Drawing.Imaging.ImageFormat]::Png)
$out.Dispose()
Write-Host "background removed, icon updated"
