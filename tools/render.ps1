# 把 tools/render 下的 html 逐个截成透明底 PNG，输出到 src/static。
#
# 依赖：本机装了 Edge（Windows 自带）。
# 用法：powershell -ExecutionPolicy Bypass -File tools/render-assets.ps1
#
# 说明：Edge 每次启动都会往 stderr 打一堆无关警告（QQBrowser 之类的），
# 所以这里把输出全部丢掉，只按输出文件是否生成来判断成功。

$root = Split-Path -Parent $PSScriptRoot
$render = Join-Path $root "tools/render"
$static = Join-Path $root "src/static"
$manifestPath = Join-Path $render "manifest.json"

if (-not (Test-Path $manifestPath)) { throw "没找到 manifest.json，先跑 node tools/make-assets.mjs" }
$manifest = Get-Content $manifestPath -Raw | ConvertFrom-Json

$edge = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
if (-not (Test-Path $edge)) { $edge = "C:\Program Files\Microsoft\Edge\Application\msedge.exe" }
if (-not (Test-Path $edge)) { throw "找不到 Edge，请手动安装或换其它无头浏览器" }

$done = 0
foreach ($job in $manifest) {
    $outPath = Join-Path $static $job.out
    $outDir = Split-Path -Parent $outPath
    if (-not (Test-Path $outDir)) { New-Item -ItemType Directory -Force -Path $outDir | Out-Null }
    if (Test-Path $outPath) { Remove-Item $outPath -Force }

    $size = 96
    if ($job.out -like "illos/*") { $size = 240 }

    $tmpProfile = Join-Path $env:TEMP ("edge-assets-" + [guid]::NewGuid().ToString("N").Substring(0, 8))
    $url = "file:///" + ((Join-Path $render $job.html) -replace '\\', '/')

    try {
        & $edge --headless=new --disable-gpu --hide-scrollbars --no-first-run `
            --user-data-dir="$tmpProfile" `
            --default-background-color=00000000 `
            --force-device-scale-factor=1 `
            --window-size="$size,$size" `
            --virtual-time-budget=2000 `
            --screenshot="$outPath" `
            $url > $null 2>&1
    } catch {
        Write-Warning "调用 Edge 出错：$($job.html)"
    }

    # Edge 有时进程先退出、文件后落盘，等一小会儿再判断
    for ($i = 0; $i -lt 12; $i++) {
        if (Test-Path $outPath) { break }
        Start-Sleep -Milliseconds 150
    }

    Remove-Item -Recurse -Force $tmpProfile -ErrorAction SilentlyContinue

    if (Test-Path $outPath) {
        $done++
        Write-Host ("ok   " + $job.out)
    } else {
        Write-Warning ("失败 " + $job.html)
    }
}

Write-Host ""
Write-Host "完成 $done / $($manifest.Count) 个资源 -> $static"
