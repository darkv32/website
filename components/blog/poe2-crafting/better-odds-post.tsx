import Link from 'next/link';
import type { Heading } from '@/lib/headings';
import { BoneLoop, ForgeDemo, FullBench, Odds } from './demos';
import { H2, Out } from './prose';
import { BoneTable, MetalTable, MistakeTable, OmenTable, OrbTable, QualityTable, RemoveTable } from './tables';

/** The contents list for this post: short names, in the order the sections appear. */
export const POE2_BETTER_ODDS_HEADINGS: Heading[] = [
  { id: 'better-odds', text: 'Getting better odds', level: 2 },
  { id: 'bad-mods', text: 'Removing bad mods', level: 2 },
  { id: 'desecration', text: 'Desecration', level: 2 },
  { id: 'locking-mods', text: 'Locking and Forgemarks', level: 2 },
  { id: 'finishing', text: 'Finishing an item', level: 2 },
  { id: 'full-bench', text: 'Try the full bench', level: 2 },
  { id: 'common-mistakes', text: 'Common mistakes', level: 2 },
  { id: 'cheat-sheet', text: 'Cheat sheet', level: 2 },
  { id: 'sources', text: 'Sources and gaps', level: 2 },
];

/** The second Path of Exile 2 crafting post: essences, omens, removing mods, desecration and Forgemarks. The page around it (hero, contents, author) comes from BlogArticle. */
export function Poe2BetterOddsPost() {
  return (
    <>
      <p>
        In the <Link href="/blog/path-of-exile-2-crafting">first post</Link> I covered prefixes and suffixes, tiers, item level and the five basic orbs. If any of those are new to you, start there. This one is about getting the mods you want more often, and getting rid of the ones you don&apos;t.
      </p>
      <p>It covers patch 1.0.1, as of 24 December 2026.</p>

      <H2 id="better-odds">Getting better odds</H2>
      <p>There are three ways to shrink the random part, and they work together.</p>
      <p>
        <b>Essences</b> remove the dice. A Lesser, normal or Greater essence is used on a blue item in place of a Regal Orb: the item turns yellow, and the mod it adds is one you chose. That mod counts as crafted, and an item can only have one crafted mod, so you get to do it once per item.
      </p>
      <p>
        <b>Greater and Perfect orbs</b> cut off the bottom. They have a minimum modifier level, so weak tiers can&apos;t roll. A Perfect Exalted Orb ignores every tier below level 50. If a mod has no tier that high, its best one stays in.
      </p>
      <p>
        <b>Omens</b> pick the side. Right-click one in your inventory to switch it on, and it changes the next matching orb you use, then it&apos;s gone. The names are Latin: sinistral is left, meaning prefixes, and dextral is right, meaning suffixes.
      </p>
      <Odds />
      <p>
        You can also get the effect of a side omen for free. If one side is already full, the next mod has nowhere else to go. That&apos;s why people finish one side of an item before starting on the other.
      </p>

      <H2 id="bad-mods">Removing bad mods</H2>
      <p>Adding a mod to an open slot can&apos;t hurt the item. Removing one can, because the orb doesn&apos;t know which mods you like.</p>
      <p>Here&apos;s how risky each one is on a full item with five good mods and one bad one:</p>
      <RemoveTable />
      <p>
        Picking the side helps because there are only three mods on it, so the bad one is one of three instead of one of six. With Whittling, check first, because the lowest level isn&apos;t always the mod you like least.
      </p>

      <H2 id="desecration">Desecration</H2>
      <p>
        Abysses drop bones. Use one on a yellow item and it adds a hidden mod. Take the item to the Well of Souls, and you&apos;re shown three mods and choose one. Three looks at the pool are better than one, and some of the mods can&apos;t be had any other way, such as two resistances in a single slot.
      </p>
      <BoneTable />
      <p>
        The important part is that you can redo it. An Omen of Light makes your next Annulment remove only the desecrated mod, and then you can use another bone. It costs money, but it never puts your other five mods at risk. Few things in the game let you retry that safely.
      </p>
      <BoneLoop />

      <H2 id="locking-mods">Locking mods, and this league&apos;s Forgemarks</H2>
      <p>
        A <b>Fracturing Orb</b> locks one random mod permanently, so nothing can remove it. The item needs at least four mods that can be locked, and since 1.0 desecrated mods don&apos;t count towards the four. It&apos;s for people who will then reroll everything else many times. You can ignore it for a long while.
      </p>
      <p>
        <b>Forgemarks</b> are new in the Conquerors of Wraeclast league, and they&apos;re much friendlier to beginners, because you point at the mod you want gone.
      </p>
      <ForgeDemo />
      <p>
        You get one go, because an item with a locked mod can&apos;t be Forgemarked again. So mark everything before you reforge. Which metal you need depends on the item:
      </p>
      <MetalTable />
      <p>
        A second set of metals upgrades the tier of a mod you want to keep, instead of replacing it: Sanguar Resin for weapons and quivers, Sanguar Thread for armour and belts, and Sanguar Oil for amulets and rings.
      </p>

      <H2 id="finishing">Finishing an item</H2>
      <p>When you&apos;re happy with the mods, there are four things left. Save anything that can corrupt the item for the end.</p>
      <ol>
        <li><b>Quality.</b> Whetstones for martial weapons, etchers for caster weapons, scraps for armour, up to 20% by default. Catalysts do it for rings and amulets, and boost one type of mod.</li>
        <li><b>Sockets and runes.</b> An Artificer&apos;s Orb adds a socket to armour and most weapons. You can replace most runes later, but the old one is destroyed.</li>
        <li><b>Divine Orb.</b> Rerolls the numbers inside their ranges. They can go down as well as up, so it&apos;s for items where the mods are right and the numbers aren&apos;t.</li>
        <li><b>Vaal Orb, only if you&apos;re feeling lucky.</b> It might do nothing, add a bonus, add a socket (or extra quality on wands and staves), or scramble up to three of your mods. Whatever happens, the item is corrupted and you can&apos;t craft on it again.</li>
      </ol>
      <p>Why do some items have 30% quality when others stop at 20%? It depends on where the quality comes from:</p>
      <QualityTable />
      <p>If you use a Vaal Infuser, do it after the sockets, runes and Divine Orbs. Once an item is corrupted, normal crafting currency doesn&apos;t work on it any more.</p>

      <H2 id="full-bench">Try the full bench</H2>
      <p>Here are all the tools from this post on one bench, except Forgemarks and Vaal Orbs.</p>
      <FullBench />
      <p>
        The bench suggests one move at a time. For the order that works on an endgame item, and why, read <Link href="/blog/path-of-exile-2-crafting-endgame">the third post</Link>.
      </p>

      <H2 id="common-mistakes">Common mistakes</H2>
      <p>These cost beginners the most:</p>
      <MistakeTable />

      <H2 id="cheat-sheet">Cheat sheet</H2>
      <p>The last column is the minimum modifier level of the Greater and Perfect versions, where they exist.</p>
      <OrbTable />
      <p>And the omens you&apos;re most likely to use:</p>
      <OmenTable />

      <H2 id="sources">Sources and gaps</H2>
      <p>
        The rules come from the official <Out href="https://pathofexile2.com/community/post/683">1.0.0</Out> and <Out href="https://pathofexile2.com/community/post/24252">1.0.1</Out> patch notes and the item text on <Out href="https://poe2db.tw/us/Crafting">poe2db</Out>, with <Out href="https://maxroll.gg/poe2/resources/how-to-craft-in-path-of-exile-2">Maxroll&apos;s crafting guide</Out>, its <Out href="https://maxroll.gg/poe2/resources/corruption-outcomes">corruption page</Out>, RaidDex&apos;s <Out href="https://raiddex.com/en/path-of-exile-2/guides/quality">quality guide</Out> and Output Lag&apos;s <Out href="https://outputlag.com/guides/path-of-exile-2-forgemarks-crimson-copper-iron-reforging/">guide to Forgemarks</Out> for the rest. Some things I couldn&apos;t confirm, or had to simplify:
      </p>
      <ul>
        <li>The developer doesn&apos;t publish mod weights. The odds here use poe2db&apos;s numbers, so treat them as good estimates. Like the bench in the first post, the full bench leaves out mods that have no usable number.</li>
        <li>How often the Well of Souls offers its special mods isn&apos;t published. The desecration diagram and the bench always offer one, if the item has any for that side.</li>
        <li>The rule that a mod keeps its best tier when a Greater or Perfect orb would exclude it comes from the community wiki, quoted by players on the official forum.</li>
        <li>Maxroll counts Greater and Perfect essences as the one crafted mod. This post assumes the same for Lesser and normal ones, which I couldn&apos;t confirm.</li>
        <li>That a Perfect essence removes a mod from the new mod&apos;s side when that side is full comes from <Out href="https://xboxplay.games/path-of-exile-2/poe-2-perfect-essence-of-battle-how-to-use-protect-mods-78058">a player guide</Out>. I couldn&apos;t find it in the official notes.</li>
        <li>The bench leaves out Vaal Orbs and Forgemarks. I found no current odds for the first, and couldn&apos;t confirm whether a reforged mod stays on the side it came from.</li>
        <li>I found no official odds for a Vaal Infuser corrupting an item. Player estimates say the risk grows with each extra bit of quality.</li>
        <li>The names of the Forgemark metals come from poe2db, and their level limits from player guides.</li>
      </ul>
    </>
  );
}
