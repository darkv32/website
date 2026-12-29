import type { ReactNode } from 'react';
import { costRange, KINDS, sideCost, type CheapWay } from './plans';

function Table({ head, rows }: { head: string[]; rows: ReactNode[][] }) {
  return (
    <div className="overflow-x-auto">
      <table className="fence-table">
        <thead><tr>{head.map((h) => <th key={h}>{h}</th>)}</tr></thead>
        <tbody>
          {rows.map((row, i) => <tr key={i}>{row.map((cell, j) => <td key={j} data-label={head[j]}>{cell}</td>)}</tr>)}
        </tbody>
      </table>
    </div>
  );
}

export const PoolRules = () => (
  <Table
    head={['Rule', 'What it means', 'Example']}
    rows={[
      ['Item type', 'Each type of gear has its own list of mods', 'Boots can roll movement speed, and rings can’t'],
      ['Open slots', 'A mod needs an open slot on its own side', 'If all three suffixes are taken, only prefixes are left in the pool'],
      ['No doubles', 'An item can’t have two mods from the same family', 'Once it has fire resistance, fire resistance is out'],
      ['Item level', 'Each tier needs a minimum item level', 'An item level 40 pair of boots can never roll 30% movement speed'],
    ]}
  />
);

export const BasicOrbTable = () => (
  <Table
    head={['Orb', 'Use it on', 'What it does', 'Mods after']}
    rows={[
      ['Orb of Transmutation', 'White item', 'Turns it blue and adds one mod', '1'],
      ['Orb of Augmentation', 'Blue item', 'Adds the second mod', '2'],
      ['Regal Orb', 'Blue item', 'Turns it yellow, keeps its mods and adds one', '3'],
      ['Exalted Orb', 'Yellow item', 'Adds one more mod. Use up to three and it’s full', '4 to 6'],
    ]}
  />
);

export const RemoveTable = () => (
  <Table
    head={['Tool', 'What it does', 'Chance of losing a good mod', 'Omens that help']}
    rows={[
      ['Orb of Annulment', 'Removes one random mod', '5 in 6', 'Sinistral or Dextral Annulment picks the side: 2 in 3'],
      ['Chaos Orb', 'Removes one random mod, then adds a random one', '5 in 6', 'Sinistral or Dextral Erasure picks the side: 2 in 3. Whittling takes the mod with the lowest modifier level, which is often the bad one'],
      ['Perfect essence, corrupted essence or alloy', 'Removes one random mod from a yellow item, then adds the one written on it', '2 in 3 if the bad mod is on the same side as the new one. If not, you always lose a good one', 'Sinistral or Dextral Crystallisation picks the side, but only makes a difference if the new mod’s side has an open slot'],
    ]}
  />
);

export const BoneTable = () => (
  <Table
    head={['Bone', 'What to know']}
    rows={[
      ['Jawbone', 'For weapons and quivers'],
      ['Rib', 'For armour'],
      ['Collarbone', 'For amulets, rings and belts'],
      ['Cranium', 'For jewels'],
      ['Any Gnawed bone', 'Only works up to item level 64'],
      ['Any Ancient bone', 'Has a minimum modifier level of 40'],
      ['Every bone', 'You can add one desecrated mod to an item. If the item is full, a random mod is removed to make room, so desecrate while there’s still a slot open'],
    ]}
  />
);

export const MetalTable = () => (
  <Table
    head={['Use it on', 'Basic', 'Greater', 'Perfect']}
    rows={[
      ['Weapons and quivers', 'Crimson Iron', 'Sanguine Iron', 'Sovereign Iron'],
      ['Armour and belts', 'Scarlet Hide', 'Incurable Hide', 'Undying Hide'],
      ['Amulets and rings', 'Vermilion Gold', 'Auric Gold', 'Eternal Gold'],
      ['Limit', 'Only works up to item level 64', 'New mods are level 35 or higher', 'New mods are level 50 or higher'],
    ]}
  />
);

export const QualityTable = () => (
  <Table
    head={['Quality', 'Where it comes from', 'What to know']}
    rows={[
      ['Up to 20%', 'Whetstones, etchers, scraps and catalysts', 'The normal maximum for most items'],
      ['Up to 30%', 'Vaal Infusers', 'They add up to 10% on top, but only work once the item is at its maximum, and they can corrupt it'],
      ['Up to 30%', 'Exceptional bases', 'Rare white items that drop with more than 20% already on them'],
      ['Up to 40%', 'A Breach Ring, or an Essence of the Breach on a ring or amulet', 'These raise the item’s own maximum, so catalysts can go higher. A Refined Breach Ring goes up to 45%. The essence also replaces one of your mods and can’t be removed'],
    ]}
  />
);

export const MistakeTable = () => (
  <Table
    head={['Mistake', 'Why it costs you']}
    rows={[
      ['Carrying on after a bad start', 'A new white item is nearly free'],
      ['Spending Divine Orbs, Annulments or omens on something you’ll replace in five levels', 'They’re worth more traded'],
      ['Crafting on an item with too low an item level', 'The tier you want might not exist on it'],
      ['Buying an omen and forgetting to switch it on', 'It does nothing until you right-click it'],
      ['Not checking the price first', 'If the finished item costs less than the orbs, buy the item'],
    ]}
  />
);

export const OrbTable = () => (
  <Table
    head={['Currency', 'Use it on', 'What it does', 'Greater / Perfect']}
    rows={[
      ['Orb of Transmutation', 'White item', 'Turns it blue, adds 1 mod', '44 / 70'],
      ['Orb of Augmentation', 'Blue item', 'Adds 1 mod', '44 / 70'],
      ['Regal Orb', 'Blue item', 'Turns it yellow, adds 1 mod', '35 / 50'],
      ['Orb of Alchemy', 'White or blue item', 'Turns it yellow with 4 new mods', '–'],
      ['Exalted Orb', 'Yellow item', 'Adds 1 mod', '35 / 50'],
      ['Chaos Orb', 'Yellow item', 'Removes 1 random mod, adds 1', '35 / 50'],
      ['Orb of Annulment', 'Blue or yellow item', 'Removes 1 random mod', '–'],
      ['Divine Orb', 'Anything with mods', 'Rerolls the numbers inside each range', '–'],
      ['Fracturing Orb', 'Yellow item with 4+ mods that can be locked', 'Locks 1 random mod', '–'],
      ['Vaal Orb', 'Almost anything', 'Unpredictable change, then no more crafting', '–'],
      ['Orb of Chance', 'White item', 'Makes it unique or destroys it', '–'],
      ['Artificer’s Orb', 'Armour and most weapons', 'Adds a socket for a rune', '–'],
      ['Hinekora’s Lock', 'Any item', 'Shows you the result of the next currency before you use it', '–'],
      ['Mirror of Kalandra', 'Any wearable, non-unique', 'Makes a copy that can’t be changed', '–'],
    ]}
  />
);

export const OmenTable = () => (
  <Table
    head={['Omen', 'Goes with', 'What changes']}
    rows={[
      ['Sinistral / Dextral Exaltation', 'Exalted Orb', 'Adds a prefix / a suffix'],
      ['Greater Exaltation', 'Exalted Orb', 'Adds two mods'],
      ['Sinistral / Dextral Erasure', 'Chaos Orb', 'Removes a prefix / a suffix'],
      ['Whittling', 'Chaos Orb', 'Removes the mod with the lowest modifier level'],
      ['Sinistral / Dextral Annulment', 'Orb of Annulment', 'Removes a prefix / a suffix'],
      ['Light', 'Orb of Annulment', 'Removes only the desecrated mod'],
      ['Sinistral / Dextral Crystallisation', 'Perfect essences, corrupted essences, alloys', 'Removes a prefix / a suffix'],
      ['Sinistral / Dextral Necromancy', 'Abyssal bones', 'Adds a prefix / a suffix'],
      ['Abyssal Echoes', 'The Well of Souls', 'Rerolls your three choices once'],
      ['Blessed', 'Divine Orb', 'Rerolls only the implicit'],
    ]}
  />
);

/* ---------- the third post ---------- */

const from = (level: 'good' | 'top') => { const [low, high] = costRange(level); return `${low} to ${high} Divine`; };

export const GoalTable = () => (
  <Table
    head={['What you want', 'What to do', 'Simulated cost after the lock']}
    rows={[
      ['An upgrade for now', 'The cheap version, once or twice', '–'],
      ['A good item: six useful mods, not all top tier', 'The full plan. Only weapons need many removal omens', from('good')],
      ['A near-perfect item: six exact mods, near the top tier', 'The full plan, including removal omens', from('top')],
      ['Something lots of people make', 'Check the price first. It’s often cheaper to buy', '–'],
    ]}
  />
);

export const CostTable = () => (
  <Table
    head={['Item, with all six mods', 'Good', 'Near perfect']}
    rows={KINDS.map((k) => [k.name, ...(['good', 'top'] as const).map((level) => `${Math.round(k.of(level, (r) => r.average))} Divine`)])}
  />
);

const LOCKS: Record<string, [lock: string, then: string]> = {
  Amulet: ['+3 to your type of skill', 'Spirit'],
  Ring: ['Your best % damage', 'Chaos resistance'],
  Helmet: ['Top chaos resistance, or crit chance if you want its best tier', 'The other one'],
  'Body armour': ['Spirit', 'Chaos resistance'],
  Gloves: ['+2 to your type of skill', 'Attack speed'],
  Boots: ['A top resistance', 'Movement speed. An Essence of Hysteria gives 30%'],
  Buckler: ['All maximum resistances', 'Block chance'],
  Dagger: ['% physical damage', 'Flat physical damage'],
};

export const LockTable = () => (
  <Table
    head={['Item', 'Lock', 'Then roll', 'Cost if you lock the other one']}
    rows={KINDS.map((k) => {
      const times = k.of('good', (r) => r.changes.otherLock!);
      return [k.name, ...LOCKS[k.name], times < 1.1 ? 'About the same' : `${times.toFixed(1)}×`];
    })}
  />
);

const sideRow = (name: string, side: 'prefixes' | 'suffixes') => { const { average, worst } = sideCost(side); return [name, `${average} Divine`, `${worst} Divine`]; };

export const SideTable = () => (
  <Table
    head={['If a craft should cost 100 Divine', 'Usually costs', 'On the worst item']}
    rows={[['Stay flexible', '100 Divine', '100 Divine'], sideRow('Always finish the suffixes first', 'suffixes'), sideRow('Always finish the prefixes first', 'prefixes')]}
  />
);

const WAYS: Array<[CheapWay, string]> = [['alchemy', 'Orb of Alchemy, two Exalted Orbs'], ['plain', 'Blue base, plain orbs'], ['greater', 'Blue base, Greater orbs'], ['essence', 'And a Greater Essence'], ['boneLast', 'And a bone']];

export const CheapTable = () => (
  <Table
    head={['Item', ...WAYS.map(([, name]) => name)]}
    rows={KINDS.map((k) => [k.name, ...WAYS.map(([way]) => k.of('good', (r) => r.cheap![way]!).toFixed(1))])}
  />
);

export const FixTable = () => (
  <Table
    head={['Problem', 'What to do', 'Why']}
    rows={[
      ['The wrong mod got locked', 'Sell it or start again with a new base', 'An item can only have one mod locked by a Fracturing Orb, and it can’t be undone'],
      ['Junk landed and there are still slots open', 'Orb of Annulment, or a Greater Chaos Orb', 'You don’t have much to lose yet, so the cheap tools are enough'],
      ['The bone gave you nothing good', 'On a near-perfect item, Omen of Light with an Annulment, then another bone: about 20 to 24 Divine a try. On cheaper boots, a plain Annulment', 'Light can’t touch your other mods, but it costs more than some items are worth'],
      ['One bad mod, and it has the lowest modifier level', 'Omen of Whittling with a Greater Chaos Orb: about 4.5 Divine', 'It takes exactly that mod. Hold the orb over the item first and check which one lights up'],
      ['One bad mod, and it isn’t the lowest', 'Omen of Sinistral or Dextral Annulment, then fill the slot again: about 5 to 6 Divine', 'It keeps the other side safe, but can still take a good mod from the same side'],
      ['The next try costs more than the upgrade is worth', 'Stop and wear it', 'The last mod is always the most expensive'],
    ]}
  />
);
