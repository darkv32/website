import Link from 'next/link';
import type { Heading } from '@/lib/headings';
import { BaseChecklist } from './base-checklist';
import { CraftReplay, CraftRuns, PlanExplorer } from './demos';
import { H2, Out } from './prose';
import { CRAFTS, PLANS } from './plans';
import { StepCards } from './step-cards';
import { CheapTable, CostTable, FixTable, GoalTable, LockTable, SideTable } from './tables';

/** The contents list for this post: short names, in the order the sections appear. */
export const POE2_ENDGAME_HEADINGS: Heading[] = [
  { id: 'the-short-answer', text: 'The short answer', level: 2 },
  { id: 'start-with-the-goal', text: 'Start with the goal', level: 2 },
  { id: 'the-base', text: 'Pick a base', level: 2 },
  { id: 'what-to-lock', text: 'Choose what to lock', level: 2 },
  { id: 'the-steps', text: 'The steps, and why', level: 2 },
  { id: 'what-each-step-is-worth', text: 'What each step is worth', level: 2 },
  { id: 'how-long-it-takes', text: 'How long it takes', level: 2 },
  { id: 'the-cheap-version', text: 'The cheap version', level: 2 },
  { id: 'when-it-goes-wrong', text: 'When it goes wrong', level: 2 },
  { id: 'old-recipes', text: 'Old recipes to skip', level: 2 },
  { id: 'sources', text: 'How I worked this out', level: 2 },
];

/** The third Path of Exile 2 crafting post: which order to do things in on an item worth keeping. The page around it (hero, contents, author) comes from BlogArticle. */
export function Poe2EndgamePost() {
  return (
    <>
      <p>
        The <Link href="/blog/path-of-exile-2-crafting">first post</Link> covered the basics and <Link href="/blog/path-of-exile-2-crafting-better-odds">the second</Link> covered what each tool does. This one is about which to use when, on an item you plan to keep.
      </p>
      <p>
        I simulate crafts here to find out which crafting steps matter, and why. It covers patch 1.0.1, with prices from 28 December 2026.
      </p>

      <H2 id="the-short-answer">The short answer</H2>
      <p>Different items need different mods, but the good crafts mostly follow the same order:</p>
      <ol>
        <li>Get a base with your hardest mod on it, and <b>lock</b> that mod with a Fracturing Orb.</li>
        <li><b>Strip</b> the item down to the locked mod and one other, with Orbs of Annulment.</li>
        <li>Use plain <b>Chaos Orbs</b> until the other one is your second key mod.</li>
        <li><b>Fill</b> the slots with Greater Exalted Orbs and side omens, but leave one open.</li>
        <li>Use a <b>bone</b> on the last slot.</li>
        <li><i>Optional:</i> use removal omens to <b>repair</b> it. This is for near-perfect items and weapons.</li>
        <li><b>Finish</b> with quality, runes and Divine Orbs.</li>
      </ol>
      <p>Here’s one simulated craft going through those steps:</p>
      <CraftReplay />
      <p>
        If you only want an upgrade for now, skip all of that and use <a href="#the-cheap-version">the cheap version</a>.
      </p>

      <H2 id="start-with-the-goal">Start with the goal</H2>
      <p>How good the item has to be changes the price far more than anything you do while crafting it. Decide that first:</p>
      <GoalTable />
      <p>I simulated every type of gear with good enough odds, always aiming for all six mods:</p>
      <CostTable />
      <p>
        Then write down the six mods you want, three prefixes and three suffixes, and check the price of a finished one. <b>Mark the two that are hardest to get.</b> The whole plan is built around those two.
      </p>

      <H2 id="the-base">Pick a base</H2>
      <p>Check these four things before you buy one:</p>
      <BaseChecklist />

      <H2 id="what-to-lock">Choose what to lock</H2>
      <p>
        You’ll remove a lot of mods along the way, and a locked one can’t be removed. So lock the mod that would cost the most to get back. Ask two things about each mod: how rare is it, and can anything give it to me for certain? The best lock is rare, and nothing can give it to you.
      </p>
      <LockTable />
      <p>
        The last column is for good items. If your two key mods are about as rare as each other, either lock is fine. For gear I couldn’t simulate, lock the rarest mod you need that nothing can give you. On a physical weapon that’s % physical damage.
      </p>

      <H2 id="the-steps">The steps, and why</H2>
      <p>The costs compare each choice with the best plan I found, over all {CRAFTS.length} crafts I simulated: {PLANS.length} types of gear, each as a good item and a near-perfect one.</p>
      <StepCards />
      <h3>Prefixes or suffixes first?</h3>
      <p>
        Neither. Once you have your two key mods, <b>stay flexible</b> and keep any good mod that lands, whichever side it’s on. Forcing yourself to finish one side before the other only makes the craft cost more:
      </p>
      <SideTable />
      <p>
        If you’re not sure which side to fill next, go for the <b>suffixes</b>. It costs almost nothing extra on most items, even when both key mods are on the same side.
      </p>

      <H2 id="what-each-step-is-worth">What each step is worth</H2>
      <p>Pick an item and see what the craft costs, and what happens to that if you change one step.</p>
      <PlanExplorer />
      <p>
        Switch between “Good” and “Near perfect” and watch the last bar. Removal omens are what expensive crafts are known for, but most good items can do without them, because plenty of mods will do and another cheap orb will find one. That adds about 5% to a typical good item, and about half as much again at worst. On a near-perfect item almost nothing will do, so protecting what you have is worth the price. Daggers are the exception. They need removal omens either way, because their good suffixes are so rare.
      </p>

      <H2 id="how-long-it-takes">How long it takes</H2>
      <p>The same plan, played out with the real odds. It starts on the item you picked above, and you can swap in the mods you want. Run some crafts to see how lucky you’d have to be, or click a stage to see the odds in it:</p>
      <CraftRuns />
      <p>
        On almost every item, more than nine in ten moves go on rolling the second key mod. They’re cheap, so what they mostly cost you is time. The other four mods take far fewer moves, but each of those usually costs over ten times as much.
      </p>

      <H2 id="the-cheap-version">The cheap version</H2>
      <p>For an upgrade that you’ll replace later, go through once and take what you get:</p>
      <ol>
        <li>Buy a blue base with the mod you care about most.</li>
        <li>Use a Greater Essence for a second good mod.</li>
        <li>Fill it with Greater Exalted Orbs.</li>
        <li><i>Optional:</i> use a bone for one of the slots, if you want a mod that only bones can give.</li>
        <li><i>Optional:</i> replace the worst mods with Forgemarks.</li>
      </ol>
      <p>Here’s how many of the six mods turned out useful on average, over 10,000 tries each:</p>
      <CheapTable />
      <p>
        The base, the Greater orbs and the essence do all the work, and none of them cost much. Using the bone first or last made no difference here, because you aren’t going back to fix anything.
      </p>

      <H2 id="when-it-goes-wrong">When it goes wrong</H2>
      <p>It will, so it helps to know what each problem costs before you use the next orb.</p>
      <FixTable />
      <p>
        This is the other reason to use the bone last. On the near-perfect amulet, recovering from a bad bone costs about 40 Divine on average. If the bone is already used and the bad prefix came from an ordinary orb, it’s about 300 to 360.
      </p>

      <H2 id="old-recipes">Old recipes to skip</H2>
      <p>Some guides with a December date still use things that no longer work. If you see any of these, find a newer one:</p>
      <ul>
        <li><b>A bone to get a 1 in 3 lock.</b> Since 1.0, desecrated mods don’t count towards the four a Fracturing Orb needs.</li>
        <li><b>Homogenising omens.</b> They stopped dropping in 0.4 and aren’t traded in the current league.</li>
        <li><b>The Recombinator.</b> It was disabled in 0.5.</li>
        <li><b>Essence of the Breach as a temporary boost.</b> Since 1.0 its mod is locked, so it takes that slot for good, and you can’t use a Fracturing Orb as well.</li>
      </ul>

      <H2 id="sources">How I worked this out</H2>
      <p>
        The rules are from the <Out href="https://pathofexile2.com/community/post/683">1.0.0 patch notes</Out>, and the odds and <Out href="https://poe2db.tw/us/Economy_Currency">prices</Out> from poe2db.
      </p>
      <p>
        For the costs, a program looks for the cheapest next move in every situation, then repeats the search with one step changed. I also played every plan out on hundreds of random items, and the averages came out within 15% of the program’s.
      </p>
      <p>Keep in mind:</p>
      <ul>
        <li><b>Some gear isn’t here.</b> The exact odds aren’t published for every mod, so I left out gear where that could change the cost by more than 10%, or where the main mods have no odds at all. That’s shields, foci, belts, quivers and every weapon except daggers.</li>
        <li><b>These are only simulations, and they might be wrong.</b> I haven’t made these items in the game, and a few rules are my best guess, like how often a bone offers its special mods.</li>
        <li><b>Prices change every day.</b> Trust the order of the steps more than the totals.</li>
      </ul>
    </>
  );
}
