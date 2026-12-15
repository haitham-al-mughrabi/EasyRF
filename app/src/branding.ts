// Single source of truth for Robo-H branding / ownership / contact.
// Used by the About screen, window titles, and generated legal files.
export const BRAND = {
  appName: "Robo-H",
  tagline: "Robot Framework workspace",
  version: "0.1.0",
  author: "Haitham Al Mughrabi",
  email: "haitham.m.almughrabi@gmail.com",
  copyrightYear: "2026",
  get copyright() {
    return `© ${this.copyrightYear} ${this.author}. All rights reserved.`;
  },
  licenseId: "Proprietary — All Rights Reserved",
  identifier: "com.roboh.app",
} as const;

export const CONTACT_MAILTO = `mailto:${BRAND.email}?subject=${encodeURIComponent(
  "Robo-H — contact",
)}`;
