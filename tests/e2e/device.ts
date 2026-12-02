/**
 * Which layout a Playwright project sees. Phones (below 760 px) are Chromium 390 with touch and
 * WebKit iPhone (both 390 × 844, playwright.config.ts). Checking only for «390» in the project
 * name let the phone-only tests skip on the iPhone and the desktop-only tests run there.
 */
export const isPhone = (projectName: string): boolean =>
  projectName.includes('390') || projectName.includes('iphone');
