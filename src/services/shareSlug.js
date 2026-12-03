// Human-readable public resume links: /r/alex-morgan-product-designer-k3x9wq
//
// A slug is a readable base (from the name and job title, editable by the
// owner) plus a short random suffix. The suffix makes the link unique and
// hard to guess, and is kept when the owner edits the readable part.

export const SLUG_SUFFIX_LENGTH = 6;
export const SLUG_BASE_MAX = 60;
export const SLUG_BASE_MIN = 3;
// No vowels or look-alike characters: no accidental words, easy to read out.
const SUFFIX_ALPHABET = "23456789bcdfghjkmnpqrstvwxz";
const SUFFIX_PATTERN = new RegExp(`^[${SUFFIX_ALPHABET}]{${SLUG_SUFFIX_LENGTH}}$`);
export const SHARE_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

// A few letters that Unicode decomposition does not turn into ASCII.
const FOLD = { ß: "ss", æ: "ae", ø: "o", đ: "d", ł: "l", þ: "th", œ: "oe", ı: "i" };

export const slugify = (value, maxLength = SLUG_BASE_MAX) => {
  const folded = String(value ?? "")
    .toLowerCase()
    .replace(/[ßæøđłþœı]/g, (letter) => FOLD[letter])
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (folded.length <= maxLength) return folded;
  // Cut at a word boundary where possible.
  const cut = folded.slice(0, maxLength);
  const lastHyphen = cut.lastIndexOf("-");
  return (lastHyphen >= maxLength * 0.6 ? cut.slice(0, lastHyphen) : cut).replace(/-+$/, "");
};

export const randomSuffix = (random = defaultRandom) => {
  let suffix = "";
  for (let index = 0; index < SLUG_SUFFIX_LENGTH; index += 1)
    suffix += SUFFIX_ALPHABET[random(SUFFIX_ALPHABET.length)];
  return suffix;
};

function defaultRandom(limit) {
  const crypto = globalThis.crypto;
  if (crypto?.getRandomValues) {
    // Rejection sampling keeps every character equally likely.
    const ceiling = Math.floor(256 / limit) * limit;
    const bytes = new Uint8Array(1);
    for (;;) {
      crypto.getRandomValues(bytes);
      if (bytes[0] < ceiling) return bytes[0] % limit;
    }
  }
  return Math.floor(Math.random() * limit);
}

/** The readable part suggested for a resume: name + job title, or "resume". */
export const suggestSlugBase = (personalInfo = {}) =>
  slugify(`${personalInfo.fullName || ""} ${personalInfo.jobTitle || ""}`) || "resume";

export const joinSlug = (base, suffix) => `${base}-${suffix}`;

/** Splits a stored slug into its readable base and random suffix. */
export const splitSlug = (slug) => {
  const value = String(slug || "");
  const index = value.lastIndexOf("-");
  if (index > 0 && SUFFIX_PATTERN.test(value.slice(index + 1)))
    return { base: value.slice(0, index), suffix: value.slice(index + 1) };
  return { base: value, suffix: "" };
};

export const isShareSlug = (slug) =>
  typeof slug === "string" &&
  slug.length <= SLUG_BASE_MAX + SLUG_SUFFIX_LENGTH + 1 &&
  SHARE_SLUG_PATTERN.test(slug) &&
  Boolean(splitSlug(slug).suffix);

/** Returns an error message for the readable part, or "" when it is valid. */
export const validateSlugBase = (base) => {
  const value = String(base ?? "");
  if (value.length < SLUG_BASE_MIN) return `Use at least ${SLUG_BASE_MIN} characters.`;
  if (value.length > SLUG_BASE_MAX) return `Use at most ${SLUG_BASE_MAX} characters.`;
  if (!/^[a-z0-9-]+$/.test(value)) return "Use lowercase letters, numbers and hyphens only.";
  if (!SHARE_SLUG_PATTERN.test(value))
    return "Hyphens can't be at the start or end, or doubled.";
  return "";
};

export const sharePath = (slug) => `/r/${slug}`;
