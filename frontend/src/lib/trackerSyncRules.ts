import type { CompletionMap } from "@/lib/trackerSync";
import type { ProgressItem } from "@/types/data";

export type TrackerTab =
  | "all"
  | "checklist_100"
  | "trophies"
  | "story_missions"
  | "side_quests"
  | "banks"
  | "collectibles";

export const TRACKER_TAB_ORDER: readonly TrackerTab[] = [
  "all",
  "checklist_100",
  "trophies",
  "story_missions",
  "side_quests",
  "banks",
  "collectibles",
];

/** Derived meta-trophies that unlock strictly from completing all underlying items. */
export const META_PLATINUM_TROPHY_ID = 1;
export const META_100_TROPHY_ID = 2;
export const HONEST_ABE_ITEM_ID = 165;

const STRANGERS_FREAKS_TROPHY_ID = 6;
const MAIN_STORY_100_ID = 56;
const OPTIONAL_TASKS_100_ID = 57;
const SMALL_BANKS_100_ID = 58;
const LARGE_VAULTS_TROPHY_ID = 9;
const CARD_SETS_100_ID = 7;
const MEDITATION_100_ID = 15;
const TREASURE_SETS_100_ID = 41;
const STUNTS_100_ID = 4;

/**
 * Parents that must strictly auto-unlock from child items (meta-trophies or "N of M" subsets
 * where clicking the parent directly cannot know which specific subset was completed in-game).
 */
export const STRICT_AUTO_ONLY_PARENT_IDS: ReadonlySet<number> = new Set([
  META_PLATINUM_TROPHY_ID,
  META_100_TROPHY_ID,
  STRANGERS_FREAKS_TROPHY_ID,
  CARD_SETS_100_ID,
  TREASURE_SETS_100_ID,
]);

/** Return true if clicking this item directly is locked until underlying sub-items qualify. */
export function isStrictAutoOnlyParent(itemId: number): boolean {
  return STRICT_AUTO_ONLY_PARENT_IDS.has(itemId);
}

/** Threshold overrides when parent completion does not require 100% of listed sub-items. */
const PARENT_THRESHOLD_OVERRIDES: Readonly<Record<number, number>> = {
  [CARD_SETS_100_ID]: 15, // 15 / 18 card sets required for 100%
  [TREASURE_SETS_100_ID]: 5, // 5 / 7 treasure sets required for 100%
};

/** Bidirectional 1:1 links between individual story mission IDs and single-mission trophies. */
const SINGLE_MISSION_TROPHY_PAIRS: readonly [number, number][] = [
  [74, 29], // Gone Fishing -> Just Like Paradise
  [103, 34], // Breakfast Run -> Trust
  [132, 35], // The Cartel Heist -> Break the Bank
  [149, 36], // Child's Play -> Family Matters
  [150, 37], // Headliners -> DWNFALL
  [155, 38], // VCIA Takedown -> Hi-Jacked
  [162, 39], // Operation Savage Glory -> Snow Storm
];

export interface TrackerGroupRule {
  parentId: number;
  childIds: number[];
  requiredCount: number;
}

export interface TrackerSyncGraph {
  itemsById: Map<number, ProgressItem>;
  checklist100Items: ProgressItem[];
  concrete100Items: ProgressItem[];
  trophyItems: ProgressItem[];
  nonPlatinumTrophyItems: ProgressItem[];
  actionableItems: ProgressItem[];
  storyMandatoryItems: ProgressItem[];
  sideQuestItems: ProgressItem[];
  banksItems: ProgressItem[];
  largeVaultItems: ProgressItem[];
  cardSetItems: ProgressItem[];
  meditationSpotItems: ProgressItem[];
  treasureSetItems: ProgressItem[];
  stuntItems: ProgressItem[];
  sfQuestlinesByGiver: Map<string, number[]>;
  groupRulesByParentId: Map<number, TrackerGroupRule>;
  partnerById: Map<number, number>;
  chapterByTrophyId: Map<number, number>;
  storyMandatoryIndexById: Map<number, number>;
}

/** Return true if item represents a single concrete actionable objective (279 deduplicated total). */
export function isActionableTrackerItem(item: ProgressItem): boolean {
  return (
    !item.is_summary_row &&
    (item.category !== "story_missions" ||
      item.is_mandatory_91 === true ||
      item.id === HONEST_ABE_ITEM_ID)
  );
}

/** Return sort priority placing Honest Abe at the very end of Side Quests & Activities. */
export function getTrackerDisplaySortOrder(item: ProgressItem): number {
  if (item.id === HONEST_ABE_ITEM_ID) {
    return 229.5;
  }
  return item.sort_order;
}

/** Build deterministic parent/child lookup structures dynamically from tracker items. */
export function buildTrackerSyncGraph(items: ProgressItem[]): TrackerSyncGraph {
  const itemsById = new Map<number, ProgressItem>();
  const parentChildrenMap = new Map<number, number[]>();
  const chapterTrophyChildrenMap = new Map<number, number[]>();
  const sfQuestlinesByGiver = new Map<string, number[]>();

  const checklist100Items: ProgressItem[] = [];
  const trophyItems: ProgressItem[] = [];
  const actionableItems: ProgressItem[] = [];
  const storyMandatoryItems: ProgressItem[] = [];
  const sideQuestItems: ProgressItem[] = [];
  const banksItems: ProgressItem[] = [];
  const largeVaultItems: ProgressItem[] = [];
  const cardSetItems: ProgressItem[] = [];
  const meditationSpotItems: ProgressItem[] = [];
  const treasureSetItems: ProgressItem[] = [];
  const stuntItems: ProgressItem[] = [];
  const chapterByTrophyId = new Map<number, number>();

  for (const item of items) {
    itemsById.set(item.id, item);

    if (item.category === "trophies_checklist" && item.required_for_100) {
      checklist100Items.push(item);
    }
    if (item.category === "trophies_checklist" && item.required_for_platinum) {
      trophyItems.push(item);
    }
    if (isActionableTrackerItem(item)) {
      actionableItems.push(item);
    }
    if (item.category === "story_missions" && item.is_mandatory_91) {
      storyMandatoryItems.push(item);
      if (item.chapter_trophy_id !== null && item.chapter_number !== null) {
        chapterByTrophyId.set(item.chapter_trophy_id, item.chapter_number);
      }
    }
    if (item.category === "side_quests" || item.id === HONEST_ABE_ITEM_ID) {
      sideQuestItems.push(item);
      if (item.subcategory === "Strangers & Freaks" && item.quest_giver && item.time_sensitive_note !== "Optional") {
        const list = sfQuestlinesByGiver.get(item.quest_giver) ?? [];
        list.push(item.id);
        sfQuestlinesByGiver.set(item.quest_giver, list);
      }
    }
    if (item.category === "banks") {
      banksItems.push(item);
      if (item.subcategory === "Large Bank Vault") {
        largeVaultItems.push(item);
      }
    }
    if (item.category === "collectibles") {
      if (item.subcategory === "Collectible Card Set") {
        cardSetItems.push(item);
      } else if (item.subcategory === "Meditation Spot") {
        meditationSpotItems.push(item);
      } else if (item.subcategory === "Kenton's Treasure Set") {
        treasureSetItems.push(item);
      } else if (item.subcategory === "Stunts") {
        stuntItems.push(item);
      }
    }

    if (item.parent_100_id !== null) {
      const children = parentChildrenMap.get(item.parent_100_id) ?? [];
      children.push(item.id);
      parentChildrenMap.set(item.parent_100_id, children);
    }

    if (item.chapter_trophy_id !== null && item.chapter_trophy_id !== STRANGERS_FREAKS_TROPHY_ID) {
      const children = chapterTrophyChildrenMap.get(item.chapter_trophy_id) ?? [];
      children.push(item.id);
      chapterTrophyChildrenMap.set(item.chapter_trophy_id, children);
    }
  }

  const groupRulesByParentId = new Map<number, TrackerGroupRule>();
  for (const [parentId, childIds] of parentChildrenMap.entries()) {
    groupRulesByParentId.set(parentId, {
      parentId,
      childIds,
      requiredCount: PARENT_THRESHOLD_OVERRIDES[parentId] ?? childIds.length,
    });
  }
  for (const [trophyId, childIds] of chapterTrophyChildrenMap.entries()) {
    if (!groupRulesByParentId.has(trophyId)) {
      groupRulesByParentId.set(trophyId, {
        parentId: trophyId,
        childIds,
        requiredCount: PARENT_THRESHOLD_OVERRIDES[trophyId] ?? childIds.length,
      });
    }
  }

  const partnerById = new Map<number, number>();
  for (const [missionId, trophyId] of SINGLE_MISSION_TROPHY_PAIRS) {
    partnerById.set(missionId, trophyId);
    partnerById.set(trophyId, missionId);
  }

  storyMandatoryItems.sort((a, b) => a.sort_order - b.sort_order || a.id - b.id);
  const storyMandatoryIndexById = new Map<number, number>();
  storyMandatoryItems.forEach((mission, idx) => {
    storyMandatoryIndexById.set(mission.id, idx + 1);
  });

  return {
    itemsById,
    checklist100Items,
    concrete100Items: checklist100Items.filter((item) => item.id !== META_100_TROPHY_ID),
    trophyItems,
    nonPlatinumTrophyItems: trophyItems.filter((item) => item.id !== META_PLATINUM_TROPHY_ID),
    actionableItems,
    storyMandatoryItems,
    sideQuestItems,
    banksItems,
    largeVaultItems,
    cardSetItems,
    meditationSpotItems,
    treasureSetItems,
    stuntItems,
    sfQuestlinesByGiver,
    groupRulesByParentId,
    partnerById,
    chapterByTrophyId,
    storyMandatoryIndexById,
  };
}

/** Return true if a tracker item matches the active category tab. */
export function matchesTrackerTab(item: ProgressItem, tab: TrackerTab): boolean {
  switch (tab) {
    case "all":
      return isActionableTrackerItem(item);
    case "checklist_100":
      return item.category === "trophies_checklist" && item.required_for_100;
    case "trophies":
      return item.category === "trophies_checklist" && item.required_for_platinum;
    case "story_missions":
      return item.category === "story_missions" && item.is_mandatory_91 === true;
    case "side_quests":
      return item.category === "side_quests" || item.id === HONEST_ABE_ITEM_ID;
    case "banks":
    case "collectibles":
      return item.category === tab;
  }
}

/** Parse the leading integer weight from strings like "50%" or "2% (1%+1%)". */
export function parse100Weight(weightNote: string | null): number {
  if (!weightNote) {
    return 0;
  }
  const match = /^(\d+(?:\.\d+)?)%/.exec(weightNote.trim());
  return match ? Number.parseFloat(match[1]) : 0;
}

/** Count completed Strangers & Freaks questlines (all mandatory tasks of a giver done). */
export function countCompletedSfQuestlines(
  completedSet: Set<number>,
  graph: TrackerSyncGraph,
): number {
  let done = 0;
  for (const taskIds of graph.sfQuestlinesByGiver.values()) {
    if (taskIds.length > 0 && taskIds.every((id) => completedSet.has(id))) {
      done += 1;
    }
  }
  return done;
}

const CHAPTER_TROPHY_SEQUENCE: readonly { chapter: number; trophyId: number }[] = [
  { chapter: 1, trophyId: 30 },
  { chapter: 2, trophyId: 31 },
  { chapter: 3, trophyId: 32 },
  { chapter: 4, trophyId: 33 },
  { chapter: 5, trophyId: 3 },
];

export interface ToggleSyncResult {
  nextMap: CompletionMap;
  addedAutoIds: number[];
  willCheck: boolean;
}

function addAutoId(id: number, nextMap: CompletionMap): void {
  if (!(id in nextMap)) {
    nextMap[id] = "auto";
  }
}

function removeAutoId(id: number, nextMap: CompletionMap): void {
  if (nextMap[id] === "auto") {
    delete nextMap[id];
  }
}

function applyPairAddAuto(id: number, nextMap: CompletionMap, graph: TrackerSyncGraph): void {
  const partnerId = graph.partnerById.get(id);
  if (partnerId !== undefined) {
    addAutoId(partnerId, nextMap);
  }
}

/** Reconcile parent and meta trophies upward from underlying checked items (safe on load/import). */
export function reconcileDerivedUpwardMap(
  currentMap: CompletionMap,
  graph: TrackerSyncGraph,
): CompletionMap {
  const nextMap: CompletionMap = { ...currentMap };

  for (const [missionId, trophyId] of SINGLE_MISSION_TROPHY_PAIRS) {
    if (missionId in nextMap) {
      addAutoId(trophyId, nextMap);
    } else if (trophyId in nextMap) {
      addAutoId(missionId, nextMap);
    }
  }

  for (const rule of graph.groupRulesByParentId.values()) {
    const doneCount = rule.childIds.filter((id) => id in nextMap).length;
    if (doneCount >= rule.requiredCount) {
      addAutoId(rule.parentId, nextMap);
    }
  }

  const nextSet = new Set(Object.keys(nextMap).map((key) => Number(key)));
  if (countCompletedSfQuestlines(nextSet, graph) >= 8) {
    addAutoId(STRANGERS_FREAKS_TROPHY_ID, nextMap);
  }

  if (
    graph.concrete100Items.length > 0 &&
    graph.concrete100Items.every((item) => item.id in nextMap)
  ) {
    addAutoId(META_100_TROPHY_ID, nextMap);
  }

  if (
    graph.nonPlatinumTrophyItems.length > 0 &&
    graph.nonPlatinumTrophyItems.every((item) => item.id in nextMap)
  ) {
    addAutoId(META_PLATINUM_TROPHY_ID, nextMap);
  }

  return nextMap;
}

/** Extract sorted numeric IDs from a CompletionMap. */
export function completionMapToIds(completionMap: CompletionMap): number[] {
  return Object.keys(completionMap)
    .map((key) => Number(key))
    .filter((id) => Number.isInteger(id) && id > 0)
    .sort((a, b) => a - b);
}

/** Reconcile parent and meta trophies upward from underlying checked items (safe on load/import). */
export function reconcileDerivedUpward(ids: Iterable<number>, graph: TrackerSyncGraph): number[] {
  const map: CompletionMap = {};
  for (const id of ids) {
    map[id] = "manual";
  }
  return completionMapToIds(reconcileDerivedUpwardMap(map, graph));
}

function reconcileStrictBottomUp(nextMap: CompletionMap, graph: TrackerSyncGraph): void {
  // Verify linear Chapter 1..5 completeness sequentially so later chapter trophies stay consistent.
  let allPriorChaptersDone = true;
  for (const { trophyId } of CHAPTER_TROPHY_SEQUENCE) {
    const rule = graph.groupRulesByParentId.get(trophyId);
    const chapterDone =
      rule !== undefined &&
      allPriorChaptersDone &&
      rule.childIds.filter((id) => id in nextMap).length >= rule.requiredCount;
    if (chapterDone) {
      addAutoId(trophyId, nextMap);
    } else {
      allPriorChaptersDone = false;
      delete nextMap[trophyId];
    }
  }

  for (const rule of graph.groupRulesByParentId.values()) {
    if (graph.chapterByTrophyId.has(rule.parentId)) {
      continue;
    }
    const doneCount = rule.childIds.filter((id) => id in nextMap).length;
    if (doneCount >= rule.requiredCount) {
      addAutoId(rule.parentId, nextMap);
    } else {
      delete nextMap[rule.parentId];
    }
  }

  const currentSet = new Set(completionMapToIds(nextMap));
  if (countCompletedSfQuestlines(currentSet, graph) >= 8) {
    addAutoId(STRANGERS_FREAKS_TROPHY_ID, nextMap);
  } else {
    delete nextMap[STRANGERS_FREAKS_TROPHY_ID];
  }

  if (
    graph.concrete100Items.length > 0 &&
    graph.concrete100Items.every((item) => item.id in nextMap)
  ) {
    addAutoId(META_100_TROPHY_ID, nextMap);
  } else {
    delete nextMap[META_100_TROPHY_ID];
  }

  if (
    graph.nonPlatinumTrophyItems.length > 0 &&
    graph.nonPlatinumTrophyItems.every((item) => item.id in nextMap)
  ) {
    addAutoId(META_PLATINUM_TROPHY_ID, nextMap);
  } else {
    delete nextMap[META_PLATINUM_TROPHY_ID];
  }
}

/**
 * Compute next manual/auto CompletionMap and exact list of newly added auto-synced IDs
 * without mutating the input map.
 */
export function computeToggleWithSources(
  currentMap: CompletionMap,
  toggledId: number,
  graph: TrackerSyncGraph,
): ToggleSyncResult {
  if (isStrictAutoOnlyParent(toggledId)) {
    return { nextMap: currentMap, addedAutoIds: [], willCheck: toggledId in currentMap };
  }

  const nextMap: CompletionMap = { ...currentMap };
  const willCheck = !(toggledId in nextMap);
  const toggledChapter = graph.chapterByTrophyId.get(toggledId);
  const directMandatoryIdx = graph.storyMandatoryIndexById.get(toggledId);
  const pairedId = graph.partnerById.get(toggledId);
  const pairedMandatoryIdx =
    pairedId !== undefined ? graph.storyMandatoryIndexById.get(pairedId) : undefined;
  const missionCascadeIdx = directMandatoryIdx ?? pairedMandatoryIdx;

  if (willCheck) {
    nextMap[toggledId] = "manual";
    applyPairAddAuto(toggledId, nextMap, graph);

    if (toggledChapter !== undefined) {
      for (const mission of graph.storyMandatoryItems) {
        if (mission.chapter_number !== null && mission.chapter_number <= toggledChapter) {
          addAutoId(mission.id, nextMap);
          applyPairAddAuto(mission.id, nextMap, graph);
        }
      }
    } else if (missionCascadeIdx !== undefined) {
      for (let i = 0; i <= missionCascadeIdx - 1; i += 1) {
        const m = graph.storyMandatoryItems[i];
        addAutoId(m.id, nextMap);
        applyPairAddAuto(m.id, nextMap, graph);
      }
    } else {
      const groupRule = graph.groupRulesByParentId.get(toggledId);
      if (groupRule) {
        let doneCount = groupRule.childIds.filter((id) => id in nextMap).length;
        for (const childId of groupRule.childIds) {
          if (doneCount >= groupRule.requiredCount) {
            break;
          }
          if (!(childId in nextMap)) {
            addAutoId(childId, nextMap);
            applyPairAddAuto(childId, nextMap, graph);
            doneCount += 1;
          }
        }
      }
    }
  } else {
    delete nextMap[toggledId];
    if (pairedId !== undefined) {
      delete nextMap[pairedId];
    }

    if (toggledChapter !== undefined) {
      // Step A: Find highest preceding chapter trophy explicitly marked 'manual' so its manual
      // milestone is preserved, then purge all cascaded 'auto' descendants across chapters 1..N (and >= N).
      let protectedChapterFloor = 0;
      for (const { chapter, trophyId } of CHAPTER_TROPHY_SEQUENCE) {
        if (chapter < toggledChapter && nextMap[trophyId] === "manual") {
          protectedChapterFloor = chapter;
        }
      }

      for (const { chapter, trophyId } of CHAPTER_TROPHY_SEQUENCE) {
        if (chapter >= toggledChapter) {
          delete nextMap[trophyId];
        } else if (chapter > protectedChapterFloor) {
          removeAutoId(trophyId, nextMap);
        }
      }

      for (const mission of graph.storyMandatoryItems) {
        if (mission.chapter_number !== null && mission.chapter_number > protectedChapterFloor) {
          removeAutoId(mission.id, nextMap);
          const mPartner = graph.partnerById.get(mission.id);
          if (mPartner !== undefined) {
            removeAutoId(mPartner, nextMap);
          }
        }
      }

      // Remove linked summary items if they were auto-synced.
      removeAutoId(MAIN_STORY_100_ID, nextMap);
      removeAutoId(META_100_TROPHY_ID, nextMap);
      removeAutoId(META_PLATINUM_TROPHY_ID, nextMap);

      // Consistency fallback: if all missions of toggledChapter were marked manual, clear them
      // so the explicitly unchecked chapter trophy cannot snap back on in Step B.
      const chapterRule = graph.groupRulesByParentId.get(toggledId);
      if (chapterRule && chapterRule.childIds.every((id) => id in nextMap)) {
        for (const childId of chapterRule.childIds) {
          delete nextMap[childId];
          const cPartner = graph.partnerById.get(childId);
          if (cPartner !== undefined) {
            delete nextMap[cPartner];
          }
        }
      }
    } else if (missionCascadeIdx !== undefined) {
      for (let i = missionCascadeIdx - 1; i < graph.storyMandatoryItems.length; i += 1) {
        const m = graph.storyMandatoryItems[i];
        if (m.id === toggledId || m.id === pairedId) {
          delete nextMap[m.id];
          const mPartner = graph.partnerById.get(m.id);
          if (mPartner !== undefined) {
            delete nextMap[mPartner];
          }
          continue;
        }
        removeAutoId(m.id, nextMap);
        const mPartner = graph.partnerById.get(m.id);
        if (mPartner !== undefined) {
          removeAutoId(mPartner, nextMap);
        }
      }
      removeAutoId(MAIN_STORY_100_ID, nextMap);
      removeAutoId(META_100_TROPHY_ID, nextMap);
      removeAutoId(META_PLATINUM_TROPHY_ID, nextMap);
    } else {
      const groupRule = graph.groupRulesByParentId.get(toggledId);
      if (groupRule) {
        for (const childId of groupRule.childIds) {
          removeAutoId(childId, nextMap);
          const cPartner = graph.partnerById.get(childId);
          if (cPartner !== undefined) {
            removeAutoId(cPartner, nextMap);
          }
        }
        if (toggledId === MAIN_STORY_100_ID) {
          for (const { trophyId } of CHAPTER_TROPHY_SEQUENCE) {
            removeAutoId(trophyId, nextMap);
          }
        }
        if (toggledId === SMALL_BANKS_100_ID) {
          removeAutoId(LARGE_VAULTS_TROPHY_ID, nextMap);
        }
        removeAutoId(META_100_TROPHY_ID, nextMap);
        removeAutoId(META_PLATINUM_TROPHY_ID, nextMap);

        if (groupRule.childIds.filter((id) => id in nextMap).length >= groupRule.requiredCount) {
          for (const childId of groupRule.childIds) {
            delete nextMap[childId];
            const cPartner = graph.partnerById.get(childId);
            if (cPartner !== undefined) {
              delete nextMap[cPartner];
            }
          }
        }
      }
    }
  }

  // Step B: Reconcile bottom-up consistency without re-adding purged 'auto' descendants.
  reconcileStrictBottomUp(nextMap, graph);

  const addedAutoIds = willCheck
    ? completionMapToIds(nextMap).filter((id) => id !== toggledId && !(id in currentMap))
    : [];

  return { nextMap, addedAutoIds, willCheck };
}

/** Toggle a single item and propagate bidirectional & linear story cross-tab sync cleanly. */
export function toggleItemWithSync(
  completedIds: number[],
  toggledId: number,
  graph: TrackerSyncGraph,
): number[] {
  const map: CompletionMap = {};
  for (const id of completedIds) {
    map[id] = "manual";
  }
  const { nextMap } = computeToggleWithSources(map, toggledId, graph);
  return completionMapToIds(nextMap);
}

export interface SubProgressInfo {
  done: number;
  total: number;
  kind:
    | "storyMandatory"
    | "banksAll"
    | "largeVaults"
    | "cardSets"
    | "meditationSpots"
    | "treasureSets"
    | "stuntCategories"
    | "sfQuestlines"
    | "optionalTasks"
    | "linkedSingle"
    | "chapterMissions"
    | "platinumMeta"
    | "req100Meta";
  target?: number;
  sessionsDone?: number;
  sessionsTotal?: number;
  chapterNum?: number;
}

/** Return live child completion metadata for parent checklist or trophy cards. */
export function getItemSubProgress(
  itemId: number,
  completedSet: Set<number>,
  graph: TrackerSyncGraph,
): SubProgressInfo | null {
  if (itemId === META_PLATINUM_TROPHY_ID) {
    return {
      kind: "platinumMeta",
      done: graph.nonPlatinumTrophyItems.filter((item) => completedSet.has(item.id)).length,
      total: graph.nonPlatinumTrophyItems.length,
    };
  }
  if (itemId === META_100_TROPHY_ID) {
    return {
      kind: "req100Meta",
      done: graph.concrete100Items.filter((item) => completedSet.has(item.id)).length,
      total: graph.concrete100Items.length,
    };
  }
  if (itemId === MAIN_STORY_100_ID) {
    return {
      kind: "storyMandatory",
      done: graph.storyMandatoryItems.filter((item) => completedSet.has(item.id)).length,
      total: graph.storyMandatoryItems.length,
    };
  }
  if (itemId === SMALL_BANKS_100_ID) {
    return {
      kind: "banksAll",
      done: graph.banksItems.filter((item) => completedSet.has(item.id)).length,
      total: graph.banksItems.length,
    };
  }
  if (itemId === LARGE_VAULTS_TROPHY_ID) {
    return {
      kind: "largeVaults",
      done: graph.largeVaultItems.filter((item) => completedSet.has(item.id)).length,
      total: graph.largeVaultItems.length,
    };
  }
  if (itemId === CARD_SETS_100_ID) {
    return {
      kind: "cardSets",
      done: graph.cardSetItems.filter((item) => completedSet.has(item.id)).length,
      total: graph.cardSetItems.length,
      target: 15,
    };
  }
  if (itemId === MEDITATION_100_ID) {
    let sessionsDone = 0;
    let sessionsTotal = 0;
    let spotsDone = 0;
    for (const spot of graph.meditationSpotItems) {
      const count = spot.items_count ?? 0;
      sessionsTotal += count;
      if (completedSet.has(spot.id)) {
        spotsDone += 1;
        sessionsDone += count;
      }
    }
    return {
      kind: "meditationSpots",
      done: spotsDone,
      total: graph.meditationSpotItems.length,
      sessionsDone,
      sessionsTotal,
    };
  }
  if (itemId === TREASURE_SETS_100_ID) {
    return {
      kind: "treasureSets",
      done: graph.treasureSetItems.filter((item) => completedSet.has(item.id)).length,
      total: graph.treasureSetItems.length,
      target: 5,
    };
  }
  if (itemId === STUNTS_100_ID) {
    return {
      kind: "stuntCategories",
      done: graph.stuntItems.filter((item) => completedSet.has(item.id)).length,
      total: graph.stuntItems.length,
    };
  }
  if (itemId === STRANGERS_FREAKS_TROPHY_ID) {
    return {
      kind: "sfQuestlines",
      done: countCompletedSfQuestlines(completedSet, graph),
      total: 8,
      target: 8,
    };
  }
  if (itemId === OPTIONAL_TASKS_100_ID) {
    return {
      kind: "optionalTasks",
      done: graph.sideQuestItems.filter((item) => completedSet.has(item.id)).length,
      total: graph.sideQuestItems.length,
      target: 100,
    };
  }

  const chapterNum = graph.chapterByTrophyId.get(itemId);
  const groupRule = graph.groupRulesByParentId.get(itemId);
  if (chapterNum !== undefined && groupRule) {
    return {
      kind: "chapterMissions",
      done: groupRule.childIds.filter((id) => completedSet.has(id)).length,
      total: groupRule.childIds.length,
      chapterNum,
    };
  }

  if (groupRule) {
    return {
      kind: "linkedSingle",
      done: groupRule.childIds.filter((id) => completedSet.has(id)).length,
      total: groupRule.childIds.length,
    };
  }

  return null;
}
