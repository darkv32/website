import Link from 'next/link';
import type { Heading } from '@/lib/headings';
import { Anatomy, CraftingBench, PoolExplorer } from './demos';
import { IdeaGraphic } from './idea-graphic';
import { H2, Out } from './prose';
import { BasicOrbTable, PoolRules } from './tables';

/** The contents list for this post: short names, in the order the sections appear. */
export const POE2_CRAFTING_HEADINGS: Heading[] = [
  { id: 'the-whole-idea', text: 'The whole idea', level: 2 },
  { id: 'read-an-item', text: 'Read an item', level: 2 },
  { id: 'what-can-land', text: 'What can land', level: 2 },
  { id: 'the-orbs', text: 'The basic orbs', level: 2 },
  { id: 'the-bench', text: 'Try the bench (basic orbs only)', level: 2 },
  { id: 'whats-next', text: 'What’s next', level: 2 },
  { id: 'sources', text: 'Sources and gaps', level: 2 },
];

/** The first Path of Exile 2 crafting post: the basics. The page around it (hero, contents, author) comes from BlogArticle. */
export function Poe2CraftingPost() {
  return (
    <>
      <p>
        Path of Exile 2 gives you dozens of orbs, essences, omens and bones, and explains very little about how they fit together. This post starts from nothing. You don&apos;t need to know any of the words yet, and you can try everything on this page first without spending your crafting resources.
      </p>
      <p>
        It covers patch 1.0.1, as of 24 December 2026. This is the first of three posts, and it covers the basics: how to read an item, what can land on it and the five basic orbs. <Link href="/blog/path-of-exile-2-crafting-better-odds">The second one</Link> is about getting the mods you want more often, and <Link href="/blog/path-of-exile-2-crafting-endgame">the third</Link> puts it all together on endgame items.
      </p>

      <H2 id="the-whole-idea">The whole idea</H2>
      <p>
        An item is a base with up to six random bonuses on it (modifiers or mods). Three of the six slots are for prefixes and three are for suffixes. Each type of gear has its own list of prefixes and suffixes: boots can get movement speed, for example, and a bow can get attack speed, but not the other way round. Crafting is adding, removing and swapping those mods until you like what&apos;s there.
      </p>
      <IdeaGraphic />
      <p>
        What makes it hard is that most orbs pick the mod at random, so the skill is in two places: making the random part smaller, and knowing when to stop.
      </p>

      <H2 id="read-an-item">Read an item</H2>
      <p>Before you change an item, you have to be able to read one. Here&apos;s a ring that dropped randomly, or that somebody is halfway through making. Hold <i>alt</i> in game to see all of the details of the item.</p>
      <Anatomy />

      <H2 id="what-can-land">What can land on it</H2>
      <p>When an orb adds a random mod, the game draws from a pool. Four rules decide what is in it:</p>
      <PoolRules />
      <p>Some mods are also more common than others. That&apos;s called weight. Pick a mod below to see its tiers, then move the item level.</p>
      <PoolExplorer />
      <p>
        A higher item level isn&apos;t automatically better. It adds good tiers without taking the bad ones away, so your chance of a lower tier goes down.
      </p>

      <H2 id="the-orbs">The basic orbs</H2>
      <p>A typical craft goes from white (normal) to blue (magic) to yellow (rare), and then fills up:</p>
      <BasicOrbTable />
      <p>
        You can stop at any of these. If the first mod is bad, throw the item away while it has cost you one cheap orb. The later orbs are worth more, so they should only go on items that have earned them.
      </p>
      <p>
        There is also the <b>Orb of Alchemy</b>, which goes straight to a yellow item with four random mods. It&apos;s quick, but you never get a chance to stop early.
      </p>

      <H2 id="the-bench">Try the bench (basic orbs only)</H2>
      <p>
        This bench uses the real mod lists and weights. Pick your gear, choose the mods you want as goals, then read what each orb does, check your odds and use it. Greyed-out orbs don&apos;t work on the item you have, and they tell you why. Try to hit the goals once with only the basic orbs.
      </p>
      <CraftingBench />

      <H2 id="whats-next">What&apos;s next</H2>
      <p>
        With only these orbs, you&apos;re mostly hoping. <Link href="/blog/path-of-exile-2-crafting-better-odds">The next post</Link> covers the tools that take some of the luck out: essences, omens and desecration, and how to remove a bad mod.
      </p>

      <H2 id="sources">Sources and gaps</H2>
      <p>
        The rules come from the official <Out href="https://pathofexile2.com/community/post/683">1.0.0</Out> and <Out href="https://pathofexile2.com/community/post/24252">1.0.1</Out> patch notes and the item text on <Out href="https://poe2db.tw/us/Crafting">poe2db</Out>, with <Out href="https://maxroll.gg/poe2/resources/how-to-craft-in-path-of-exile-2">Maxroll&apos;s crafting guide</Out> for the rest. Two things to know about the odds:
      </p>
      <ul>
        <li>The developer doesn&apos;t publish mod weights. The odds here use poe2db&apos;s numbers, so treat them as good estimates.</li>
        <li>poe2db has no usable weight for some mods. The list of what can land marks them with a question mark, and has no odds at all for swords, traps and most shields. The bench leaves those mods out, so it has no swords, traps or shields other than bucklers. Wands, staves and foci lose the most, including spell damage, so the odds of their other mods come out too high.</li>
      </ul>
    </>
  );
}
