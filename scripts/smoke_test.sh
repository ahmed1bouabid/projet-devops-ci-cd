#!/bin/sh
# Smoke test : vérifie rapidement que l'application démarrée répond correctement.
# Utilisation : scripts/smoke_test.sh <URL> <dossier_resultats> <nom>
# Exemple     : scripts/smoke_test.sh http://127.0.0.1:3000 reports/smoke-node24 node24
# Résultat    : PASSED (code 0) ou FAILED (code 1)

URL="${1:-http://127.0.0.1:3000}"
DOSSIER="${2:-reports/smoke}"
NOM="${3:-app}"

mkdir -p "$DOSSIER"
RESULTATS="$DOSSIER/smoke-results.txt"
JUNIT="$DOSSIER/smoke-junit.xml"
: > "$RESULTATS"
CAS_JUNIT=""
REUSSIS=0
ECHECS=0

# verifier <nom du test> <méthode> <chemin> <code attendu> <texte attendu> [données JSON]
verifier() {
  nom_test="$1"; methode="$2"; chemin="$3"; code_attendu="$4"; texte_attendu="$5"; donnees="$6"
  if [ -n "$donnees" ]; then
    reponse=$(curl -s -m 5 -X "$methode" -H "Content-Type: application/json" -d "$donnees" -w '\n%{http_code}' "$URL$chemin")
  else
    reponse=$(curl -s -m 5 -X "$methode" -w '\n%{http_code}' "$URL$chemin")
  fi
  code=$(echo "$reponse" | tail -n 1)
  corps=$(echo "$reponse" | sed '$d')

  if [ "$code" = "$code_attendu" ] && echo "$corps" | grep -q "$texte_attendu"; then
    echo "[PASSED] $nom_test ($methode $chemin -> $code)" | tee -a "$RESULTATS"
    REUSSIS=$((REUSSIS + 1))
    CAS_JUNIT="$CAS_JUNIT<testcase classname=\"smoke.$NOM\" name=\"$nom_test\"/>"
  else
    echo "[FAILED] $nom_test ($methode $chemin -> $code, attendu $code_attendu et \"$texte_attendu\")" | tee -a "$RESULTATS"
    echo "         réponse reçue : $corps" | tee -a "$RESULTATS"
    ECHECS=$((ECHECS + 1))
    CAS_JUNIT="$CAS_JUNIT<testcase classname=\"smoke.$NOM\" name=\"$nom_test\"><failure message=\"code $code au lieu de $code_attendu\"/></testcase>"
  fi
}

echo "=== Smoke test $NOM sur $URL ===" | tee -a "$RESULTATS"
verifier "Santé de l'application"   GET  /health        200 '"status":"ok"'
verifier "Version de l'application" GET  /api/version   200 '"version"'
verifier "Page d'accueil"           GET  /              200 'Gestion des tâches'
verifier "Création d'une tâche"     POST /api/tasks     201 '"titre":"Tâche smoke test"' '{"titre":"Tâche smoke test"}'
verifier "Liste des tâches"         GET  /api/tasks     200 'Tâche smoke test'
verifier "Tâche inexistante"        GET  /api/tasks/999 404 'introuvable'
verifier "Statistiques des tâches"  GET  /api/tasks/stats 200 '"total"'
verifier "Recherche par titre"      GET  "/api/tasks?q=smoke" 200 'Tâche smoke test'

TOTAL=$((REUSSIS + ECHECS))
cat > "$JUNIT" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<testsuite name="smoke-$NOM" tests="$TOTAL" failures="$ECHECS">$CAS_JUNIT</testsuite>
EOF

if [ "$ECHECS" -eq 0 ]; then
  echo "STATUT SMOKE $NOM : PASSED ($REUSSIS/$TOTAL)" | tee -a "$RESULTATS"
  exit 0
else
  echo "STATUT SMOKE $NOM : FAILED ($ECHECS échec(s) sur $TOTAL)" | tee -a "$RESULTATS"
  exit 1
fi
