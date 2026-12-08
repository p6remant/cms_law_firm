import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { collectFormPayload, resolveFieldName, slugifyFieldName } from '../utils/form-payload.ts';

function createForm(entries: Record<string, string>): FormData {
  const formData = new FormData();
  for (const [key, value] of Object.entries(entries)) {
    formData.append(key, value);
  }
  return formData;
}

void describe('form payload collection', () => {
  void it('maps known fields onto the contact payload', () => {
    const payload = collectFormPayload(
      createForm({ name: 'Ada Lovelace', email: 'ada@example.com', message: 'Hello' })
    );

    assert.deepEqual(payload, {
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      message: 'Hello',
    });
  });

  void it('appends custom fields to the message as labeled lines', () => {
    const payload = collectFormPayload(
      createForm({
        email: 'ada@example.com',
        phone: '+1 555 0100',
        company: 'Analytical Engines',
      })
    );

    assert.equal(payload.email, 'ada@example.com');
    assert.equal(payload.name, '');
    assert.equal(payload.message, 'phone: +1 555 0100\ncompany: Analytical Engines');
  });

  void it('skips empty custom fields and keeps the message untouched', () => {
    const payload = collectFormPayload(
      createForm({ email: 'a@b.co', message: 'Hi', nickname: '' })
    );

    assert.equal(payload.message, 'Hi');
  });

  void it('builds the subscribe payload from the email field alone', () => {
    const payload = collectFormPayload(createForm({ email: 'news@example.com' }));

    assert.deepEqual(payload, { email: 'news@example.com', name: '', message: '' });
  });
});

void describe('field name resolution', () => {
  void it('slugifies labels into stable field names', () => {
    assert.equal(slugifyFieldName('Work Email Address'), 'work-email-address');
    assert.equal(slugifyFieldName('  Phone #2! '), 'phone-2');
    assert.equal(slugifyFieldName('   '), 'field');
  });

  void it('prefixes names that would start with a digit', () => {
    assert.equal(slugifyFieldName('2nd Phone'), 'field-2nd-phone');
  });

  void it('prefers the explicit field name over the label', () => {
    assert.equal(resolveFieldName('full_name', 'Your Name'), 'full-name');
  });

  void it('falls back to the label when no field name is saved', () => {
    assert.equal(resolveFieldName('', 'Message'), 'message');
  });
});
