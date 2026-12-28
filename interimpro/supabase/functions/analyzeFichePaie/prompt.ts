// Consignes d'analyse reprises à l'identique de la fonction Base44.
export function buildPrompt(nb_jours: number | null, missions_context: string) {
    const nbJoursInstruction = nb_jours
      ? `CONTRAINTE : cette fiche couvre exactement ${nb_jours} jour(s) de travail. Retourne exactement ${nb_jours} entrée(s) dans "missions".`
      : `Détecte chaque jour/vacation distinct.`;

    const promptText = `Tu analyses une fiche de paie française de soignant intérimaire.

${nbJoursInstruction}

ÉTAPE 1 — Extrais du document :
- NET À PAYER (net après prélèvement à la source, montant réellement viré) → net_total
- HEURES TOTALES travaillées sur la période → heures_total
- Identifie le taux horaire net de BASE (heures normales, sans majoration) → taux_horaire_net
  * Cherche la ligne "Salaire de base" : taux_horaire_net = montant_salaire_base / heures_salaire_base
  * ATTENTION : les heures sur la ligne "Salaire de base" peuvent représenter le TOTAL de toutes les vacations normales. Divise par le nombre de vacations normales pour obtenir les heures par vacation.
  * Si impossible à distinguer : taux_horaire_net = net_total / heures_total

ÉTAPE 2 — Identifie chaque vacation DISTINCTE :
- Une vacation = un jour de travail précis avec une date
- Cherche les indices dans la fiche : "Période du JJ/MM au JJ/MM" indique les dates exactes
- Si la fiche couvre 2 jours (ex: 07/05 au 08/05), il y a exactement 2 vacations
- CRITIQUE : si "Salaire de base" montre 20h pour une période de 2 jours → chaque vacation = 10h. Ne mets JAMAIS 20h sur une seule vacation de 10h.
- Cherche les lignes "Ind. sujétion JF", "Majoration férié", "Indemnité dimanche" pour identifier les jours majorés

RÈGLE DE CALCUL DU SALAIRE PAR VACATION :
- Vacation normale (jour de semaine, pas de nuit) : salaire = taux_horaire_net × heures
- Vacation avec majoration férié : cherche le montant "Ind. sujétion JF" ou "Majoration JF" sur la fiche et ajoute-le au salaire de base de cette vacation
- Vacation avec majoration dimanche/nuit : salaire = taux_horaire_net × heures × (1 + taux_majoration)
  * Nuit : majoration typique 25-40%
  * Dimanche : majoration typique 25%
  * Si le taux exact est lisible sur la fiche, utilise-le
  * La somme de tous les salaires individuels doit être ÉGALE à net_total (ajuste proportionnellement si nécessaire)

EXEMPLE : fiche "Période du 07/05 au 08/05", Salaire de base 20h, Ind.sujétion JF 10h, net_total=532,31€
- 07/05 vacation normale 10h → salaire proportionnel
- 08/05 vacation férié 10h → salaire proportionnel + majoration JF

Pour chaque vacation :
- date_debut : YYYY-MM-DD. CRITIQUE : l'année est celle indiquée sur la fiche (cherche "Période", "Mois", "Du ... au ...", en-tête). N'utilise JAMAIS l'année courante. Si la fiche dit "mai 2025" → toutes les dates sont en 2025.
- heures : heures travaillées ce jour
- salaire : montant net calculé pour cette vacation (voir règle ci-dessus)
- majoration_nuit : true si vacation de nuit (début avant 6h ou fin après 22h)
- majoration_dimanche : true si vacation un dimanche
- majoration_ferie : true si vacation un jour férié
- best_match_mission_id : cherche dans la liste ci-dessous la mission dont la DATE (YYYY-MM-DD) correspond EXACTEMENT. L'année DOIT correspondre — ne matche jamais une mission d'une année différente. Laisse "" si vraiment aucune correspondance.

LISTE DE MES MISSIONS (id | date | titre | créneau) :
${missions_context || 'Aucune mission disponible.'}

IMPORTANT : Sois agressif dans le matching par date. La somme des salaires = net_total.

Retourne UNIQUEMENT ce JSON (sans markdown) :
{
  "net_total": nombre,
  "heures_total": nombre,
  "taux_horaire_net": nombre,
  "missions": [
    {
      "date_debut": "YYYY-MM-DD",
      "heures": nombre,
      "salaire": nombre,
      "majoration_nuit": bool,
      "majoration_dimanche": bool,
      "majoration_ferie": bool,
      "best_match_mission_id": "id ou vide"
    }
  ]
}`;

    return promptText;
}
