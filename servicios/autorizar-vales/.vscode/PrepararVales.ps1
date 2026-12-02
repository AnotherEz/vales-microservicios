$ErrorActionPreference = 'Stop'
$raiz = Split-Path -Parent $PSScriptRoot
$compilado = Join-Path $raiz 'backend\target\services-vales-v1.jar'
$directorio = Join-Path $raiz '.local\ejecucion-vscode'
$ejecutable = Join-Path $directorio 'services-vales-v1.jar'
$wrapper = Join-Path $raiz '.mvn\wrapper\maven-wrapper.jar'

& java "-Dmaven.multiModuleProjectDirectory=$raiz" -cp $wrapper org.apache.maven.wrapper.MavenWrapperMain -f backend/pom.xml clean package
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

New-Item -ItemType Directory -Force -Path $directorio | Out-Null
try {
    Copy-Item -LiteralPath $compilado -Destination $ejecutable -Force
} catch [IO.IOException] {
    throw 'Detén la ejecución anterior de Autorizar vales y vuelve a iniciar.'
}
