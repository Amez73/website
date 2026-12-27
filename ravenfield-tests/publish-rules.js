// publishes firestore.rules to the live project; runs only after the checks pass
import { readFileSync } from 'node:fs'; import { initializeApp, cert } from 'firebase-admin/app'; import { getSecurityRules } from 'firebase-admin/security-rules';
const raw = process.env.FIREBASE_SERVICE_ACCOUNT; if (!raw) { console.log('RULES NOT PUBLISHED: no FIREBASE_SERVICE_ACCOUNT secret'); process.exit(0); }
let key; try { key = JSON.parse(raw); } catch { console.log('RULES NOT PUBLISHED: the secret is not the whole JSON file'); process.exit(1); }
if (key.project_id !== 'ravenfield-9598e') { console.log('RULES NOT PUBLISHED: the key is for another project'); process.exit(1); }
if (key.private_key_id.startsWith('5954')) console.log('NOTE: this is the old key');
const src = readFileSync('firestore.rules', 'utf8'), rules = getSecurityRules(initializeApp({ credential: cert(key) }));
await rules.releaseFirestoreRulesetFromSource(src);
const live = await rules.getFirestoreRuleset(); const same = live.source[0].content === src;
console.log(same ? 'RULES PUBLISHED' : 'RULES MISMATCH'); process.exit(same ? 0 : 1);
