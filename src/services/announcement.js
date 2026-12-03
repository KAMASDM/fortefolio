// The site-wide announcement an admin can switch on (public read).
// content/site/announcement = { enabled, text, href?, updatedAt }

import { onValue, ref } from "firebase/database";
import { database } from "../firebaseConfig";

export const safeAnnouncementHref = (href) => {
  if (typeof href !== "string" || href.length > 300 || /[\s<>"']/.test(href)) return "";
  if (href.startsWith("/") && !href.startsWith("//")) return href;
  return href.startsWith("https://") ? href : "";
};

export const normalizeAnnouncement = (value) => {
  if (!value || value.enabled !== true || typeof value.text !== "string") return null;
  const text = value.text.trim().slice(0, 160);
  if (!text) return null;
  return {
    text,
    href: safeAnnouncementHref(value.href),
    updatedAt: Number(value.updatedAt) || 0,
  };
};

/**
 * Calls `onChange` with the live announcement, or null when it is off,
 * missing, or unreadable. Returns an unsubscribe function. Never throws.
 */
export const subscribeAnnouncement = (onChange) => {
  try {
    return onValue(
      ref(database, "content/site/announcement"),
      (snapshot) => onChange(normalizeAnnouncement(snapshot.val())),
      () => onChange(null),
    );
  } catch {
    onChange(null);
    return () => {};
  }
};
