# 用 .NET 把源图缩放成多尺寸 PNG，再由 build-icon.js 合成 .ico
Add-Type -AssemblyName System.Drawing

$src = Join-Path $PSScriptRoot "assets\icon-src.png"
$outDir = Join-Path $PSScriptRoot "assets\icon-sizes"
New-Item -ItemType Directory -Path $outDir -Force | Out-Null

$img = [System.Drawing.Image]::FromFile($src)
foreach ($size in 16, 24, 32, 48, 64, 128, 256) {
    $bmp = New-Object System.Drawing.Bitmap($size, $size)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
    $g.DrawImage($img, 0, 0, $size, $size)
    $g.Dispose()
    $bmp.Save((Join-Path $outDir ("icon-$size.png")), [System.Drawing.Imaging.ImageFormat]::Png)
    $bmp.Dispose()
    Write-Host "生成 $size x $size"
}
$img.Dispose()
Write-Host "全部尺寸完成"
