/** Limits on emails sent from the Admin tab, shared by the app and the Worker. */
/** People per request. Resend takes up to 100; fewer means less is left unsent when its daily limit is reached. */
export const PER_SEND = 25;
export const SUBJECT_MAX = 150;
export const MESSAGE_MAX = 5000;
