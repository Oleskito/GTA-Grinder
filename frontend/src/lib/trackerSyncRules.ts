import type { CompletionMap } from "@/lib/trackerSync";
import type { ProgressItem } from "@/types/data";

export type TrackerTab =
  | "all"
  | "checklist_100"
  | "trophies"
  | "story_missions"
  | "strangers_freaks";

export const TRACKER_TAB_ORDER: readonly TrackerTab[] = [
  "all",
  "checklist_100",
  "trophies",
  "story_missions",
  "strangers_freaks",
];

/** Tabs that display their item count in parentheses next to the label. */
export const TRACKER_TABS_WITH_COUNT: ReadonlySet<TrackerTab> = new Set([
  "all",
  "checklist_100",
  "trophies",
]);

/** Derived meta-trophies that unlock strictly from completing all underlying items. */
export const META_PLATINUM_TROPHY_ID = 1;
export const META_100_TROPHY_ID = 2;

export const STRANGERS_FREAKS_TROPHY_ID = 6;
const MAIN_STORY_100_ID = 56;
const OPTIONAL_TASKS_100_ID = 57;
const SMALL_BANKS_100_ID = 58;
const LARGE_VAULTS_TROPHY_ID = 9;
const CARD_SETS_100_ID = 7;
const MEDITATION_100_ID = 15;
const TREASURE_SETS_100_ID = 41;
const STUNTS_100_ID = 4;

const NO_FLUSHER_TAGS_SLUG = "collectible-45-no-flusher-tags";

/** Parent cards that render an inline collapsible accordion drawer of their sub-items. */
export const EXPANDABLE_DRAWER_PARENT_IDS: ReadonlySet<number> = new Set([
  SMALL_BANKS_100_ID, // 58: All Bank Robberies (22)
  LARGE_VAULTS_TROPHY_ID, // 9: Maximum Withdrawal (8 large vaults)
  MAIN_STORY_100_ID, // 56: Main Story Missions (93 total / 91 mandatory)
  CARD_SETS_100_ID, // 7: Don't Touch My Deck (18 collectible card sets)
  MEDITATION_100_ID, // 15: Positive Mental Attitude (10 meditation spots)
  TREASURE_SETS_100_ID, // 41: This Was No Boat Accident (7 treasure sets)
  STUNTS_100_ID, // 4: Cunning Stunts (4 stunt categories)
  STRANGERS_FREAKS_TROPHY_ID, // 6: Strangers & Freaks (18 questlines, 8 required)
  30, // Chapter 1 Trophy
  31, // Chapter 2 Trophy
  32, // Chapter 3 Trophy
  33, // Chapter 4 Trophy
  3, // Chapter 5 Finale Trophy
  40, // Andy questline trophy
  42, // Billy questline trophy
  43, // Randy questline trophy
  44, // Tyrone questline trophy
]);

/** Return true if item is the No Flusher Tags prerequisite collectible for The Final Flush. */
export function isCollectibleSideQuestPrereq(item: ProgressItem): boolean {
  return item.slug === NO_FLUSHER_TAGS_SLUG;
}

/** Return true if item is purely optional and does not contribute to 100% or Platinum. */
export function isPureOptionalItem(item: ProgressItem): boolean {
  return (
    !item.required_for_100 &&
    !item.required_for_platinum &&
    item.parent_100_id === null &&
    item.chapter_trophy_id === null &&
    !isCollectibleSideQuestPrereq(item)
  );
}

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

export interface QuestlineGroup {
  id: string;
  questGiver: string;
  subcategory: string;
  countsForSfTrophy: boolean;
  linkedTrophyId: number | null;
  unlockChapter: number;
  playableCharacter: string | null;
  sortOrder: number;
  taskIds: number[];
  requiredTaskIds: number[];
  tasks: ProgressItem[];
}

export interface ChapterGroup {
  id: string;
  chapterNumber: number;
  chapterNameEn: string;
  chapterNamePl: string;
  trophyId: number;
  sortOrder: number;
  allMissions: ProgressItem[];
  mandatoryMissions: ProgressItem[];
  mandatoryIds: number[];
}

export interface TrackerSyncGraph {
  allItems: ProgressItem[];
  itemsById: Map<number, ProgressItem>;
  checklist100Items: ProgressItem[];
  concrete100Items: ProgressItem[];
  trophyItems: ProgressItem[];
  nonPlatinumTrophyItems: ProgressItem[];
  trophiesChecklistItems: ProgressItem[];
  standaloneCollectibleItems: ProgressItem[];
  actionableItems: ProgressItem[];
  storyAllItems: ProgressItem[];
  storyMandatoryItems: ProgressItem[];
  chapters: ChapterGroup[];
  sideQuestItems: ProgressItem[];
  questlines: QuestlineGroup[];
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
  storyMissionNumberById: Map<number, number>;
}

export type TrackerDisplayEntry =
  | { kind: "item"; item: ProgressItem; sortOrder: number }
  | { kind: "chapter"; chapter: ChapterGroup; sortOrder: number }
  | { kind: "questline"; questline: QuestlineGroup; sortOrder: number };

/** Return true if item represents a concrete actionable objective (272 non-summary items). */
export function isActionableTrackerItem(item: ProgressItem): boolean {
  return !item.is_summary_row;
}

/** Build deterministic parent/child lookup structures dynamically from tracker items. */
export function buildTrackerSyncGraph(items: ProgressItem[]): TrackerSyncGraph {
  const sortedAllItems = [...items].sort((a, b) => a.sort_order - b.sort_order || a.id - b.id);
  const itemsById = new Map<number, ProgressItem>();
  const parentChildrenMap = new Map<number, number[]>();
  const chapterTrophyChildrenMap = new Map<number, number[]>();
  const sfQuestlinesByGiver = new Map<string, number[]>();
  const questlineTasksMap = new Map<string, ProgressItem[]>();

  const checklist100Items: ProgressItem[] = [];
  const trophyItems: ProgressItem[] = [];
  const trophiesChecklistItems: ProgressItem[] = [];
  const standaloneCollectibleItems: ProgressItem[] = [];
  const actionableItems: ProgressItem[] = [];
  const storyAllItems: ProgressItem[] = [];
  const storyMandatoryItems: ProgressItem[] = [];
  const sideQuestItems: ProgressItem[] = [];
  const banksItems: ProgressItem[] = [];
  const largeVaultItems: ProgressItem[] = [];
  const cardSetItems: ProgressItem[] = [];
  const meditationSpotItems: ProgressItem[] = [];
  const treasureSetItems: ProgressItem[] = [];
  const stuntItems: ProgressItem[] = [];
  const chapterByTrophyId = new Map<number, number>();

  for (const item of sortedAllItems) {
    itemsById.set(item.id, item);

    if (item.category === "trophies_checklist") {
      trophiesChecklistItems.push(item);
      if (item.required_for_100) {
        checklist100Items.push(item);
      }
      if (item.required_for_platinum) {
        trophyItems.push(item);
      }
    }
    if (isActionableTrackerItem(item)) {
      actionableItems.push(item);
    }
    if (item.category === "story_missions") {
      storyAllItems.push(item);
      if (item.is_mandatory_91) {
        storyMandatoryItems.push(item);
        if (item.chapter_trophy_id !== null && item.chapter_number !== null) {
          chapterByTrophyId.set(item.chapter_trophy_id, item.chapter_number);
        }
      }
    }
    if (item.category === "side_quests") {
      sideQuestItems.push(item);
      const giverKey = item.quest_giver ?? item.title_en;
      const giverTasks = questlineTasksMap.get(giverKey) ?? [];
      giverTasks.push(item);
      questlineTasksMap.set(giverKey, giverTasks);

      if (
        item.subcategory === "Strangers & Freaks" &&
        item.quest_giver &&
        item.time_sensitive_note !== "Optional"
      ) {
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
      } else if (isCollectibleSideQuestPrereq(item)) {
        standaloneCollectibleItems.push(item);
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

  storyAllItems.sort((a, b) => a.sort_order - b.sort_order || a.id - b.id);
  const storyMissionNumberById = new Map<number, number>();
  storyAllItems.forEach((mission, idx) => {
    storyMissionNumberById.set(mission.id, idx + 1);
  });

  storyMandatoryItems.sort((a, b) => a.sort_order - b.sort_order || a.id - b.id);
  const storyMandatoryIndexById = new Map<number, number>();
  storyMandatoryItems.forEach((mission, idx) => {
    storyMandatoryIndexById.set(mission.id, idx + 1);
  });

  const questlines: QuestlineGroup[] = [];
  for (const [questGiver, tasks] of questlineTasksMap.entries()) {
    const sortedTasks = [...tasks].sort((a, b) => a.sort_order - b.sort_order || a.id - b.id);
    const subcategory = sortedTasks[0]?.subcategory ?? "Strangers & Freaks";
    const countsForSfTrophy = subcategory === "Strangers & Freaks";
    const unlockChapter = Math.min(
      ...sortedTasks.map((t) => t.chapter_number ?? Number.MAX_SAFE_INTEGER),
    );
    const uniqueChars = Array.from(
      new Set(sortedTasks.map((t) => t.playable_character).filter((c): c is string => Boolean(c))),
    );
    const specificChapterTrophy =
      sortedTasks.find(
        (t) => t.chapter_trophy_id !== null && t.chapter_trophy_id !== STRANGERS_FREAKS_TROPHY_ID,
      )?.chapter_trophy_id ?? null;
    const linkedParentTrophy =
      sortedTasks.find((t) => t.parent_100_id !== null)?.parent_100_id ?? null;
    const linkedTrophyId =
      specificChapterTrophy ?? linkedParentTrophy ?? (questGiver === "Kenton" ? TREASURE_SETS_100_ID : null);

    questlines.push({
      id: `questline:${questGiver}`,
      questGiver,
      subcategory,
      countsForSfTrophy,
      linkedTrophyId,
      unlockChapter: Number.isFinite(unlockChapter) ? unlockChapter : 1,
      playableCharacter:
        uniqueChars.length === 1 ? uniqueChars[0] : uniqueChars.length > 1 ? "Jason / Lucia" : null,
      sortOrder: sortedTasks[0]?.sort_order ?? 0,
      taskIds: sortedTasks.map((t) => t.id),
      requiredTaskIds: sortedTasks
        .filter((t) => t.time_sensitive_note !== "Optional")
        .map((t) => t.id),
      tasks: sortedTasks,
    });
  }

  const chapters: ChapterGroup[] = CHAPTER_TROPHY_SEQUENCE.map(({ chapter, trophyId }) => {
    const allMissions = storyAllItems.filter((m) => m.chapter_number === chapter);
    const mandatoryMissions = allMissions.filter((m) => m.is_mandatory_91 === true);
    const first = allMissions[0];
    return {
      id: `chapter:${chapter}`,
      chapterNumber: chapter,
      chapterNameEn: first?.chapter_name_en ?? `Chapter ${chapter}`,
      chapterNamePl: first?.chapter_name_pl ?? `Rozdział ${chapter}`,
      trophyId,
      sortOrder: chapter,
      allMissions,
      mandatoryMissions,
      mandatoryIds: mandatoryMissions.map((m) => m.id),
    };
  });

  return {
    allItems: sortedAllItems,
    itemsById,
    checklist100Items,
    concrete100Items: checklist100Items.filter((item) => item.id !== META_100_TROPHY_ID),
    trophyItems,
    nonPlatinumTrophyItems: trophyItems.filter((item) => item.id !== META_PLATINUM_TROPHY_ID),
    trophiesChecklistItems,
    standaloneCollectibleItems,
    actionableItems,
    storyAllItems,
    storyMandatoryItems,
    chapters,
    sideQuestItems,
    questlines,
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
    storyMissionNumberById,
  };
}

/** Return top-level display entries (parent cards and questline groups) for the active tab. */
export function getEntriesForTab(tab: TrackerTab, graph: TrackerSyncGraph): TrackerDisplayEntry[] {
  switch (tab) {
    case "all": {
      const entries: TrackerDisplayEntry[] = [
        ...graph.trophiesChecklistItems.map(
          (item): TrackerDisplayEntry => ({
            kind: "item",
            item,
            sortOrder: item.sort_order,
          }),
        ),
        ...graph.standaloneCollectibleItems.map(
          (item): TrackerDisplayEntry => ({
            kind: "item",
            item,
            sortOrder: item.sort_order,
          }),
        ),
      ];
      return entries.sort((a, b) => a.sortOrder - b.sortOrder);
    }
    case "checklist_100":
      return graph.checklist100Items.map((item) => ({
        kind: "item",
        item,
        sortOrder: item.sort_order,
      }));
    case "trophies":
      return graph.trophyItems.map((item) => ({
        kind: "item",
        item,
        sortOrder: item.sort_order,
      }));
    case "story_missions":
      return graph.chapters.map((chapter) => ({
        kind: "chapter",
        chapter,
        sortOrder: chapter.sortOrder,
      }));
    case "strangers_freaks":
      return graph.questlines.map((questline) => ({
        kind: "questline",
        questline,
        sortOrder: questline.sortOrder,
      }));
  }
}

/** Return ordered concrete child items displayed inside a parent card's accordion drawer. */
export function getDrawerChildrenForItem(itemId: number, graph: TrackerSyncGraph): ProgressItem[] {
  if (itemId === MAIN_STORY_100_ID) {
    return graph.storyAllItems;
  }
  const rule = graph.groupRulesByParentId.get(itemId);
  if (!rule) {
    return [];
  }
  return rule.childIds
    .map((id) => graph.itemsById.get(id))
    .filter((child): child is ProgressItem => child !== undefined)
    .sort((a, b) => a.sort_order - b.sort_order || a.id - b.id);
}

/** Return true if a raw tracker item matches the active category tab filter. */
export function matchesTrackerTab(item: ProgressItem, tab: TrackerTab): boolean {
  switch (tab) {
    case "all":
      return item.category === "trophies_checklist" || isCollectibleSideQuestPrereq(item);
    case "checklist_100":
      return item.category === "trophies_checklist" && item.required_for_100;
    case "trophies":
      return item.category === "trophies_checklist" && item.required_for_platinum;
    case "story_missions":
      return item.category === "story_missions";
    case "strangers_freaks":
      return item.category === "side_quests";
  }
}

export interface SearchMetadataLookup {
  subcategories: Record<string, string>;
  regions: Record<string, string>;
  timeSensitiveNotes: Record<string, string>;
  playableCharacters?: Record<string, string>;
  trophyGrades: Record<string, string>;
  optionalBadge: string;
}

/**
 * Strip generic category phrases from child descriptions so searching parent titles
 * (e.g. "Nieznajomi", "Strangers & Freaks") does not auto-expand child drawers.
 */
function stripGenericCategoryNoise(text: string): string {
  return text
    .replace(/„?nieznajom\p{L}*(\s+i\s+dziwak\p{L}*)?”?/giu, " ")
    .replace(/strangers\s*&\s*freaks/gi, " ")
    .replace(/w\s+trofeum\s+nieznajom\p{L}*/giu, " ");
}

/** Build searchable text for top-level cards (includes category & full description). */
export function buildParentSearchableText(
  item: ProgressItem,
  meta: SearchMetadataLookup,
): string {
  return [
    item.title_en,
    item.title_pl,
    item.description_en ?? "",
    item.description_pl ?? "",
    item.subcategory ?? "",
    meta.subcategories[item.subcategory ?? ""] ?? "",
    item.region ?? "",
    meta.regions[item.region ?? ""] ?? "",
    item.chapter_name_en ?? "",
    item.chapter_name_pl ?? "",
    item.quest_giver ?? "",
    item.district ?? "",
    item.county ?? "",
    item.unlock_mission ?? "",
    meta.timeSensitiveNotes[item.time_sensitive_note ?? ""] ?? "",
    meta.trophyGrades[item.trophy_grade ?? ""] ?? "",
    isPureOptionalItem(item) ? `${meta.optionalBadge} optional opcjonalne` : "",
  ]
    .join(" ")
    .toLowerCase();
}

/** Build searchable text for accordion child items (excludes generic category labels). */
export function buildChildSearchableText(
  child: ProgressItem,
  meta: SearchMetadataLookup,
): string {
  return [
    child.title_en,
    child.title_pl,
    stripGenericCategoryNoise(child.description_en ?? ""),
    stripGenericCategoryNoise(child.description_pl ?? ""),
    child.region ?? "",
    meta.regions[child.region ?? ""] ?? "",
    child.chapter_name_en ?? "",
    child.chapter_name_pl ?? "",
    child.quest_giver ?? "",
    child.district ?? "",
    child.county ?? "",
    child.unlock_mission ?? "",
    meta.timeSensitiveNotes[child.time_sensitive_note ?? ""] ?? "",
    meta.playableCharacters?.[child.playable_character ?? ""] ?? "",
    isPureOptionalItem(child) ? `${meta.optionalBadge} optional opcjonalne` : "",
  ]
    .join(" ")
    .toLowerCase();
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
  nextSuppressedParents: number[];
  addedAutoIds: number[];
  willCheck: boolean;
}

function addAutoId(id: number, nextMap: CompletionMap): void {
  if (!(id in nextMap)) {
    nextMap[id] = "auto";
  }
}

function applyPairAddAuto(id: number, nextMap: CompletionMap, graph: TrackerSyncGraph): void {
  const partnerId = graph.partnerById.get(id);
  if (partnerId !== undefined) {
    addAutoId(partnerId, nextMap);
  }
}

/** Clear suppression overrides for a toggled child item and all ancestor summary parents. */
function clearAncestorSuppressions(
  itemId: number,
  suppressedSet: Set<number>,
  graph: TrackerSyncGraph,
): void {
  suppressedSet.delete(itemId);
  const item = graph.itemsById.get(itemId);
  if (item) {
    if (item.parent_100_id !== null) {
      suppressedSet.delete(item.parent_100_id);
    }
    if (item.chapter_trophy_id !== null) {
      suppressedSet.delete(item.chapter_trophy_id);
    }
    if (item.category === "story_missions" && item.is_mandatory_91) {
      suppressedSet.delete(MAIN_STORY_100_ID);
      if (item.chapter_number !== null) {
        for (const { chapter, trophyId } of CHAPTER_TROPHY_SEQUENCE) {
          if (chapter >= item.chapter_number) {
            suppressedSet.delete(trophyId);
          }
        }
      }
    }
    if (item.subcategory === "Strangers & Freaks") {
      suppressedSet.delete(STRANGERS_FREAKS_TROPHY_ID);
    }
  }
  const partnerId = graph.partnerById.get(itemId);
  if (partnerId !== undefined) {
    suppressedSet.delete(partnerId);
  }
  suppressedSet.delete(META_100_TROPHY_ID);
  suppressedSet.delete(META_PLATINUM_TROPHY_ID);
}

/** Reconcile parent and meta trophies upward from underlying checked items (safe on load/import). */
export function reconcileDerivedUpwardMap(
  currentMap: CompletionMap,
  graph: TrackerSyncGraph,
  suppressedParents: Iterable<number> = [],
): CompletionMap {
  const nextMap: CompletionMap = { ...currentMap };
  const suppressedSet = new Set(suppressedParents);

  for (const [missionId, trophyId] of SINGLE_MISSION_TROPHY_PAIRS) {
    if (missionId in nextMap) {
      addAutoId(trophyId, nextMap);
    } else if (trophyId in nextMap) {
      addAutoId(missionId, nextMap);
    }
  }

  for (const rule of graph.groupRulesByParentId.values()) {
    if (suppressedSet.has(rule.parentId)) {
      continue;
    }
    const doneCount = rule.childIds.filter((id) => id in nextMap).length;
    if (doneCount >= rule.requiredCount) {
      addAutoId(rule.parentId, nextMap);
    }
  }

  const nextSet = new Set(Object.keys(nextMap).map((key) => Number(key)));
  if (!suppressedSet.has(STRANGERS_FREAKS_TROPHY_ID) && countCompletedSfQuestlines(nextSet, graph) >= 8) {
    addAutoId(STRANGERS_FREAKS_TROPHY_ID, nextMap);
  }

  if (
    !suppressedSet.has(META_100_TROPHY_ID) &&
    graph.concrete100Items.length > 0 &&
    graph.concrete100Items.every((item) => item.id in nextMap)
  ) {
    addAutoId(META_100_TROPHY_ID, nextMap);
  }

  if (
    !suppressedSet.has(META_PLATINUM_TROPHY_ID) &&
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

function reconcileStrictBottomUp(
  nextMap: CompletionMap,
  graph: TrackerSyncGraph,
  suppressedSet: Set<number>,
): void {
  // Verify linear Chapter 1..5 mission completeness while honoring manual parent uncheck suppression.
  let allPriorChaptersMissionsDone = true;
  for (const { trophyId } of CHAPTER_TROPHY_SEQUENCE) {
    const rule = graph.groupRulesByParentId.get(trophyId);
    const chapterMissionsComplete =
      rule !== undefined &&
      allPriorChaptersMissionsDone &&
      rule.childIds.filter((id) => id in nextMap).length >= rule.requiredCount;

    if (!chapterMissionsComplete) {
      allPriorChaptersMissionsDone = false;
      suppressedSet.delete(trophyId);
    }

    if (chapterMissionsComplete && !suppressedSet.has(trophyId)) {
      addAutoId(trophyId, nextMap);
    } else {
      delete nextMap[trophyId];
    }
  }

  for (const rule of graph.groupRulesByParentId.values()) {
    if (graph.chapterByTrophyId.has(rule.parentId)) {
      continue;
    }
    const doneCount = rule.childIds.filter((id) => id in nextMap).length;
    if (doneCount < rule.requiredCount) {
      suppressedSet.delete(rule.parentId);
    }
    if (doneCount >= rule.requiredCount && !suppressedSet.has(rule.parentId)) {
      addAutoId(rule.parentId, nextMap);
    } else {
      delete nextMap[rule.parentId];
    }
  }

  const currentSet = new Set(completionMapToIds(nextMap));
  if (countCompletedSfQuestlines(currentSet, graph) >= 8 && !suppressedSet.has(STRANGERS_FREAKS_TROPHY_ID)) {
    addAutoId(STRANGERS_FREAKS_TROPHY_ID, nextMap);
  } else {
    delete nextMap[STRANGERS_FREAKS_TROPHY_ID];
  }

  if (
    graph.concrete100Items.length > 0 &&
    graph.concrete100Items.every((item) => item.id in nextMap) &&
    !suppressedSet.has(META_100_TROPHY_ID)
  ) {
    addAutoId(META_100_TROPHY_ID, nextMap);
  } else {
    delete nextMap[META_100_TROPHY_ID];
  }

  if (
    graph.nonPlatinumTrophyItems.length > 0 &&
    graph.nonPlatinumTrophyItems.every((item) => item.id in nextMap) &&
    !suppressedSet.has(META_PLATINUM_TROPHY_ID)
  ) {
    addAutoId(META_PLATINUM_TROPHY_ID, nextMap);
  } else {
    delete nextMap[META_PLATINUM_TROPHY_ID];
  }
}

/** Collect all transitive child/descendant IDs unlocked when checking a parent summary card or chapter trophy. */
function collectParentCascadeDescendants(parentId: number, graph: TrackerSyncGraph): number[] {
  const descendants = new Set<number>();
  const chapter = graph.chapterByTrophyId.get(parentId);
  if (chapter !== undefined) {
    for (const c of CHAPTER_TROPHY_SEQUENCE) {
      if (c.chapter < chapter) {
        descendants.add(c.trophyId);
      }
    }
    for (const mission of graph.storyMandatoryItems) {
      if (mission.chapter_number !== null && mission.chapter_number <= chapter) {
        descendants.add(mission.id);
        const partner = graph.partnerById.get(mission.id);
        if (partner !== undefined) {
          descendants.add(partner);
        }
      }
    }
    return Array.from(descendants);
  }

  if (parentId === MAIN_STORY_100_ID) {
    for (const c of CHAPTER_TROPHY_SEQUENCE) {
      descendants.add(c.trophyId);
    }
    for (const mission of graph.storyMandatoryItems) {
      descendants.add(mission.id);
      const partner = graph.partnerById.get(mission.id);
      if (partner !== undefined) {
        descendants.add(partner);
      }
    }
    return Array.from(descendants);
  }

  const rule = graph.groupRulesByParentId.get(parentId);
  if (rule) {
    for (const childId of rule.childIds) {
      descendants.add(childId);
      const partner = graph.partnerById.get(childId);
      if (partner !== undefined) {
        descendants.add(partner);
      }
    }
  }
  return Array.from(descendants);
}

/** Collect every ID still justified as "auto" by any remaining "manual" entry in nextMap. */
function collectSupportedByRemainingManual(
  nextMap: CompletionMap,
  graph: TrackerSyncGraph,
): Set<number> {
  const supported = new Set<number>();

  for (const [keyStr, source] of Object.entries(nextMap)) {
    if (source !== "manual") {
      continue;
    }
    const manualId = Number(keyStr);
    const chapter = graph.chapterByTrophyId.get(manualId);
    if (chapter !== undefined) {
      for (const c of CHAPTER_TROPHY_SEQUENCE) {
        if (c.chapter <= chapter) {
          supported.add(c.trophyId);
        }
      }
      for (const mission of graph.storyMandatoryItems) {
        if (mission.chapter_number !== null && mission.chapter_number <= chapter) {
          supported.add(mission.id);
          const partner = graph.partnerById.get(mission.id);
          if (partner !== undefined) {
            supported.add(partner);
          }
        }
      }
      continue;
    }

    if (manualId === MAIN_STORY_100_ID) {
      for (const c of CHAPTER_TROPHY_SEQUENCE) {
        supported.add(c.trophyId);
      }
      for (const mission of graph.storyMandatoryItems) {
        supported.add(mission.id);
        const partner = graph.partnerById.get(mission.id);
        if (partner !== undefined) {
          supported.add(partner);
        }
      }
      continue;
    }

    const rule = graph.groupRulesByParentId.get(manualId);
    if (rule) {
      for (const childId of rule.childIds) {
        supported.add(childId);
        const partner = graph.partnerById.get(childId);
        if (partner !== undefined) {
          supported.add(partner);
        }
      }
    }

    const missionIdx = graph.storyMandatoryIndexById.get(manualId);
    if (missionIdx !== undefined) {
      for (let i = 0; i <= missionIdx - 1; i += 1) {
        const m = graph.storyMandatoryItems[i];
        supported.add(m.id);
        const p = graph.partnerById.get(m.id);
        if (p !== undefined) {
          supported.add(p);
        }
      }
    }

    const partnerId = graph.partnerById.get(manualId);
    if (partnerId !== undefined) {
      supported.add(partnerId);
      const partnerMissionIdx = graph.storyMandatoryIndexById.get(partnerId);
      if (partnerMissionIdx !== undefined) {
        for (let i = 0; i <= partnerMissionIdx - 1; i += 1) {
          const m = graph.storyMandatoryItems[i];
          supported.add(m.id);
          const p = graph.partnerById.get(m.id);
          if (p !== undefined) {
            supported.add(p);
          }
        }
      }
    }
  }

  return supported;
}

/**
 * Compute next manual/auto CompletionMap, parent suppression overrides, and newly added auto IDs.
 * Unchecking a parent summary/chapter card removes its orphaned "auto" descendants while keeping
 * every "manual" item intact. Unchecking a child never cascade-unchecks any sibling item.
 */
export function computeToggleWithSources(
  currentMap: CompletionMap,
  toggledId: number,
  graph: TrackerSyncGraph,
  suppressedParents: Iterable<number> = [],
): ToggleSyncResult {
  if (isStrictAutoOnlyParent(toggledId)) {
    return {
      nextMap: currentMap,
      nextSuppressedParents: Array.from(suppressedParents),
      addedAutoIds: [],
      willCheck: toggledId in currentMap,
    };
  }

  const nextMap: CompletionMap = { ...currentMap };
  const suppressedSet = new Set(suppressedParents);
  const willCheck = !(toggledId in nextMap);
  const toggledChapter = graph.chapterByTrophyId.get(toggledId);
  const directMandatoryIdx = graph.storyMandatoryIndexById.get(toggledId);
  const pairedId = graph.partnerById.get(toggledId);
  const pairedMandatoryIdx =
    pairedId !== undefined ? graph.storyMandatoryIndexById.get(pairedId) : undefined;
  const missionCascadeIdx = directMandatoryIdx ?? pairedMandatoryIdx;
  const groupRule = graph.groupRulesByParentId.get(toggledId);

  if (willCheck) {
    nextMap[toggledId] = "manual";
    clearAncestorSuppressions(toggledId, suppressedSet, graph);
    applyPairAddAuto(toggledId, nextMap, graph);

    if (toggledChapter !== undefined) {
      for (const { chapter, trophyId } of CHAPTER_TROPHY_SEQUENCE) {
        if (chapter <= toggledChapter) {
          suppressedSet.delete(trophyId);
        }
      }
      suppressedSet.delete(MAIN_STORY_100_ID);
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
    } else if (groupRule) {
      if (toggledId === MAIN_STORY_100_ID) {
        for (const { trophyId } of CHAPTER_TROPHY_SEQUENCE) {
          suppressedSet.delete(trophyId);
        }
      }
      if (toggledId === SMALL_BANKS_100_ID) {
        suppressedSet.delete(LARGE_VAULTS_TROPHY_ID);
      }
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
  } else {
    delete nextMap[toggledId];

    if (toggledChapter !== undefined || groupRule !== undefined) {
      // Parent / chapter uncheck: remove orphaned "auto" descendants while preserving "manual" ones.
      const descendants = collectParentCascadeDescendants(toggledId, graph);
      const supported = collectSupportedByRemainingManual(nextMap, graph);
      for (const descId of descendants) {
        if (nextMap[descId] === "auto" && !supported.has(descId)) {
          delete nextMap[descId];
        }
      }
      suppressedSet.add(toggledId);
    } else if (missionCascadeIdx !== undefined) {
      // Linear story mission uncheck:
      // 1. Delete 1:1 paired mission/trophy if any, and forward-cascade all subsequent mandatory
      //    story missions (j > k) plus any chapter/main-story parents that are no longer satisfied.
      if (pairedId !== undefined) {
        delete nextMap[pairedId];
      }
      clearAncestorSuppressions(toggledId, suppressedSet, graph);

      const toggledMission = graph.storyMandatoryItems[missionCascadeIdx - 1];
      const toggledMissionChapter = toggledMission?.chapter_number ?? 1;
      for (const { chapter, trophyId } of CHAPTER_TROPHY_SEQUENCE) {
        if (chapter >= toggledMissionChapter) {
          delete nextMap[trophyId];
        }
      }
      delete nextMap[MAIN_STORY_100_ID];

      for (let i = missionCascadeIdx; i < graph.storyMandatoryItems.length; i += 1) {
        const subsequent = graph.storyMandatoryItems[i];
        delete nextMap[subsequent.id];
        const subsequentPair = graph.partnerById.get(subsequent.id);
        if (subsequentPair !== undefined) {
          delete nextMap[subsequentPair];
        }
        clearAncestorSuppressions(subsequent.id, suppressedSet, graph);
      }

      // 2. Recompute preceding missions justified by any remaining "manual" item, and purge
      //    orphaned preceding "auto" story missions (and their paired "auto" trophies).
      const supported = collectSupportedByRemainingManual(nextMap, graph);
      for (let i = 0; i < missionCascadeIdx - 1; i += 1) {
        const preceding = graph.storyMandatoryItems[i];
        if (nextMap[preceding.id] === "auto" && !supported.has(preceding.id)) {
          delete nextMap[preceding.id];
        }
        const precedingPair = graph.partnerById.get(preceding.id);
        if (
          precedingPair !== undefined &&
          nextMap[precedingPair] === "auto" &&
          !supported.has(precedingPair)
        ) {
          delete nextMap[precedingPair];
        }
      }
    } else {
      // Non-story single child uncheck: never cascade-uncheck siblings; clear ancestor suppression overrides.
      clearAncestorSuppressions(toggledId, suppressedSet, graph);
      if (pairedId !== undefined && nextMap[pairedId] === "auto") {
        const supported = collectSupportedByRemainingManual(nextMap, graph);
        if (!supported.has(pairedId)) {
          delete nextMap[pairedId];
        }
      }
    }
  }

  reconcileStrictBottomUp(nextMap, graph, suppressedSet);

  const nextSuppressedParents = Array.from(suppressedSet)
    .filter((id) => !(id in nextMap))
    .sort((a, b) => a - b);

  const addedAutoIds = willCheck
    ? completionMapToIds(nextMap).filter((id) => id !== toggledId && !(id in currentMap))
    : [];

  return { nextMap, nextSuppressedParents, addedAutoIds, willCheck };
}

/** Toggle an entire questline group on/off, preserving individually checked "manual" tasks on uncheck. */
export function computeQuestlineToggle(
  currentMap: CompletionMap,
  questline: QuestlineGroup,
  graph: TrackerSyncGraph,
  suppressedParents: Iterable<number> = [],
): ToggleSyncResult {
  const nextMap: CompletionMap = { ...currentMap };
  const suppressedSet = new Set(suppressedParents);
  const allDone =
    questline.taskIds.length > 0 && questline.taskIds.every((id) => id in nextMap);
  const willCheck = !allDone;

  if (willCheck) {
    for (const taskId of questline.taskIds) {
      addAutoId(taskId, nextMap);
      clearAncestorSuppressions(taskId, suppressedSet, graph);
    }
  } else {
    for (const taskId of questline.taskIds) {
      if (nextMap[taskId] === "auto") {
        delete nextMap[taskId];
      }
      clearAncestorSuppressions(taskId, suppressedSet, graph);
    }
    const supported = collectSupportedByRemainingManual(nextMap, graph);
    for (const supportedId of supported) {
      if (questline.taskIds.includes(supportedId) && !(supportedId in nextMap)) {
        nextMap[supportedId] = "auto";
      }
    }
  }

  reconcileStrictBottomUp(nextMap, graph, suppressedSet);

  const nextSuppressedParents = Array.from(suppressedSet)
    .filter((id) => !(id in nextMap))
    .sort((a, b) => a - b);

  const addedAutoIds = willCheck
    ? completionMapToIds(nextMap).filter((id) => !(id in currentMap))
    : [];

  return { nextMap, nextSuppressedParents, addedAutoIds, willCheck };
}

/** Toggle a single item and propagate cross-tab sync cleanly. */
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
