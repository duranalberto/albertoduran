import type {
  EntryContext,
  VaultContext,
  VaultItem,
} from "@appTypes/content_context";
import { isNestedGroup } from "@content/entry_kind";

/** A vault section as project pages list it. */
export interface ProjectVaultGroup {
  /** The section's own page. */
  index: EntryContext;
  title: string;
  /** Titles of the sections around it, outermost first. */
  ancestors: string[];
  entries: EntryContext[];
}

export interface ProjectVaultOutline {
  /** Publications directly under the vault. */
  entries: EntryContext[];
  groups: ProjectVaultGroup[];
  /** Everything in the vault, its first page included. */
  count: number;
  /** In minutes. */
  readTime: number;
}

const directEntries = (items: VaultItem[]): EntryContext[] =>
  items.filter((item): item is EntryContext => !isNestedGroup(item));

/** Sections in reading order, each followed by the sections inside it. */
function flattenGroups(
  items: VaultItem[],
  ancestors: string[] = [],
): ProjectVaultGroup[] {
  return items.filter(isNestedGroup).flatMap((group) => [
    {
      index: group.index,
      title: group.title,
      ancestors,
      entries: directEntries(group.items),
    },
    ...flattenGroups(group.items, [...ancestors, group.title]),
  ]);
}

export function outlineProjectVault(vault: VaultContext): ProjectVaultOutline {
  const entries = directEntries(vault.items);
  const groups = flattenGroups(vault.items);
  const all = [
    vault.index,
    ...entries,
    ...groups.flatMap((group) => [group.index, ...group.entries]),
  ];

  return {
    entries,
    groups,
    count: all.length,
    readTime: all.reduce((total, entry) => total + entry.readTime, 0),
  };
}
