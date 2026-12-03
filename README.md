# L'Archive 2046 — Musée des Réussites de l'Humanité (2006–2046)

> **La Nuit de l'Info 2026 (20ᵉ édition)** · Équipe **CHILL BREAKERS**
> **Site en ligne :** https://archive-2046.vercel.app
> **Serveur MCP (HTTP) :** `https://archive-2046.vercel.app/api/mcp`
> **Stack :** Next.js 16 (App Router) · TypeScript · Tailwind CSS · Vercel · API Groq · MCP SDK · Upstash Redis *(avec fallback mémoire local)*

---

## Concept (Sujet National 2026)

Projetés vingt ans dans le futur en **2046** par le prompt d'une obscure IA, nous avons rapporté les inventions, concours Lépine et aventures humaines qui ont aidé l'Humanité entre **2006 et 2046**. Vos souvenirs s'effacent déjà : **L'Archive 2046** sauvegarde ces réussites dans un musée virtuel **simple, accessible et sans inscription**.

---

## Les 5 défis intégrés (1 clic = 1 défi)

| Défi | Partenaire | Accès direct dans l'app | Ce qui est implémenté |
|---|---|---|---|
| **IA qu'à demander** | Cyberg | `/mcp` & `/api/mcp` | Serveur MCP Streamable HTTP en ligne avec **4 tools** dont **`propose_exhibit` (écriture live)** + sécurité Zod/anti-injection + testeur 1-clic |
| **Copilote Responsable** | École Polytechnique de Sousse | Widget dès l'accueil & `/copilote` | Guide IA Groq côté serveur, aveu d'incertitude, **mode dégradé sans IA**, accessibilité clavier/ARIA, **3 requêtes test (dont 1 piège)**, page *« Comment marche notre copilote ? »* |
| **Data Detective** | BGH Experts & Conseils | Bouton **« Vérifier ce chiffre »** sur `/` | Sources + formule exacte, **replay de 3 anomalies (Avant / Après)**, choix *Accepter / Laisser à vérifier* + motif enregistrés dans le journal |
| **Casse-site** | Capgemini | `/casse-site` | Casse-briques HTML5 Canvas : chaque brique *INTOX* explose pour révéler la vraie réussite 2006–2046 (combos, multi-balle, secousse) |
| **GreenSkill** | Salvia Développement | `.claude/skills/greenskill-analyser/` | Skill Claude `/greenskill-analyser` appliqué réellement sur notre code avec bilan Avant/Après dans `GREENSKILL_REPORT.md` |

---

## Brancher un client MCP (Défi Cyberg — *IA qu'à demander*)

Notre serveur MCP est exposé en **Streamable HTTP** sur `/api/mcp` (`https://archive-2046.vercel.app/api/mcp` en production ou `http://localhost:3000/api/mcp` en local).

### Configuration Claude Desktop / Cursor / VS Code / MCP Inspector

```json
{
  "mcpServers": {
    "archive-2046-museum": {
      "type": "http",
      "url": "https://archive-2046.vercel.app/api/mcp"
    }
  }
}
```

### Tools disponibles
1. `search_exhibits` — Recherche par mot-clé, salle (`climat`, `sante`, `insolite`, `espace`) ou années (`2006–2046`).
2. `get_exhibit_details` — Fiche complète et source vérifiée d'une archive par `id`.
3. `plan_guided_tour` — Génère un parcours de visite guidée ordonné (3 à 5 étapes).
4. `propose_exhibit` *(action d'écriture)* — Ajoute une nouvelle réussite visible sur le site du Musée (protégé par validation Zod, filtre anti-prompt-injection/XSS, et `confirm: true` obligatoire).

### Test rapide en ligne de commande (`curl`)

```bash
curl -s -X POST http://localhost:3000/api/mcp \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list","params":{}}'
```

---

## Lancer en local

```bash
npm install
cp .env.example .env.local
# Renseignez GROQ_API_KEY dans .env.local (sinon le Copilote fonctionne en mode dégradé local)
npm run dev
```

Ouvrez `http://localhost:3000`.

### Déploiement Vercel
1. Importez le dossier `archive-2046` sur **Vercel**.
2. Ajoutez la variable d'environnement `GROQ_API_KEY` (Server-only).
3. *(Optionnel, recommandé)* Ajoutez un store **Upstash Redis** dans *Vercel Storage* (`UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`) pour rendre persistants les ajouts MCP et décisions *Data Detective* entre redémarrages serverless.
