import { describe, expect, it } from "vitest";
import {
  isShareSlug,
  joinSlug,
  randomSuffix,
  sharePath,
  SLUG_BASE_MAX,
  SLUG_SUFFIX_LENGTH,
  slugify,
  splitSlug,
  suggestSlugBase,
  validateSlugBase,
} from "../src/services/shareSlug";

describe("share link slugs", () => {
  it("slugifies names and titles to lowercase ASCII words", () => {
    expect(slugify("Alex Morgan Product Designer")).toBe("alex-morgan-product-designer");
    expect(slugify("  José  Ángel  Müller-Strauß ")).toBe("jose-angel-muller-strauss");
    expect(slugify("Søren Łukasz O’Brien")).toBe("soren-lukasz-obrien");
    expect(slugify("C++ / C# Developer (Sr.)")).toBe("c-c-developer-sr");
    expect(slugify("李小龙")).toBe("");
    expect(slugify("<script>alert(1)</script>")).toBe("script-alert-1-script");
  });

  it("caps the length at a word boundary without a trailing hyphen", () => {
    const long = slugify("Maximilian Alexander Featherstonehaugh Senior Principal Staff Software Engineer");
    expect(long.length).toBeLessThanOrEqual(SLUG_BASE_MAX);
    expect(long).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    expect(long.endsWith("-")).toBe(false);
    expect(slugify("a".repeat(200)).length).toBe(SLUG_BASE_MAX);
  });

  it("suggests name plus job title, or 'resume' when both are empty", () => {
    expect(suggestSlugBase({ fullName: "Alex Morgan", jobTitle: "Product Designer" })).toBe(
      "alex-morgan-product-designer",
    );
    expect(suggestSlugBase({ fullName: "Alex Morgan" })).toBe("alex-morgan");
    expect(suggestSlugBase({})).toBe("resume");
    expect(suggestSlugBase()).toBe("resume");
    expect(suggestSlugBase({ fullName: "李小龙" })).toBe("resume");
  });

  it("makes random suffixes of a fixed length from an unambiguous alphabet", () => {
    const seen = new Set();
    for (let index = 0; index < 200; index += 1) {
      const suffix = randomSuffix();
      expect(suffix).toMatch(new RegExp(`^[2-9bcdfghjkmnpqrstvwxz]{${SLUG_SUFFIX_LENGTH}}$`));
      seen.add(suffix);
    }
    expect(seen.size).toBeGreaterThan(195);
    expect(randomSuffix(() => 0)).toBe("2".repeat(SLUG_SUFFIX_LENGTH));
  });

  it("joins and splits base and suffix", () => {
    const slug = joinSlug("alex-morgan-product-designer", "k3x9wq");
    expect(slug).toBe("alex-morgan-product-designer-k3x9wq");
    expect(splitSlug(slug)).toEqual({ base: "alex-morgan-product-designer", suffix: "k3x9wq" });
    expect(splitSlug("resume-k3x9wq")).toEqual({ base: "resume", suffix: "k3x9wq" });
    // Not a generated suffix: the whole thing is the base.
    expect(splitSlug("alex-morgan")).toEqual({ base: "alex-morgan", suffix: "" });
    expect(sharePath(slug)).toBe(`/r/${slug}`);
  });

  it("recognises complete share slugs only", () => {
    expect(isShareSlug("alex-morgan-k3x9wq")).toBe(true);
    expect(isShareSlug("alex-morgan")).toBe(false);
    expect(isShareSlug("Alex-Morgan-k3x9wq")).toBe(false);
    expect(isShareSlug("alex/../k3x9wq")).toBe(false);
    expect(isShareSlug("alex.morgan-k3x9wq")).toBe(false);
    expect(isShareSlug(`${"a".repeat(80)}-k3x9wq`)).toBe(false);
    expect(isShareSlug(null)).toBe(false);
  });

  it("validates the editable part", () => {
    expect(validateSlugBase("alex-morgan")).toBe("");
    expect(validateSlugBase("alex2")).toBe("");
    expect(validateSlugBase("al")).toMatch(/at least 3/);
    expect(validateSlugBase("a".repeat(SLUG_BASE_MAX + 1))).toMatch(/at most/);
    expect(validateSlugBase("Alex")).toMatch(/lowercase/);
    expect(validateSlugBase("alex morgan")).toMatch(/lowercase/);
    expect(validateSlugBase("alex_morgan")).toMatch(/lowercase/);
    expect(validateSlugBase("-alex")).toMatch(/Hyphens/);
    expect(validateSlugBase("alex-")).toMatch(/Hyphens/);
    expect(validateSlugBase("alex--morgan")).toMatch(/Hyphens/);
    expect(validateSlugBase("")).not.toBe("");
  });
});
