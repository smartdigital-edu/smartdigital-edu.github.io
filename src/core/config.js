/** Runtime configuration read from Vite env variables (see .env.example). */
const env = import.meta.env;

export const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: env.VITE_FIREBASE_APP_ID,
};

/** Demo mode = no Firebase keys, or explicitly forced. Data stays on device. */
export const DEMO_MODE = env.VITE_DEMO_MODE === 'true' || !firebaseConfig.apiKey || !firebaseConfig.projectId;

/** Deployment stage: '' for production, 'staging' for the test site (set by the workflow). */
export const STAGE = env.VITE_STAGE || '';

/** The owner's WhatsApp (011-3960 3616, Malaysia), used by every WhatsApp button.
 *  VITE_WHATSAPP_NUMBER can override it; a local number like 0113… gets Malaysia's 60 in front. */
const DEFAULT_WHATSAPP = '601139603616';
const rawWhatsapp = (env.VITE_WHATSAPP_NUMBER || DEFAULT_WHATSAPP).replace(/\D/g, '');
export const WHATSAPP_NUMBER = rawWhatsapp.startsWith('0') ? `6${rawWhatsapp}` : rawWhatsapp;

export function whatsappLink(message = '') {
  const text = encodeURIComponent(message);
  return WHATSAPP_NUMBER ? `https://wa.me/${WHATSAPP_NUMBER}?text=${text}` : `https://wa.me/?text=${text}`;
}
