// Employer accounts, job postings and applications, all in the Realtime
// Database and guarded by database.rules.json:
//
//   employers/{uid}                     the company profile (owner only)
//   jobPosts/{jobId}                    a posting (signed-in users read; owner writes)
//   jobApplications/{jobId}/{uid}       who applied (applicant + that employer)
//   applicationResumes/{jobId}/{uid}    the resume copy sent with it (same readers)
//   userApplications/{uid}/{jobId}      the applicant's own list of applications

import {
  equalTo,
  get,
  limitToLast,
  onValue,
  orderByChild,
  push,
  query,
  ref,
  serverTimestamp,
  set,
  update,
} from "firebase/database";
import { database } from "../firebaseConfig";
import { createPublicResumeSnapshot } from "./resumeModel";

const MAX_LISTED = 300;

// Firebase refuses `undefined`; a JSON round trip drops it.
const plain = (value) => JSON.parse(JSON.stringify(value));

const newestFirst = (key) => (a, b) => (b[key] || 0) - (a[key] || 0);

const ownPostsQuery = (uid) =>
  query(ref(database, "jobPosts"), orderByChild("employerUid"), equalTo(uid));

const toPosts = (snapshot) =>
  Object.entries(snapshot.val() || {})
    .map(([id, post]) => ({ ...post, id }))
    .sort(newestFirst("createdAt"));

/** Calls back with the company profile, or null when not registered. */
export const subscribeEmployer = (uid, onData, onError) =>
  onValue(ref(database, `employers/${uid}`), (snapshot) => onData(snapshot.val()), onError);

/** Creates or updates the profile; a new company name is copied onto its postings. */
export const saveEmployer = async (uid, values, existing = null) => {
  const updates = {
    [`employers/${uid}`]: {
      ...values,
      createdAt: existing?.createdAt ?? serverTimestamp(),
      updatedAt: serverTimestamp(),
    },
  };
  if (existing && existing.companyName !== values.companyName) {
    const posts = await get(ownPostsQuery(uid));
    posts.forEach((post) => {
      updates[`jobPosts/${post.key}/company`] = values.companyName;
      updates[`jobPosts/${post.key}/updatedAt`] = serverTimestamp();
    });
  }
  await update(ref(database), updates);
};

export const subscribeMyJobPosts = (uid, onData, onError) =>
  onValue(ownPostsQuery(uid), (snapshot) => onData(toPosts(snapshot)), onError);

/** The most recent postings from every employer, open and closed. */
export const subscribeJobPosts = (onData, onError) =>
  onValue(
    query(ref(database, "jobPosts"), orderByChild("createdAt"), limitToLast(MAX_LISTED)),
    (snapshot) => onData(toPosts(snapshot)),
    onError,
  );

export const createJobPost = async (uid, employer, values) => {
  const postRef = push(ref(database, "jobPosts"));
  await set(postRef, {
    ...values,
    employerUid: uid,
    company: employer.companyName,
    status: "open",
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return postRef.key;
};

export const updateJobPost = (post, values) =>
  set(ref(database, `jobPosts/${post.id}`), {
    ...values,
    employerUid: post.employerUid,
    company: post.company,
    status: post.status,
    createdAt: post.createdAt,
    updatedAt: serverTimestamp(),
  });

export const setJobPostStatus = (jobId, status) =>
  update(ref(database, `jobPosts/${jobId}`), { status, updatedAt: serverTimestamp() });

/** Removes a posting together with the applications and resume copies sent to it. */
export const deleteJobPost = (jobId) =>
  update(ref(database), {
    [`jobApplications/${jobId}`]: null,
    [`applicationResumes/${jobId}`]: null,
    [`jobPosts/${jobId}`]: null,
  });

/** Applicants for one of the employer's postings, newest first. */
export const subscribeApplications = (jobId, onData, onError) =>
  onValue(
    ref(database, `jobApplications/${jobId}`),
    (snapshot) =>
      onData(
        Object.entries(snapshot.val() || {})
          .map(([uid, application]) => ({ ...application, uid }))
          .sort(newestFirst("appliedAt")),
      ),
    onError,
  );

/** The resume copy an applicant sent: { resumeData, presentation } or null. */
export const getApplicationResume = async (jobId, uid) =>
  (await get(ref(database, `applicationResumes/${jobId}/${uid}`))).val();

/** { [jobId]: { appliedAt, title, company } } for the signed-in applicant. */
export const subscribeMyApplications = (uid, onData, onError) =>
  onValue(ref(database, `userApplications/${uid}`), (snapshot) => onData(snapshot.val() || {}), onError);

/**
 * Applies to a posting with a copy of the resume as it is now. The copy has
 * contact details but no references, and none of the sections the person hid.
 */
export const applyToJob = async (uid, listing, resumeRecord, details) => {
  const copy = createPublicResumeSnapshot(resumeRecord, resumeRecord.id, {
    email: true,
    phone: true,
    location: true,
    references: false,
  });
  const jobId = listing.postId;
  await update(
    ref(database),
    plain({
      [`jobApplications/${jobId}/${uid}`]: {
        ...details,
        resumeTitle: copy.title,
        appliedAt: serverTimestamp(),
      },
      [`applicationResumes/${jobId}/${uid}`]: {
        resumeData: copy.resumeData,
        presentation: copy.presentation,
      },
      [`userApplications/${uid}/${jobId}`]: {
        appliedAt: serverTimestamp(),
        title: listing.title.slice(0, 120),
        ...(listing.company ? { company: listing.company.slice(0, 100) } : {}),
      },
    }),
  );
};

export const withdrawApplication = (uid, jobId) =>
  update(ref(database), {
    [`jobApplications/${jobId}/${uid}`]: null,
    [`applicationResumes/${jobId}/${uid}`]: null,
    [`userApplications/${uid}/${jobId}`]: null,
  });
