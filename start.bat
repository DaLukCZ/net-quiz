@echo off
rem Spusti NetQuiz na Windows bez Pythonu. Server nize bezi v PowerShellu, ktery je soucasti Windows.
title NetQuiz
set "NETQUIZ_BAT=%~f0"
powershell -NoProfile -ExecutionPolicy Bypass -Command "$t = [IO.File]::ReadAllText($env:NETQUIZ_BAT); Invoke-Expression $t.Substring($t.LastIndexOf('#---PS' + '---'))"
if errorlevel 1 pause
exit /b

#---PS---
# Dělá to samé co start.py: stejný port (a tedy i stejný uložený pokrok), výpis složek, jen pro tento počítač.
$ErrorActionPreference = 'Stop'
try { [Console]::OutputEncoding = [Text.Encoding]::UTF8 } catch {}

$port = 8000
$url  = "http://localhost:$port/net-quiz/"
$root = [IO.Path]::GetDirectoryName($env:NETQUIZ_BAT).TrimEnd('\') + '\'

Write-Host "`n=== NetQuiz ===`n"

if (-not [IO.File]::Exists($root + 'net-quiz\index.html')) {
    Write-Host 'Vedle start.bat chybí složka net-quiz.'
    Write-Host 'Nejdřív celý stažený ZIP rozbal a spusť start.bat až z rozbalené složky.'
    exit 1
}

# http.sys by obsazený port nemusel poznat, proto se nejdřív zkusí připojit.
$busy = $false
$probe = New-Object Net.Sockets.TcpClient
try { $probe.Connect('127.0.0.1', $port); $busy = $true } catch {} finally { $probe.Close() }
if ($busy) {
    Write-Host "Port $port je obsazený. Neběží už NetQuiz v jiném okně?"
    Write-Host "Zkus otevřít $url"
    exit 1
}

$listener = New-Object Net.HttpListener
$listener.Prefixes.Add("http://localhost:$port/")
$listener.Prefixes.Add("http://127.0.0.1:$port/")
try { $listener.Start() } catch {
    Write-Host "Server nejde spustit: $($_.Exception.Message)"
    exit 1
}

$worker = {
    param($listener, $root)
    $types = @{
        '.html' = 'text/html; charset=utf-8'; '.css' = 'text/css; charset=utf-8'
        '.js' = 'text/javascript; charset=utf-8'; '.json' = 'application/json; charset=utf-8'
        '.svg' = 'image/svg+xml'; '.png' = 'image/png'; '.jpg' = 'image/jpeg'; '.jpeg' = 'image/jpeg'
        '.gif' = 'image/gif'; '.webp' = 'image/webp'; '.ico' = 'image/x-icon'
        '.pdf' = 'application/pdf'; '.mp4' = 'video/mp4'
    }
    while ($listener.IsListening) {
        try { $ctx = $listener.GetContext() } catch { continue }
        $res = $ctx.Response
        $in = $null
        try {
            $res.Headers['Cache-Control'] = 'no-cache'
            $urlPath = $ctx.Request.Url.AbsolutePath
            $path = [IO.Path]::GetFullPath($root + [Uri]::UnescapeDataString($urlPath).TrimStart('/', '\'))

            if (-not $path.StartsWith($root, [StringComparison]::OrdinalIgnoreCase)) {
                $res.StatusCode = 404
                continue
            }
            if ([IO.Directory]::Exists($path)) {
                if (-not $urlPath.EndsWith('/')) {
                    $res.Redirect($urlPath + '/')
                    continue
                }
                $index = [IO.Path]::Combine($path, 'index.html')
                if ([IO.File]::Exists($index)) { $path = $index }
            }

            if ([IO.File]::Exists($path)) {
                $type = $types[[IO.Path]::GetExtension($path).ToLowerInvariant()]
                if (-not $type) { $type = 'application/octet-stream' }
                $in = New-Object IO.FileStream($path, 'Open', 'Read', 'ReadWrite')
            } elseif ([IO.Directory]::Exists($path)) {
                # Z tohoto výpisu appka pozná, jaké předměty a PDF má k dispozici.
                $items = foreach ($entry in [IO.Directory]::GetFileSystemEntries($path)) {
                    $name = [IO.Path]::GetFileName($entry)
                    $slash = if ([IO.Directory]::Exists($entry)) { '/' } else { '' }
                    '<li><a href="{0}{1}">{2}{1}</a></li>' -f [Uri]::EscapeDataString($name), $slash, [Net.WebUtility]::HtmlEncode($name)
                }
                $html = '<!DOCTYPE html><meta charset="utf-8"><ul>' + ($items -join "`n") + '</ul>'
                $type = $types['.html']
                $in = New-Object IO.MemoryStream(, [Text.Encoding]::UTF8.GetBytes($html))
            } else {
                $res.StatusCode = 404
                continue
            }

            $res.ContentType = $type
            $res.ContentLength64 = $in.Length
            if ($ctx.Request.HttpMethod -ne 'HEAD') { $in.CopyTo($res.OutputStream) }
        } catch {
            # Prohlížeč zavřel spojení dřív, než se soubor poslal celý.
            try { $res.Abort() } catch {}
        } finally {
            if ($in) { $in.Dispose() }
            try { $res.Close() } catch {}
        }
    }
}

# Víc vláken, aby rozehrané video nebo velké PDF nezablokovalo zbytek appky.
$workers = foreach ($i in 1..8) {
    $ps = [PowerShell]::Create().AddScript($worker.ToString()).AddArgument($listener).AddArgument($root)
    [void]$ps.BeginInvoke()
    $ps
}

Write-Host "Otevři v prohlížeči: $url"
Write-Host "Server běží, dokud je otevřené tohle okno. Pro ukončení ho zavři.`n"
Start-Process $url

while ($true) { Start-Sleep -Seconds 3600 }
