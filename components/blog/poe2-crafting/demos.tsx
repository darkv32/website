'use client';

import dynamic from 'next/dynamic';

/* Every post page shares one bundle, so these are split out: they still arrive in the page's HTML, but only the post that shows them downloads their code and data. */

export const Anatomy = dynamic(() => import('./basics-demos').then((m) => m.Anatomy));
export const CraftingBench = dynamic(() => import('./basics-demos').then((m) => m.CraftingBench));
export const PoolExplorer = dynamic(() => import('./basics-demos').then((m) => m.PoolExplorer));

export const BoneLoop = dynamic(() => import('./better-odds-demos').then((m) => m.BoneLoop));
export const ForgeDemo = dynamic(() => import('./better-odds-demos').then((m) => m.ForgeDemo));
export const FullBench = dynamic(() => import('./better-odds-demos').then((m) => m.FullBench));
export const Odds = dynamic(() => import('./better-odds-demos').then((m) => m.Odds));

export const CraftReplay = dynamic(() => import('./endgame-demos').then((m) => m.CraftReplay));
export const CraftRuns = dynamic(() => import('./endgame-demos').then((m) => m.CraftRuns));
export const PlanExplorer = dynamic(() => import('./endgame-demos').then((m) => m.PlanExplorer));
