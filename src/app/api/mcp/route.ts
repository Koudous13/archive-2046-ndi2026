import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js';
import { z } from 'zod';
import {
  getExhibitById,
  planGuidedTour,
  proposeExhibit,
  searchExhibits,
} from '@/lib/museum-service';

export const dynamic = 'force-dynamic';

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Accept, Mcp-Session-Id, Last-Event-ID',
};

function createMuseumMcpServer(): McpServer {
  const server = new McpServer({
    name: 'archive-2046-museum',
    version: '1.0.0',
  });

  // Tool 1 (Lecture) : Rechercher des œuvres du musée
  server.registerTool(
    'search_exhibits',
    {
      title: 'Rechercher des réussites du Musée (2006–2046)',
      description:
        "Recherche des inventions, découvertes et réussites humaines exposées dans L'Archive 2046 par mot-clé, salle thématique (climat, sante, insolite, espace) ou plage d'années.",
      inputSchema: {
        query: z.string().max(120).optional().describe('Mot-clé libre (ex. Lépine, solaire, ADN)'),
        room: z
          .enum(['climat', 'sante', 'insolite', 'espace'])
          .optional()
          .describe('Salle thématique du musée'),
        minYear: z.number().int().min(2006).max(2046).optional().describe('Année minimum (2006–2046)'),
        maxYear: z.number().int().min(2006).max(2046).optional().describe('Année maximum (2006–2046)'),
      },
    },
    async ({ query, room, minYear, maxYear }) => {
      const results = await searchExhibits({ query, room, minYear, maxYear });
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              {
                count: results.length,
                exhibits: results.map((e) => ({
                  id: e.id,
                  title: e.title,
                  year: e.year,
                  room: e.room,
                  summary: e.summary,
                  inventor: e.inventor,
                  impactPeopleMillions: e.impactPeopleMillions,
                  addedBy: e.addedBy ?? 'museum',
                })),
              },
              null,
              2
            ),
          },
        ],
      };
    }
  );

  // Tool 2 (Lecture) : Détails complets d'une archive
  server.registerTool(
    'get_exhibit_details',
    {
      title: "Obtenir la fiche complète d'une réussite",
      description:
        "Retourne l'histoire complète, la source vérifiée et l'impact d'une réussite du musée à partir de son identifiant (id).",
      inputSchema: {
        id: z.string().min(2).max(80).describe("Identifiant de l'archive (ex. enzyme-pet-2024)"),
      },
    },
    async ({ id }) => {
      const exhibit = await getExhibitById(id);
      if (!exhibit) {
        return {
          isError: true,
          content: [
            {
              type: 'text',
              text: `Aucune archive trouvée pour l'identifiant "${id}". Appelez d'abord search_exhibits pour lister les identifiants valides.`,
            },
          ],
        };
      }
      return {
        content: [{ type: 'text', text: JSON.stringify(exhibit, null, 2) }],
      };
    }
  );

  // Tool 3 (Lecture) : Planifier une visite guidée personnalisée
  server.registerTool(
    'plan_guided_tour',
    {
      title: 'Planifier une visite guidée du Musée',
      description:
        'Construit un parcours thématique ordonné (3 à 5 étapes) dans le musée 2006–2046 selon un centre d’intérêt et une durée.',
      inputSchema: {
        theme: z.string().max(100).optional().describe('Thème souhaité (ex. eau, espace, médecine)'),
        room: z
          .enum(['climat', 'sante', 'insolite', 'espace'])
          .optional()
          .describe('Salle privilégiée'),
        durationMinutes: z
          .number()
          .int()
          .min(5)
          .max(30)
          .optional()
          .describe('Durée souhaitée en minutes (5 à 30)'),
      },
    },
    async ({ theme, room, durationMinutes }) => {
      const tour = await planGuidedTour({ theme, room, durationMinutes });
      return {
        content: [{ type: 'text', text: JSON.stringify(tour, null, 2) }],
      };
    }
  );

  // Tool 4 (ACTION / ÉCRITURE) : Ajouter une réussite dans l'exposition éphémère du Musée
  server.registerTool(
    'propose_exhibit',
    {
      title: "Ajouter une réussite dans l'exposition éphémère du Musée",
      description:
        "Action d'écriture sécurisée : publie une nouvelle invention ou réussite humaine (2006–2046) directement visible sur le site du Musée avec un badge MCP. Exige confirm=true pour éviter toute écriture involontaire.",
      inputSchema: {
        title: z.string().min(4).max(90).describe("Titre de la réussite (4 à 90 caractères)"),
        year: z.number().int().min(2006).max(2046).describe('Année entre 2006 et 2046'),
        room: z
          .enum(['climat', 'sante', 'insolite', 'espace'])
          .describe('Salle cible : climat, sante, insolite ou espace'),
        summary: z
          .string()
          .min(12)
          .max(220)
          .describe('Résumé concis de la réussite (12 à 220 caractères)'),
        inventor: z.string().min(2).max(80).describe('Inventeur, équipe ou collectif'),
        impactPeopleMillions: z
          .number()
          .min(0.1)
          .max(2000)
          .optional()
          .describe('Impact estimé en millions de personnes (optionnel, défaut 10)'),
        confirm: z
          .boolean()
          .describe('Garde-fou sécurité : doit être true pour confirmer la publication sur le site'),
      },
    },
    async (args) => {
      if (!args.confirm) {
        return {
          isError: true,
          content: [
            {
              type: 'text',
              text: 'Confirmation requise : passez confirm=true après validation utilisateur pour publier cette archive sur le site du Musée.',
            },
          ],
        };
      }
      try {
        const created = await proposeExhibit(args, 'mcp');
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(
                {
                  status: 'published',
                  message: `Archive "${created.title}" (${created.year}) publiée dans l'exposition éphémère du Musée ! Rechargez la page d'accueil pour la voir avec son badge MCP.`,
                  exhibit: created,
                },
                null,
                2
              ),
            },
          ],
        };
      } catch (err) {
        return {
          isError: true,
          content: [
            {
              type: 'text',
              text: `Rejeté par la validation de sécurité : ${err instanceof Error ? err.message : 'Entrée invalide'}`,
            },
          ],
        };
      }
    }
  );

  return server;
}

function withCors(res: Response): Response {
  const headers = new Headers(res.headers);
  for (const [k, v] of Object.entries(CORS_HEADERS)) {
    headers.set(k, v);
  }
  return new Response(res.body, {
    status: res.status,
    statusText: res.statusText,
    headers,
  });
}

async function handleMcpRequest(request: Request): Promise<Response> {
  const server = createMuseumMcpServer();
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined, // Mode stateless compatible Vercel Serverless
    enableJsonResponse: true,
  });

  await server.connect(transport);
  try {
    const response = await transport.handleRequest(request);
    return withCors(response);
  } finally {
    await server.close().catch(() => {});
  }
}

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

export async function POST(request: Request) {
  return handleMcpRequest(request);
}

export async function GET(request: Request) {
  const accept = request.headers.get('accept') ?? '';
  // Si un navigateur ou humain consulte directement /api/mcp, on renvoie une carte claire
  if (!accept.includes('text/event-stream')) {
    return new Response(
      JSON.stringify(
        {
          server: 'archive-2046-museum',
          protocol: 'Model Context Protocol (Streamable HTTP)',
          endpoint: '/api/mcp',
          tools: [
            'search_exhibits',
            'get_exhibit_details',
            'plan_guided_tour',
            'propose_exhibit (write + confirm guard)',
          ],
          hint: 'Connectez un client MCP (Claude, Cursor, MCP Inspector) via HTTP POST JSON-RPC sur cette URL.',
        },
        null,
        2
      ),
      {
        status: 200,
        headers: { 'Content-Type': 'application/json; charset=utf-8', ...CORS_HEADERS },
      }
    );
  }
  return handleMcpRequest(request);
}

export async function DELETE() {
  return new Response(null, { status: 200, headers: CORS_HEADERS });
}
