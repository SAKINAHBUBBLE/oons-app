import { describe, expect, it } from "vitest";
import {
  COMPASS_SEGMENTS,
  SEGMENT_ANGLE_DEG,
  categoryForIndex,
  centerAngleForIndex,
  pickTargetIndex,
} from "./compassLogic";

// Le bug visé par ces tests ("boussole bug" signalé par Asma) : la catégorie
// affichée doit toujours correspondre exactement au secteur sur lequel
// l'aiguille s'arrête visuellement. Les deux dérivent du même index, donc
// ce test vérifie surtout que personne ne casse ce couplage plus tard (ex.
// en changeant COMPASS_SEGMENTS sans mettre à jour centerAngleForIndex, ou
// l'inverse).
describe("compassLogic", () => {
  it("a exactement 5 secteurs, un par catégorie, sans doublon", () => {
    expect(COMPASS_SEGMENTS).toHaveLength(5);
    expect(new Set(COMPASS_SEGMENTS).size).toBe(5);
  });

  it("l'angle central de chaque secteur retombe bien dans la plage qui lui est allouée", () => {
    COMPASS_SEGMENTS.forEach((_, index) => {
      const angle = centerAngleForIndex(index);
      const sectorStart = index * SEGMENT_ANGLE_DEG;
      const sectorEnd = sectorStart + SEGMENT_ANGLE_DEG;
      expect(angle).toBeGreaterThan(sectorStart);
      expect(angle).toBeLessThan(sectorEnd);
    });
  });

  it("categoryForIndex(index) correspond toujours à COMPASS_SEGMENTS[index] (même source pour l'angle et la catégorie)", () => {
    COMPASS_SEGMENTS.forEach((categoryId, index) => {
      expect(categoryForIndex(index)).toBe(categoryId);
    });
  });

  it("pickTargetIndex ne retombe jamais sur une catégorie récemment tirée s'il existe une alternative", () => {
    // Fige le choix aléatoire sur le premier index éligible, pour un test déterministe.
    const originalRandom = Math.random;
    Math.random = () => 0;
    try {
      for (let excluded = 0; excluded < COMPASS_SEGMENTS.length; excluded++) {
        const recent = [COMPASS_SEGMENTS[excluded]];
        const index = pickTargetIndex(recent);
        expect(categoryForIndex(index)).not.toBe(COMPASS_SEGMENTS[excluded]);
      }
    } finally {
      Math.random = originalRandom;
    }
  });

  it("pickTargetIndex retombe sur l'ensemble complet si tout a été récemment tiré (jamais bloqué)", () => {
    const allCategories = [...COMPASS_SEGMENTS];
    const index = pickTargetIndex(allCategories);
    expect(index).toBeGreaterThanOrEqual(0);
    expect(index).toBeLessThan(COMPASS_SEGMENTS.length);
  });

  it("pickTargetIndex retourne toujours un index valide, quelle que soit la tentative", () => {
    for (let i = 0; i < 50; i++) {
      const index = pickTargetIndex([]);
      expect(COMPASS_SEGMENTS[index]).toBeDefined();
      expect(index).toBeGreaterThanOrEqual(0);
      expect(index).toBeLessThan(COMPASS_SEGMENTS.length);
    }
  });
});
