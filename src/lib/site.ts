export const SITE_NAME = "Quick Sharing";
export const SITE_URL = new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://quicksharing.net");
export const SITE_DESCRIPTION =
  "Transfer photos, videos and files from your phone to your computer over Wi-Fi. Scan a QR code, pick your files and download them without an account.";
/** Where the contact form sends messages. Set NEXT_PUBLIC_CONTACT_EMAIL to your real support address. */
export const SITE_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "quicksharing.net@gmail.com";
