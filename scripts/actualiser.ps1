# Calcul d'une étape par la collecte, puis chargement de ses résultats en base.
#   .\scripts\actualiser.ps1              prévision (forecast), par défaut
#   .\scripts\actualiser.ps1 tout         tout le pipeline, puis les 7 chargeurs
#   .\scripts\actualiser.ps1 forecast -SansCalcul   chargement seul (fichiers déjà produits)
# Les demandes « en attente » de l'administration pour cette étape sont closes au passage.
param(
    [ValidateSet("tout", "ingest", "preprocess", "detect", "floodmap", "aggregate",
                 "vulnerability", "tide", "model", "forecast", "project", "publish")]
    [string]$Etape = "forecast",
    [switch]$SansCalcul
)
$ErrorActionPreference = "Stop"

if (-not $SansCalcul) {
    Write-Host "== Calcul : pipeline $Etape (image de la collecte)"
    docker compose --profile pipeline run --rm pipeline $Etape
    if ($LASTEXITCODE -ne 0) { Write-Error "Le calcul a échoué : rien n'a été chargé."; exit 1 }
}
Write-Host "== Chargement des résultats en base"
docker compose run --rm charger etape $Etape
exit $LASTEXITCODE
