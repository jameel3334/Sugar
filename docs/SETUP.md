# Trip Split setup

You do this once. Your friends only need the link.

## 1. Put the app online (GitHub Pages)

1. On GitHub, open this repository, then **Settings > Pages**.
2. Under **Build and deployment**, choose **Deploy from a branch**.
3. Pick the branch this folder is on, choose the **/docs** folder and save.
4. After a minute or so the app is at `https://jameel3334.github.io/Sugar/`.

At this point it works on one phone only.

## 2. Share trips between phones (Firebase)

1. Go to https://console.firebase.google.com and create a project. Stay on the free Spark plan.
2. Create a **Firestore Database** in **production mode**. Choose a location near the trip, such as Mumbai or Singapore.
3. Open the database's **Rules** tab, replace everything with the contents of `firestore.rules`, and publish.
4. In **Project settings > Your apps**, add a **Web app**. Firebase shows a `firebaseConfig` block.
5. Copy its `apiKey`, `authDomain`, `projectId` and `appId` into `config.js` and commit:

   ```js
   firebase: { apiKey: '...', authDomain: '...', projectId: '...', appId: '...' },
   ```

These four values are meant to be public. The rules are what protect the data: a trip can only be opened with its link.
Anyone who has the link can see and edit that trip, so only send it to your group.

Start your trip after this step. Trips started before it stay on the phone they were made on.

## 3. Receipt scanning (optional)

1. In the Firebase console, open **AI Logic**, get started, and choose the **Gemini Developer API**. It has a free tier.
2. Check that `geminiModel` in `config.js` is a current model at https://firebase.google.com/docs/ai-logic/models
3. Set `scanReceipts: true` in `config.js` and commit.
4. Scan one receipt to check it.

Receipt photos are sent to Google, and on the free tier Google may use them to improve its products.
Because the app is public, a stranger could use up your free scans. Firebase App Check limits that; the app doesn't include it yet.

## After changing a file

Phones open the app from a saved copy, so a change shows up the second time someone opens it.

## Tests

`node --test docs/tests/split.test.mjs`
