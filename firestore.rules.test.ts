import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
const blueprintPath = path.resolve(process.cwd(), 'firebase-blueprint.json');
const rules = fs.readFileSync(rulesPath, 'utf8');
const blueprint = JSON.parse(fs.readFileSync(blueprintPath, 'utf8'));

test('firestore.rules starts with rules_version 2 and default-deny catch-all', () => {
  assert.match(rules, /rules_version\s*=\s*'2';/);
  assert.match(rules, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;/);
});

test('every collection in firebase-blueprint.json has an explicit match block', () => {
  const collections = Object.keys(blueprint.firestore);
  assert.ok(collections.length >= 9);
  for (const colPath of collections) {
    const leaf = colPath.split('/').slice(-2).join('/');
    assert.ok(
      rules.includes(`match /${leaf}`) || rules.includes(`match ${colPath}`),
      `Missing match block for ${colPath}`
    );
  }
});

test('enforces verified email, dual admin separation, balanced transfers, PII isolation, and no get/exists in list rules', () => {
  assert.match(rules, /request\.auth\.token\.email_verified\s*==\s*true/);
  assert.match(rules, /function isSiteAdmin\(\)/);
  assert.match(rules, /function isGodownAdmin\(\)/);
  assert.match(rules, /function isBalancedGodownToShopTransfer\(\)/);
  assert.match(rules, /isValidProduct\(incoming\(\)\)/);
  assert.match(rules, /isValidOrder\(incoming\(\)\)/);
  assert.match(rules, /isValidReview\(incoming\(\)\)/);
  assert.match(rules, /isValidSupportChat\(incoming\(\)\)/);
  assert.match(rules, /isValidChatMessage\(incoming\(\), chatId\)/);
  assert.match(rules, /isValidWishlistItem\(incoming\(\)\)/);
  assert.match(rules, /isValidStockTransfer\(incoming\(\)\)/);
  assert.match(rules, /affectedKeys\(\)\.hasOnly\(/);
  assert.doesNotMatch(rules, /allow\s+list:\s*if\s*isSignedIn\(\)\s*;/);

  const listBlocks = [...rules.matchAll(/allow\s+list:([^;]+);/g)].map((m) => m[1]);
  assert.ok(listBlocks.length >= 7);
  for (const block of listBlocks) {
    assert.doesNotMatch(block, /\b(get|exists)\s*\(/, `DB lookup forbidden inside allow list: ${block}`);
  }
});
