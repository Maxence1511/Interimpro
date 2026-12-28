import React from 'react';

const CURRENT_YEAR = new Date().getFullYear();

export function PolitiqueContent() {
  return (
    <div className="space-y-5 text-sm text-muted-foreground leading-relaxed">

          <div className="bg-primary/10 border border-primary/20 rounded-lg p-3 text-xs text-primary">
            Dernière mise à jour : octobre 2026 — Conformément au Règlement (UE) 2016/679 (RGPD)
          </div>

          <section>
            <h3 className="font-semibold text-foreground mb-1">1. Responsable du traitement</h3>
            <p>Le responsable du traitement des données personnelles est <strong>InterimPro</strong>, représenté par <strong>Maxence FLAMANT</strong>, référent RGPD, joignable à l'adresse : <a href="mailto:contact@interim-pro.fr" className="text-primary hover:underline">contact@interim-pro.fr</a>.</p>
          </section>

          <section>
            <h3 className="font-semibold text-foreground mb-1">2. Données collectées</h3>
            <p>InterimPro collecte uniquement les données strictement nécessaires à son fonctionnement :</p>
            <ul className="list-disc list-inside mt-1 space-y-0.5">
              <li>Adresse email et nom (compte utilisateur)</li>
              <li>Profil professionnel : spécialité, numéro RPPS, téléphone, date de naissance (optionnels)</li>
              <li>Données de missions : établissements, horaires, rémunérations, statuts administratifs</li>
              <li>Données de connexion : adresse IP, horodatage de session (à des fins de sécurité)</li>
            </ul>
          </section>

          <section>
            <h3 className="font-semibold text-foreground mb-1">3. Finalités et base légale du traitement</h3>
            <ul className="list-disc list-inside space-y-0.5">
              <li><strong className="text-foreground">Exécution du contrat</strong> : gestion de votre compte et de vos missions</li>
              <li><strong className="text-foreground">Intérêt légitime</strong> : sécurité de l'application, prévention de la fraude</li>
              <li><strong className="text-foreground">Consentement</strong> : communications optionnelles (notifications, recommandations)</li>
            </ul>
          </section>

          <section>
            <h3 className="font-semibold text-foreground mb-1">4. Hébergement et transferts</h3>
            <p>Vos données sont hébergées sur des serveurs situés dans l'Union Européenne. Aucun transfert vers des pays tiers n'est effectué sans garanties appropriées.</p>
          </section>

          <section>
            <h3 className="font-semibold text-foreground mb-1">5. Durée de conservation</h3>
            <p>Vos données sont conservées pendant toute la durée d'activité de votre compte, puis supprimées dans un délai de 30 jours suivant votre demande de suppression ou l'inactivité prolongée (plus de 3 ans).</p>
          </section>

          <section>
            <h3 className="font-semibold text-foreground mb-1">6. Cookies</h3>
            <p>L'application utilise des cookies techniques strictement nécessaires à l'authentification et à la sécurité de la session. Aucun cookie publicitaire ni de suivi comportemental à des fins commerciales n'est utilisé. Avec votre accord uniquement (bandeau de consentement), nous chargeons Google Tag Manager et Google Analytics pour mesurer l'audience (pages consultées, nombre de visites) et améliorer le service. Sans votre accord, aucun de ces outils n'est chargé. Vous pouvez modifier vos choix à tout moment en effaçant les données du site dans votre navigateur : le bandeau de consentement s'affichera de nouveau.</p>
          </section>

          <section>
            <h3 className="font-semibold text-foreground mb-1">7. Partage des données</h3>
            <p>Vos données ne sont jamais vendues, louées ou partagées avec des tiers à des fins commerciales. Elles peuvent être partagées uniquement avec des sous-traitants techniques dans le respect du RGPD : les hébergeurs (Supabase pour les données, Vercel pour le site), Anthropic (analyse des fiches de paie que vous importez), Resend (envoi des e-mails), le prestataire de paiement (Stripe, pour la gestion des abonnements) et Google (Google Analytics si vous acceptez les cookies de mesure d'audience, et Google Calendar si vous choisissez de le connecter).</p>
          </section>

          <section>
            <h3 className="font-semibold text-foreground mb-1">8. Vos droits (RGPD)</h3>
            <p>Vous disposez des droits suivants, exerçables à tout moment :</p>
            <ul className="list-disc list-inside mt-1 space-y-0.5">
              <li><strong className="text-foreground">Droit d'accès</strong> : obtenir une copie de vos données</li>
              <li><strong className="text-foreground">Droit de rectification</strong> : corriger des données inexactes</li>
              <li><strong className="text-foreground">Droit à l'effacement</strong> : demander la suppression de vos données</li>
              <li><strong className="text-foreground">Droit à la portabilité</strong> : recevoir vos données dans un format lisible</li>
              <li><strong className="text-foreground">Droit d'opposition</strong> : vous opposer à certains traitements</li>
              <li><strong className="text-foreground">Droit à la limitation</strong> : limiter le traitement de vos données</li>
            </ul>
            <p className="mt-1">Pour exercer ces droits : <a href="mailto:contact@interim-pro.fr" className="text-primary hover:underline">contact@interim-pro.fr</a>. Réponse garantie sous 30 jours.</p>
            <p className="mt-1">En cas de litige, vous pouvez saisir la <strong className="text-foreground">CNIL</strong> (Commission Nationale de l'Informatique et des Libertés) : <a href="https://www.cnil.fr" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">www.cnil.fr</a>.</p>
          </section>

          <section>
            <h3 className="font-semibold text-foreground mb-1">9. Sécurité</h3>
            <p>Des mesures techniques et organisationnelles appropriées sont mises en œuvre pour protéger vos données contre tout accès non autorisé, perte ou divulgation (chiffrement, accès restreint, authentification sécurisée).</p>
          </section>

          <p className="text-xs border-t border-border pt-3">Pour toute question : <a href="mailto:contact@interim-pro.fr" className="text-primary hover:underline">contact@interim-pro.fr</a></p>
    </div>
  );
}

export function CGUContent() {
  return (
    <div className="space-y-5 text-sm text-muted-foreground leading-relaxed">

          <div className="bg-muted/50 border border-border rounded-lg p-3 text-xs">
            Dernière mise à jour : avril 2026 — Applicables à partir du 1er avril 2026
          </div>

          <section>
            <h3 className="font-semibold text-foreground mb-1">1. Objet</h3>
            <p>Les présentes CGU régissent l'utilisation de l'application InterimPro, outil de gestion de missions d'intérim destiné aux professionnels de santé.</p>
          </section>

          <section>
            <h3 className="font-semibold text-foreground mb-1">2. Accès au service</h3>
            <p>InterimPro est réservé aux professionnels de santé exerçant ou ayant exercé en intérim (infirmiers, aides-soignants, et autres professionnels du secteur médical). L'inscription est personnelle et non transférable.</p>
          </section>

          <section>
            <h3 className="font-semibold text-foreground mb-1">3. Obligations de l'utilisateur</h3>
            <ul className="list-disc list-inside space-y-0.5">
              <li>Fournir des informations exactes lors de l'inscription et les maintenir à jour</li>
              <li>Conserver la confidentialité de ses identifiants de connexion</li>
              <li>Ne pas utiliser l'application à des fins frauduleuses ou illégales</li>
              <li>Ne pas tenter d'accéder aux données d'autres utilisateurs</li>
            </ul>
          </section>

          <section>
            <h3 className="font-semibold text-foreground mb-1">4. Responsabilité</h3>
            <p>InterimPro est un outil d'aide à la gestion. L'utilisateur est seul responsable de l'exactitude des données saisies (missions, salaires, établissements). InterimPro ne saurait être tenu responsable des erreurs de saisie, des données fiscales ou des déclarations sociales de l'utilisateur.</p>
          </section>

          <section>
            <h3 className="font-semibold text-foreground mb-1">5. Disponibilité du service</h3>
            <p>InterimPro s'efforce d'assurer la disponibilité du service 24h/24. Des interruptions peuvent survenir pour maintenance ou mise à jour. InterimPro ne garantit pas une disponibilité sans interruption.</p>
          </section>

          <section>
            <h3 className="font-semibold text-foreground mb-1">6. Propriété intellectuelle</h3>
            <p>L'application InterimPro, son interface, ses fonctionnalités et son contenu sont protégés par le droit de la propriété intellectuelle. Toute reproduction, copie ou adaptation est interdite sans autorisation écrite préalable.</p>
          </section>

          <section>
            <h3 className="font-semibold text-foreground mb-1">7. Données personnelles</h3>
            <p>Le traitement des données personnelles est régi par notre <strong className="text-foreground">Politique de confidentialité</strong>, conforme au RGPD. En utilisant InterimPro, vous acceptez ce traitement.</p>
          </section>

          <section>
            <h3 className="font-semibold text-foreground mb-1">8. Modification des CGU</h3>
            <p>InterimPro se réserve le droit de modifier ces CGU à tout moment. Les utilisateurs seront informés de tout changement majeur par email ou notification dans l'application.</p>
          </section>

          <section>
            <h3 className="font-semibold text-foreground mb-1">9. Résiliation</h3>
            <p>L'utilisateur peut à tout moment demander la clôture de son compte en contactant <a href="mailto:contact@interim-pro.fr" className="text-primary hover:underline">contact@interim-pro.fr</a>. InterimPro se réserve le droit de suspendre un compte en cas de violation des présentes CGU.</p>
          </section>

          <section>
            <h3 className="font-semibold text-foreground mb-1">10. Loi applicable et juridiction</h3>
            <p>Les présentes CGU sont soumises au droit français. En cas de litige, une solution amiable sera recherchée en priorité. À défaut, les tribunaux français seront compétents.</p>
          </section>

          <p className="text-xs border-t border-border pt-3">Contact : <a href="mailto:contact@interim-pro.fr" className="text-primary hover:underline">contact@interim-pro.fr</a></p>
    </div>
  );
}

export function MentionsContent() {
  return (
    <div className="space-y-4 text-sm text-muted-foreground leading-relaxed">
          <section>
            <h3 className="font-semibold text-foreground mb-1">Éditeur du site</h3>
            <p>
              <strong className="text-foreground">InterimPro</strong><br />
              Application web de gestion de missions d'intérim pour professionnels de santé<br />
              Forme juridique : Entrepreneur individuel<br />
              SIREN : 948 355 128<br />
              RCS : 948 355 128 R.C.S. Soissons<br />
              Code APE : 4791A<br />
              Adresse : 50 rue du 8 mai 1945, 02310 Villiers Saint Denis<br />
              Email : <a href="mailto:contact@interim-pro.fr" className="text-primary hover:underline">contact@interim-pro.fr</a><br />
              Directeur de la publication : Maxence FLAMANT<br />
              Référent RGPD : Maxence FLAMANT
            </p>
          </section>
          <section>
            <h3 className="font-semibold text-foreground mb-1">Hébergement</h3>
            <p>
              L'application est hébergée par <strong className="text-foreground">Vercel Inc.</strong> (site) et <strong className="text-foreground">Supabase</strong> (base de données et fichiers, stockés dans l'Union Européenne).<br />
              Les paiements sont gérés par <strong className="text-foreground">Stripe, Inc.</strong> — 510 Townsend Street, San Francisco, CA 94103, USA.
            </p>
          </section>
          <section>
            <h3 className="font-semibold text-foreground mb-1">Propriété intellectuelle</h3>
            <p>L'ensemble des contenus de l'application InterimPro (textes, visuels, code, interface) est protégé par le droit d'auteur. Toute reproduction, même partielle, est interdite sans autorisation écrite préalable.</p>
          </section>
          <section>
            <h3 className="font-semibold text-foreground mb-1">Responsabilité</h3>
            <p>InterimPro est un outil de simulation et de gestion. Les résultats affichés sont des estimations indicatives. InterimPro ne saurait être tenu responsable des dommages directs ou indirects résultant de l'utilisation des résultats ou de l'impossibilité d'accéder au service.</p>
          </section>
          <section>
            <h3 className="font-semibold text-foreground mb-1">Droit applicable</h3>
            <p>Le présent site est soumis au droit français. Tout litige relève de la compétence exclusive des tribunaux français.</p>
          </section>
          <p className="text-xs border-t border-border pt-3">© {CURRENT_YEAR} InterimPro — Tous droits réservés</p>
    </div>
  );
}

export function CGVContent() {
  return (
    <div className="space-y-5 text-sm text-muted-foreground leading-relaxed">
          <div className="bg-muted/50 border border-border rounded-lg p-3 text-xs">
            Dernière mise à jour : avril 2026 — Applicables à partir du 1er avril 2026
          </div>

          <div className="bg-amber-500/10 border border-amber-500/20 rounded-lg p-3 text-xs text-amber-700 dark:text-amber-400">
            ⚠️ <strong>Disclaimer :</strong> Les résultats fournis par InterimPro sont des estimations à titre indicatif. L'outil ne constitue pas un conseil financier, comptable ou juridique. L'utilisateur reste seul responsable de l'utilisation des résultats.
          </div>

          <section>
            <h3 className="font-semibold text-foreground mb-1">1. Description du service</h3>
            <p>InterimPro est une application web de gestion et de <strong className="text-foreground">simulation</strong> de missions d'intérim pour professionnels de santé. Elle permet de suivre les missions, établissements, revenus estimés et documents administratifs. Les calculs de salaires et revenus affichés sont des <strong className="text-foreground">estimations indicatives</strong> basées sur les données saisies par l'utilisateur — ils ne constituent pas des garanties de paiement ni des conseils financiers ou juridiques.</p>
          </section>

          <section>
            <h3 className="font-semibold text-foreground mb-1">2. Prix et modalités de paiement</h3>
            <p>Les abonnements sont proposés en mensuel ou annuel selon les tarifs affichés sur la page Tarifs. Le paiement est effectué en ligne et sécurisé via <strong className="text-foreground">Stripe</strong>. Les prix sont indiqués en euros TTC. InterimPro se réserve le droit de modifier ses tarifs, avec notification préalable aux abonnés actifs.</p>
          </section>

          <section>
            <h3 className="font-semibold text-foreground mb-1">3. Accès au service</h3>
            <p>L'accès au service est conditionné à la création d'un compte et au paiement de l'abonnement actif. Un essai gratuit peut être proposé. L'accès est strictement personnel et non transférable. InterimPro est réservé aux professionnels de santé.</p>
          </section>

          <section>
            <h3 className="font-semibold text-foreground mb-1">4. Résiliation</h3>
            <p>L'utilisateur peut résilier son abonnement à tout moment depuis son espace abonné ou en contactant <a href="mailto:contact@interim-pro.fr" className="text-primary hover:underline">contact@interim-pro.fr</a>. La résiliation prend effet à la fin de la période en cours. Aucun remboursement partiel n'est accordé sauf disposition légale contraire.</p>
          </section>

          <section>
            <h3 className="font-semibold text-foreground mb-1">5. Responsabilité limitée</h3>
            <p>InterimPro ne garantit pas l'exactitude des calculs de salaires, qui dépendent des données saisies par l'utilisateur. L'outil est fourni "tel quel" à des fins de simulation uniquement. En aucun cas InterimPro ne saurait être tenu responsable des décisions financières, fiscales, sociales ou professionnelles prises sur la base des résultats affichés.</p>
            <p className="mt-1 font-medium text-foreground">L'utilisateur est seul responsable de la vérification des calculs avec un professionnel compétent (expert-comptable, conseiller social, etc.).</p>
          </section>

          <section>
            <h3 className="font-semibold text-foreground mb-1">6. Clause sur les erreurs de calcul</h3>
            <p>Les estimations de salaires, heures et revenus sont calculées automatiquement à partir des paramètres saisis (taux horaire, durée, majorations). InterimPro ne peut être tenu responsable d'erreurs résultant de données incorrectes saisies par l'utilisateur, de changements législatifs non intégrés, ou de cas particuliers non couverts par l'outil.</p>
          </section>

          <section>
            <h3 className="font-semibold text-foreground mb-1">7. Données personnelles</h3>
            <p>Le traitement des données est régi par notre Politique de confidentialité conforme au RGPD. Les données de paiement sont traitées exclusivement par Stripe et ne transitent pas par nos serveurs.</p>
          </section>

          <section>
            <h3 className="font-semibold text-foreground mb-1">8. Loi applicable et juridiction</h3>
            <p>Les présentes CGV sont soumises au droit français. En cas de litige, une solution amiable sera recherchée en priorité. À défaut, les tribunaux français seront seuls compétents.</p>
          </section>

          <p className="text-xs border-t border-border pt-3">Contact : <a href="mailto:contact@interim-pro.fr" className="text-primary hover:underline">contact@interim-pro.fr</a> — © {CURRENT_YEAR} InterimPro</p>
    </div>
  );
}
