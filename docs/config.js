// Fill this in once, from your Firebase project (SETUP.md shows where to find it).
// These values are meant to be public. Access is controlled by firestore.rules, not by hiding them.
// Never put a Gemini API key here: receipt scanning goes through Firebase and doesn't need one.
export default {
  firebase: null, // replace null with { apiKey: '...', authDomain: '...', projectId: '...', appId: '...' }
  scanReceipts: false, // change to true after turning on AI Logic in Firebase
  geminiModel: 'gemini-3.6-flash', // if scanning stops working, put a current Flash model name here
};
