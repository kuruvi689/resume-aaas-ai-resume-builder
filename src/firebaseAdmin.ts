// CONTRACT: Shared Firebase Admin instance for server-side route handlers
// Reuses the app initialized in server.ts — never initializes a new app

import admin from 'firebase-admin';

// Reuse the admin app already initialized by server.ts
// If accessed before server.ts init (e.g., test), init with project ID only
if (!admin.apps.length) {
  admin.initializeApp({ projectId: 'teddy-475215' });
}

export const db = admin.firestore();
export default admin;