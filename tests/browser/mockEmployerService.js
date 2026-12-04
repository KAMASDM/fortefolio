// Stands in for employerService in browser tests: everything lives in
// localStorage["mock.employer"], so it survives reloads and a test can add
// records directly. `localStorage["mock.employerSeed"] = "1"` starts with one
// open posting from another employer.

const KEY = "mock.employer";
const DAY = 86400000;

const seeded = () => ({
  employer: null,
  posts:
    window.localStorage.getItem("mock.employerSeed") === "1"
      ? {
          "seed-1": {
            employerUid: "other-employer",
            title: "Brand Designer",
            company: "Kite Studio",
            description: "Shape our brand across web and print. You know Figma and enjoy user Research.",
            location: "London",
            country: "gb",
            remote: false,
            type: "Full-time",
            salaryMin: 48000,
            salaryMax: 60000,
            salaryCurrency: "GBP",
            salaryPeriod: "year",
            status: "open",
            createdAt: Date.now() - 2 * DAY,
            updatedAt: Date.now() - 2 * DAY,
          },
        }
      : {},
  applications: {},
  resumes: {},
  mine: {},
});

const read = () => {
  try {
    return { ...seeded(), ...JSON.parse(window.localStorage.getItem(KEY)) };
  } catch {
    return seeded();
  }
};

const listeners = new Set();
const write = (state) => {
  window.localStorage.setItem(KEY, JSON.stringify(state));
  listeners.forEach((notify) => notify());
};
const subscribe = (select, onData) => {
  const notify = () => setTimeout(() => listeners.has(notify) && onData(select(read())), 0);
  listeners.add(notify);
  notify();
  return () => listeners.delete(notify);
};

const toPosts = (posts) =>
  Object.entries(posts)
    .map(([id, post]) => ({ ...post, id }))
    .sort((a, b) => b.createdAt - a.createdAt);
const UID = "test-user";

export const subscribeEmployer = (uid, onData) => subscribe((state) => state.employer, onData);

export const saveEmployer = async (uid, values, existing = null) => {
  const state = read();
  const now = Date.now();
  state.employer = { ...values, createdAt: existing?.createdAt ?? now, updatedAt: now };
  Object.values(state.posts).forEach((post) => {
    if (post.employerUid === uid) post.company = values.companyName;
  });
  write(state);
};

export const subscribeMyJobPosts = (uid, onData) =>
  subscribe((state) => toPosts(state.posts).filter((post) => post.employerUid === uid), onData);

export const subscribeJobPosts = (onData) => subscribe((state) => toPosts(state.posts), onData);

export const createJobPost = async (uid, employer, values) => {
  const state = read();
  const id = `post-${Object.keys(state.posts).length + 1}`;
  const now = Date.now();
  state.posts[id] = { ...values, employerUid: uid, company: employer.companyName, status: "open", createdAt: now, updatedAt: now };
  write(state);
  return id;
};

export const updateJobPost = async (post, values) => {
  const state = read();
  const { employerUid, company, status, createdAt } = post;
  state.posts[post.id] = { ...values, employerUid, company, status, createdAt, updatedAt: Date.now() };
  write(state);
};

export const setJobPostStatus = async (jobId, status) => {
  const state = read();
  state.posts[jobId].status = status;
  write(state);
};

export const deleteJobPost = async (jobId) => {
  const state = read();
  delete state.posts[jobId];
  delete state.applications[jobId];
  delete state.resumes[jobId];
  write(state);
};

export const subscribeApplications = (jobId, onData) =>
  subscribe(
    (state) =>
      Object.entries(state.applications[jobId] || {})
        .map(([uid, application]) => ({ ...application, uid }))
        .sort((a, b) => b.appliedAt - a.appliedAt),
    onData,
  );

export const getApplicationResume = async (jobId, uid) => read().resumes[jobId]?.[uid] || null;

export const subscribeMyApplications = (uid, onData) => subscribe((state) => state.mine, onData);

export const applyToJob = async (uid, listing, resumeRecord, details) => {
  if (window.localStorage.getItem("mock.applyFail") === "1") throw new Error("PERMISSION_DENIED");
  const state = read();
  const jobId = listing.postId;
  const now = Date.now();
  state.applications[jobId] = {
    ...state.applications[jobId],
    [uid]: { ...details, resumeTitle: resumeRecord.metadata.title, appliedAt: now },
  };
  state.resumes[jobId] = {
    ...state.resumes[jobId],
    [uid]: { resumeData: resumeRecord.resumeData, presentation: resumeRecord.metadata.presentation },
  };
  state.mine[jobId] = { appliedAt: now, title: listing.title, company: listing.company };
  write(state);
};

export const withdrawApplication = async (uid, jobId) => {
  const state = read();
  delete state.applications[jobId]?.[uid];
  delete state.resumes[jobId]?.[uid];
  delete state.mine[jobId];
  write(state);
};

export const __uid = UID;
