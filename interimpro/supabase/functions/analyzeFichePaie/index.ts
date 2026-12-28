import Anthropic from 'npm:@anthropic-ai/sdk';
import { encodeBase64 } from 'jsr:@std/encoding@1/base64';
import { env, HttpError, serveUser } from '../_shared/util.ts';
import { buildPrompt } from './prompt.ts';

// Même modèle que sur Base44 (claude_sonnet_4_6), modifiable par variable d'environnement.
const MODEL = Deno.env.get('ANTHROPIC_MODEL') || 'claude-sonnet-4-6';
const MEDIA_TYPES: Record<string, string> = { pdf: 'application/pdf', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png' };

const object = (properties: Record<string, unknown>) =>
  ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false });
const number = { type: 'number' };
const bool = { type: 'boolean' };
const string = { type: 'string' };
const SCHEMA = object({
  net_total: number,
  heures_total: number,
  taux_horaire_net: number,
  missions: {
    type: 'array',
    items: object({
      date_debut: string, heures: number, salaire: number,
      majoration_nuit: bool, majoration_dimanche: bool, majoration_ferie: bool,
      best_match_mission_id: string,
    }),
  },
});

serveUser(async ({ db, user }, { file_url, missions_context, nb_jours }) => {
  // Seuls les fichiers déposés par l'utilisateur lui-même sont lus
  const match = String(file_url || '').match(/\/object\/sign\/documents\/([^?]+)/);
  const path = match ? decodeURIComponent(match[1]) : '';
  if (!path.startsWith(`${user.id}/`) || path.includes('..')) throw new HttpError(403, 'Fichier non autorisé');
  const mediaType = MEDIA_TYPES[path.split('.').pop() || ''];
  if (!mediaType) throw new HttpError(400, 'Format non pris en charge (PDF, JPG ou PNG)');
  const { data: file, error } = await db.storage.from('documents').download(path);
  if (error) throw new HttpError(404, 'Fichier introuvable');

  const source = { type: 'base64', media_type: mediaType, data: encodeBase64(new Uint8Array(await file.arrayBuffer())) };
  const client = new Anthropic({ apiKey: env('ANTHROPIC_API_KEY') });
  const response = await client.messages.create({
    model: MODEL,
    max_tokens: 16000,
    output_config: { format: { type: 'json_schema', schema: SCHEMA } },
    messages: [{
      role: 'user',
      content: [
        { type: mediaType === 'application/pdf' ? 'document' : 'image', source } as any,
        { type: 'text', text: buildPrompt(nb_jours ?? null, String(missions_context || '')) },
      ],
    }],
  });
  if (response.stop_reason !== 'end_turn') throw new HttpError(502, `Analyse incomplète (${response.stop_reason})`);
  const text = response.content.find((block) => block.type === 'text');
  if (!text || text.type !== 'text') throw new HttpError(502, 'Réponse vide');
  return JSON.parse(text.text);
});
