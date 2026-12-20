export const SITE_NAME = "Quick Sharing";
export const SITE_URL = new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://quicksharing.net");
export const SITE_DESCRIPTION =
  "Share files the quick way. Move photos, videos and documents from your phone to your PC without a USB cable, or send files by link or email with an optional password and automatic expiry.";
/** Where the contact form sends messages. Set NEXT_PUBLIC_CONTACT_EMAIL to your real support address. */
export const SITE_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "support@quicksharing.net";
