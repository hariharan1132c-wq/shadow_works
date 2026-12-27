$pgBin = "$env:LOCALAPPDATA\ShadowWorks\postgres17\bin"
$pgData = "$env:LOCALAPPDATA\ShadowWorks\pgdata"
& "$pgBin\pg_ctl.exe" -D $pgData -l "$env:LOCALAPPDATA\ShadowWorks\pg.log" -o "-p 5432" start
