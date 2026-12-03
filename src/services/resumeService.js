import {
  get,
  onValue,
  push,
  ref,
  serverTimestamp,
  set,
  update,
} from "firebase/database";
import { database } from "../firebaseConfig";
import {
  createPublicResumeSnapshot,
  DEFAULT_PRESENTATION,
  DEFAULT_RESUME_DATA,
  normalizeResumeRecord,
} from "./resumeModel";
import {
  isShareSlug,
  joinSlug,
  randomSuffix,
  splitSlug,
  suggestSlugBase,
  validateSlugBase,
} from "./shareSlug";

export const resumePath = (userId, resumeId) =>
  `users/${userId}/resumes/${resumeId}`;

export const publicResumePath = (userId, resumeId) =>
  `publicResumes/${userId}/${resumeId}`;

// publicSlugs/{slug} = { uid, resumeId, createdAt } maps a readable link
// (/r/{slug}) to a published resume. Single slugs are publicly readable; the
// list is not, so links cannot be enumerated.
export const publicSlugPath = (slug) => `publicSlugs/${slug}`;

const storedSlug = (record) => {
  const slug = record?.metadata?.sharing?.slug;
  return isShareSlug(slug) ? slug : null;
};

export const subscribeToResume = (userId, resumeId, onData, onError) => {
  const resumeRef = ref(database, resumePath(userId, resumeId));
  const listener = onValue(
    resumeRef,
    (snapshot) => {
      onData(
        snapshot.exists()
          ? normalizeResumeRecord(snapshot.val(), snapshot.key)
          : null,
      );
    },
    onError,
  );

  return listener;
};

export const subscribeToResumes = (userId, onData, onError) => {
  const resumesRef = ref(database, `users/${userId}/resumes`);
  const listener = onValue(
    resumesRef,
    (snapshot) => {
      const records = snapshot.val() || {};
      onData(
        Object.entries(records).map(([resumeId, record]) =>
          normalizeResumeRecord(record, resumeId),
        ),
      );
    },
    onError,
  );

  return listener;
};

export const createResume = async (
  userId,
  {
    title,
    template = "modern",
    colorScheme = "blue",
    resumeData = DEFAULT_RESUME_DATA,
    presentation: initialPresentation,
  },
) => {
  const newResumeRef = push(ref(database, `users/${userId}/resumes`));
  const presentation = {
    ...DEFAULT_PRESENTATION,
    template,
    colorScheme,
    ...initialPresentation,
  };

  await set(newResumeRef, {
    resumeData,
    metadata: {
      title,
      createdAt: serverTimestamp(),
      lastModified: serverTimestamp(),
      shared: false,
      presentation,
    },
  });

  return newResumeRef.key;
};

export const saveResume = async (
  userId,
  resumeId,
  { resumeData, title, createdAt, presentation },
) => {
  const persistedResumeData = { ...resumeData };
  delete persistedResumeData.id;
  const updates = {
    resumeData: persistedResumeData,
    "metadata/title": title,
    "metadata/lastModified": serverTimestamp(),
    "metadata/presentation": presentation,
  };

  if (createdAt == null) {
    updates["metadata/createdAt"] = serverTimestamp();
  }

  await update(ref(database, resumePath(userId, resumeId)), updates);
};

export const deleteResume = async (userId, resumeId) => {
  const updates = {
    [resumePath(userId, resumeId)]: null,
    [publicResumePath(userId, resumeId)]: null,
  };
  // Free the readable link too. If the lookup fails the resume is still
  // deleted; an orphaned slug only ever points at a missing public copy.
  try {
    const slugSnapshot = await get(
      ref(database, `${resumePath(userId, resumeId)}/metadata/sharing/slug`),
    );
    const slug = slugSnapshot.exists() ? slugSnapshot.val() : null;
    if (isShareSlug(slug)) updates[publicSlugPath(slug)] = null;
  } catch {
    // Ignored: see above.
  }
  await update(ref(database), updates);
};

export const duplicateResume = async (userId, resumeId) => {
  const originalSnapshot = await get(
    ref(database, resumePath(userId, resumeId)),
  );
  if (!originalSnapshot.exists()) {
    throw new Error("Resume not found");
  }

  const original = originalSnapshot.val();
  // The copy is unpublished and must not inherit the original's link.
  const copiedSharing = { ...(original.metadata?.sharing || {}) };
  delete copiedSharing.slug;
  const copyRef = push(ref(database, `users/${userId}/resumes`));
  await set(copyRef, {
    ...original,
    metadata: {
      ...(original.metadata || {}),
      title: `${original.metadata?.title || "Resume"} (Copy)`,
      createdAt: serverTimestamp(),
      lastModified: serverTimestamp(),
      shared: false,
      sharing: copiedSharing,
      lastPublishedAt: null,
    },
  });
  return copyRef.key;
};

const slugOwner = async (slug) => {
  const snapshot = await get(ref(database, publicSlugPath(slug)));
  return snapshot.exists() ? snapshot.val() : null;
};

const ownsSlug = (owner, userId, resumeId) =>
  !owner || (owner.uid === userId && owner.resumeId === resumeId);

/** True when /r/{slug} is free, or already points at this resume. */
export const isSlugAvailable = async (slug, userId, resumeId) =>
  isShareSlug(slug) && ownsSlug(await slugOwner(slug), userId, resumeId);

/**
 * Publishes (or updates) the public copy of a resume.
 *
 * `sharing` holds the privacy choices: email, phone, location, references,
 * and `indexable` (let search engines list the page; off by default).
 * `options.slugBase` is the readable part of the link the owner asked for;
 * without it the existing link is kept, or one is made from the name and
 * job title. The random suffix never changes once a resume has a link.
 */
export const publishResume = async (userId, resumeId, sharing = {}, options = {}) => {
  const privateRef = ref(database, resumePath(userId, resumeId));
  const privateSnapshot = await get(privateRef);
  if (!privateSnapshot.exists()) {
    throw new Error("Resume not found");
  }
  const record = privateSnapshot.val();
  const previousSlug = storedSlug(record);
  const previous = previousSlug ? splitSlug(previousSlug) : null;

  const requestedBase =
    options.slugBase ??
    previous?.base ??
    suggestSlugBase(record.resumeData?.personalInfo);
  const baseError = validateSlugBase(requestedBase);
  if (baseError) throw new Error(`Link name: ${baseError}`);

  let slug = joinSlug(requestedBase, previous?.suffix || randomSuffix());
  if (!ownsSlug(await slugOwner(slug), userId, resumeId)) {
    if (previous) throw new Error("That link name is already taken. Try a different one.");
    // A brand-new random suffix collided: vanishingly rare, so try once more.
    slug = joinSlug(requestedBase, randomSuffix());
    if (!ownsSlug(await slugOwner(slug), userId, resumeId))
      throw new Error("Could not reserve a link. Please try again.");
  }

  const { slug: _ignored, ...choices } = sharing;
  const storedSharing = { ...choices, indexable: choices.indexable === true, slug };
  const snapshot = {
    ...createPublicResumeSnapshot(record, resumeId, storedSharing),
    slug,
    indexable: storedSharing.indexable,
  };
  const updates = {
    [publicResumePath(userId, resumeId)]: snapshot,
    [publicSlugPath(slug)]: { uid: userId, resumeId, createdAt: serverTimestamp() },
    [`${resumePath(userId, resumeId)}/metadata/shared`]: true,
    [`${resumePath(userId, resumeId)}/metadata/sharing`]: storedSharing,
    [`${resumePath(userId, resumeId)}/metadata/lastPublishedAt`]:
      serverTimestamp(),
  };
  if (previousSlug && previousSlug !== slug) updates[publicSlugPath(previousSlug)] = null;
  await update(ref(database), updates);
  return snapshot;
};

export const unpublishResume = async (userId, resumeId) => {
  const updates = {
    [publicResumePath(userId, resumeId)]: null,
    [`${resumePath(userId, resumeId)}/metadata/shared`]: false,
    [`${resumePath(userId, resumeId)}/metadata/lastPublishedAt`]: null,
  };
  // The slug stays in the private metadata so publishing again restores the
  // same link; only the public mapping is removed.
  // If the lookup fails the link still stops working: /r/{slug} only
  // resolves while the public copy exists.
  try {
    const slugSnapshot = await get(
      ref(database, `${resumePath(userId, resumeId)}/metadata/sharing/slug`),
    );
    const slug = slugSnapshot.exists() ? slugSnapshot.val() : null;
    if (isShareSlug(slug)) updates[publicSlugPath(slug)] = null;
  } catch {
    // Ignored: see above.
  }
  await update(ref(database), updates);
};

export const getPublishedResume = async (userId, resumeId) => {
  const snapshot = await get(ref(database, publicResumePath(userId, resumeId)));
  return snapshot.exists() ? snapshot.val() : null;
};

/**
 * Resolves /r/{slug}. Returns the public snapshot with `userId` and
 * `resumeId` added, or null when the link does not exist or was disabled.
 */
export const getPublishedResumeBySlug = async (slug) => {
  if (!isShareSlug(slug)) return null;
  const owner = await slugOwner(slug);
  if (!owner?.uid || !owner?.resumeId) return null;
  const record = await getPublishedResume(owner.uid, owner.resumeId);
  // A mapping left behind after the link moved must not resolve.
  if (!record || (record.slug && record.slug !== slug)) return null;
  return { ...record, userId: owner.uid, resumeId: owner.resumeId };
};
