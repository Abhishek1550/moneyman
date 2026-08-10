import { useEffect, useMemo, useState } from "react";
import { subscribeToCategories } from "./categories";
import { subscribeToSubcategories } from "./subcategories";

// Shared hook for resolving categoryId/subcategoryId to display names -
// every screen that lists, filters, or summarizes expenses needs this since
// expenses store IDs, not copied name strings (that's what lets a rename
// propagate everywhere instantly).
export function useCategoryLookup(uid) {
  const [categories, setCategories] = useState([]);
  const [subcategories, setSubcategories] = useState([]);

  useEffect(() => subscribeToCategories(uid, setCategories), [uid]);
  useEffect(() => subscribeToSubcategories(uid, setSubcategories), [uid]);

  const categoryById = useMemo(
    () => Object.fromEntries(categories.map((c) => [c.id, c])),
    [categories]
  );
  const subcategoryById = useMemo(
    () => Object.fromEntries(subcategories.map((s) => [s.id, s])),
    [subcategories]
  );

  return {
    categories,
    subcategories,
    categoryName: (id) => categoryById[id]?.name ?? "",
    subcategoryName: (id) => subcategoryById[id]?.name ?? "",
    findCategoryByName: (name) => {
      const key = name.trim().toLowerCase();
      return categories.find((c) => c.nameLower === key) ?? null;
    },
  };
}
