# RevenueCat (Premium-abonnement)

Code: `src/constants/purchases.ts` (native) / `purchases.web.ts` (web: uit),
`src/hooks/use-premium.tsx`, scherm `src/app/premium.tsx`.

1. Maak in de App Store Connect en Google Play Console twee abonnementen aan
   (maandelijks + jaarlijks) in één abonnementsgroep.
2. RevenueCat: nieuw project → apps toevoegen (iOS bundle
   `com.thesilly1995.petitplanetguide`, Android package
   `com.thesilly1995.petitplanetguide`).
3. Entitlement met identifier **`premium`** aanmaken, beide producten eraan koppelen.
4. Offering "default" (current) met een **Monthly**- en een **Annual**-package.
5. Public API-keys (`appl_…` / `goog_…`) invullen in `src/constants/purchases.ts`.

Zonder keys toont het Premium-scherm "nog niet beschikbaar" en draait de app
gewoon met advertenties. In een dev-build zit onderaan het Premium-scherm een
test-schakelaar (alleen `__DEV__`).

Premium doet nu: advertenties uit. Extra Premium-functies kunnen later via
`usePremium().premium` aan schermen worden gekoppeld.
