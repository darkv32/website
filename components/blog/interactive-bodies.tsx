import type { ComponentType } from 'react';
import type { Heading } from '@/lib/headings';
import { MEDIA_SERVER_HEADINGS, MediaServerPost } from './media-server/post';
import { TRANSCODING_HEADINGS, TranscodingPost } from './jellyfin-transcoding/post';
import { HEAVY_PROCESSING_HEADINGS, HeavyProcessingPost } from './jellyfin-heavy-processing/post';
import { CARD_HOLDER_HEADINGS, CardHolderPost } from './card-holder/post';
import { POE2_CRAFTING_HEADINGS, Poe2CraftingPost } from './poe2-crafting/post';
import { POE2_BETTER_ODDS_HEADINGS, Poe2BetterOddsPost } from './poe2-crafting/better-odds-post';
import { POE2_ENDGAME_HEADINGS, Poe2EndgamePost } from './poe2-crafting/endgame-post';

interface InteractiveBody {
  Body: ComponentType;
  /** The contents list, when it should differ from the headings in the post's text. */
  headings: Heading[];
}

/** Posts whose body is built from components, with demos you can click, instead of markdown. The post's `content` in blog-data.json is a plain-text version for the feed and search engines. */
export const INTERACTIVE_BODIES: Record<string, InteractiveBody> = {
  'raspberry-pi-media-server': { Body: MediaServerPost, headings: MEDIA_SERVER_HEADINGS },
  'jellyfin-stutter-transcoding-raspberry-pi': { Body: TranscodingPost, headings: TRANSCODING_HEADINGS },
  'jellyfin-stutter-heavy-processing-raspberry-pi': { Body: HeavyProcessingPost, headings: HEAVY_PROCESSING_HEADINGS },
  'card-holder': { Body: CardHolderPost, headings: CARD_HOLDER_HEADINGS },
  'path-of-exile-2-crafting': { Body: Poe2CraftingPost, headings: POE2_CRAFTING_HEADINGS },
  'path-of-exile-2-crafting-better-odds': { Body: Poe2BetterOddsPost, headings: POE2_BETTER_ODDS_HEADINGS },
  'path-of-exile-2-crafting-endgame': { Body: Poe2EndgamePost, headings: POE2_ENDGAME_HEADINGS },
};
