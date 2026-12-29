/**
 * Placeholder WhatsApp number — replace with the real number before launch.
 */
export const WHATSAPP_NUMBER = '2349132184884';
export const WHATSAPP_DISPLAY = '+234 913 218 4884';

export const whatsappSongSubmissionUrl = (text = 'Hello The Ark Place, I would like to send my song'): string =>
  `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
