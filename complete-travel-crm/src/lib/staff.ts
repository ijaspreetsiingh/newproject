/**
 * The people who can be given work.
 *
 * Assignment controls used to be filled from a hard-coded demo list, so a real
 * workspace offered names that were not on its team and could not receive the
 * record. This reads the signed-in organisation's active members from the API
 * and always includes the current user, so the list is the real team even
 * before the members request finishes.
 *
 * Values stay names because the API stores `ownerName` on a record and resolves
 * the matching user id itself; inactive members are never offered.
 */
import { useMemo } from "react";
import { useAuth } from "./api/auth";
import { useMembers } from "./api/hooks";

export function useStaffOptions(extraNames: readonly string[] = []): string[] {
  const { data } = useMembers();
  const { user } = useAuth();
  const extraKey = extraNames.join("|");

  return useMemo(() => {
    const names = new Set<string>();
    for (const member of data ?? []) {
      if (member.active && member.name) names.add(member.name);
    }
    for (const name of extraKey ? extraKey.split("|") : []) {
      if (name && name !== "Unassigned") names.add(name);
    }
    if (user?.name) names.add(user.name);
    return [...names].sort((a, b) => a.localeCompare(b));
  }, [data, extraKey, user?.name]);
}
