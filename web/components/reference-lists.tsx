"use client";
import { useEffect, useState } from "react";
import { BUILT_IN_LISTS, loadReferenceLists, type ReferenceLists } from "@/lib/reference-lists";

/** Areas, categories and concerns for maker pages: the database's lists (built-in ones until loaded). */
export function useReferenceLists(): ReferenceLists {
  const [lists, setLists] = useState<ReferenceLists>(BUILT_IN_LISTS);
  useEffect(() => {
    let alive = true;
    void loadReferenceLists().then((l) => { if (alive) setLists(l); });
    return () => { alive = false; };
  }, []);
  return lists;
}
