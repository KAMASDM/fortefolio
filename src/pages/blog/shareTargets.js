const encode = encodeURIComponent;

/** Share destinations for a canonical absolute URL. */
export const shareTargets = (url, title) => [
  {
    key: "linkedin",
    label: "Share on LinkedIn",
    href: `https://www.linkedin.com/sharing/share-offsite/?url=${encode(url)}`,
  },
  {
    key: "x",
    label: "Share on X",
    href: `https://twitter.com/intent/tweet?url=${encode(url)}&text=${encode(title)}`,
  },
  {
    key: "whatsapp",
    label: "Share on WhatsApp",
    href: `https://wa.me/?text=${encode(`${title} ${url}`)}`,
  },
  {
    key: "facebook",
    label: "Share on Facebook",
    href: `https://www.facebook.com/sharer/sharer.php?u=${encode(url)}`,
  },
  {
    key: "email",
    label: "Share by email",
    href: `mailto:?subject=${encode(title)}&body=${encode(`${title}\n\n${url}`)}`,
    sameTab: true,
  },
];
