# RevenueCat (Premium-abonnement)

Code: `src/constants/purchases.ts` (native) / `purchases.web.ts` (web: uit),
`src/hooks/use-premium.tsx`, scherm `src/app/premium.tsx`.

1. Maak in de App Store Connect en Google Play Console twee abonnementen aan
   (maandelijks + jaarlijks) in één abonnementsgroep. **Prijzen (besluit Silvana):
   € 3 per maand en € 30 per jaar** (jaar = 2 maanden gratis; de app toont dat als label
   bij het jaarabonnement). De prijs zelf komt altijd uit de store, in de valuta van de
   gebruiker; in App Store Connect kies je de prijsklasse die het dichtst bij € 2,99 / € 29,99
   ligt, in Google Play vul je € 2,99 / € 29,99 in (of € 3 / € 30).
2. RevenueCat: nieuw project → apps toevoegen (iOS bundle
   `com.thesilly1995.petitplanetguide`, Android package
   `com.thesilly1995.petitplanetguide`).
3. Entitlement met identifier **`premium`** aanmaken, beide producten eraan koppelen.
4. Offering "default" (current) met een **Monthly**- en een **Annual**-package.
5. Public API-keys (`appl_…` / `goog_…`) invullen in `src/constants/purchases.ts`.

Zonder keys toont het Premium-scherm "nog niet beschikbaar" en draait de app
gewoon met advertenties. In een dev-build zit onderaan het Premium-scherm een
test-schakelaar (alleen `__DEV__`).

Premium doet nu (`usePremium().premium`):
- advertenties uit;
- **Cloud Save** (inloggen + synchroniseren; zonder Premium pauzeert de sync, lokaal werkt alles);
- **Bloemen kweken** (scherm `/kweken`);
- **Meldingen** (scherm `/meldingen`: nieuwe codes, events, wekelijkse Cloud Save-herinnering; de updatemelding is gratis en altijd aan);
- **Voortgangsdashboard** (totale voortgang; Profiel "Totale voortgang").
Op Home staan deze vier onder het kopje "✨ Premium"; zonder Premium leidt elke rij naar `/premium`.
