import { afterEach, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildUpdateProfilePayload,
  changeAdminPassword,
  extractAuthMutationMessage,
  fetchAdminProfile,
  resolveProfileImageUrl,
  updateAdminProfile,
  updateAdminProfileImage,
} from '@/features/auth/api/auth-api';
import {
  changePasswordSchema,
  getFirstFieldError,
  profileImageFileSchema,
  updateProfileSchema,
} from '@/features/auth/schemas';
import type { AdminUserProfile } from '@/features/auth/types';
import { API_BASE_URL, ApiError, AUTH_ENDPOINTS } from '@/lib/api-client';

const profileFixture: AdminUserProfile = {
  id: 'dd22704d-372b-4b46-b077-f6403d1254cd',
  email: 'admin@gmail.com',
  full_name: 'admin',
  phone: '',
  status: 'Active',
  profile: null,
  birth_date: null,
  gender: null,
  date_joined: '2026-11-28T06:51:08.207408Z',
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

let originalFetch: typeof globalThis.fetch;

void describe('admin profile & password API integration', () => {
  beforeEach(() => {
    originalFetch = globalThis.fetch;
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  void it('fetches admin profile detail from GET /accounts/profile/detail/', async () => {
    let requestedUrl = '';
    let requestedMethod = '';

    globalThis.fetch = (input, init) => {
      requestedUrl =
        typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      requestedMethod = init?.method ?? 'GET';
      return Promise.resolve(jsonResponse({ data: profileFixture }));
    };

    const profile = await fetchAdminProfile();
    assert.strictEqual(requestedUrl, `${API_BASE_URL}${AUTH_ENDPOINTS.PROFILE_DETAIL}`);
    assert.strictEqual(requestedMethod, 'GET');
    assert.deepStrictEqual(profile, profileFixture);
  });

  void it('updates profile via PATCH /accounts/profile/update/ and refreshes profile when response is string', async () => {
    const calls: { url: string; method: string; body: unknown; contentType: string | null }[] = [];
    const updatedFixture: AdminUserProfile = {
      ...profileFixture,
      full_name: 'Jane Doe',
      phone: '+9779812345678',
      gender: 'Female',
    };

    globalThis.fetch = (input, init) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      const headers = new Headers(init?.headers);
      calls.push({
        url,
        method: init?.method ?? 'GET',
        body: typeof init?.body === 'string' ? (JSON.parse(init.body) as unknown) : init?.body,
        contentType: headers.get('Content-Type'),
      });

      if (url.endsWith(AUTH_ENDPOINTS.PROFILE_UPDATE)) {
        return Promise.resolve(jsonResponse('Profile updated successfully.', 200));
      }
      return Promise.resolve(jsonResponse({ data: updatedFixture }, 200));
    };

    const payload = buildUpdateProfilePayload(
      {
        full_name: '  Jane Doe  ',
        phone: ' +9779812345678 ',
        gender: 'Female',
      },
      profileFixture
    );

    const result = await updateAdminProfile(payload);
    assert.strictEqual(calls.length, 2);
    const [firstCall] = calls;
    assert.ok(firstCall);
    assert.strictEqual(firstCall.url, `${API_BASE_URL}${AUTH_ENDPOINTS.PROFILE_UPDATE}`);
    assert.strictEqual(firstCall.method, 'PATCH');
    assert.strictEqual(firstCall.contentType, 'application/json');
    assert.deepStrictEqual(firstCall.body, {
      full_name: 'Jane Doe',
      phone: '+9779812345678',
      gender: 'Female',
    });
    assert.strictEqual(result.message, 'Profile updated successfully.');
    assert.deepStrictEqual(result.profile, updatedFixture);
  });

  void it('omits unset gender on PATCH when initially null, and sends null when cleared', () => {
    const initialPatch = buildUpdateProfilePayload(
      { full_name: 'Admin User', phone: '', gender: '' },
      profileFixture
    );
    assert.deepStrictEqual(initialPatch, { full_name: 'Admin User', phone: '' });

    const clearedPatch = buildUpdateProfilePayload(
      { full_name: 'Admin User', phone: '', gender: '' },
      { ...profileFixture, gender: 'Male' }
    );
    assert.deepStrictEqual(clearedPatch, {
      full_name: 'Admin User',
      phone: '',
      gender: null,
    });
  });

  void it('uploads profile image via PATCH /accounts/profile/profile-image/ using multipart FormData without JSON Content-Type override', async () => {
    let capturedMethod = '';
    let capturedBody: BodyInit | null | undefined;
    let capturedContentType: string | null = null;

    const updatedWithImage: AdminUserProfile = {
      ...profileFixture,
      profile: '/media/profiles/avatar.png',
    };

    globalThis.fetch = (input, init) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      const headers = new Headers(init?.headers);

      if (url.endsWith(AUTH_ENDPOINTS.PROFILE_IMAGE)) {
        capturedMethod = init?.method ?? '';
        capturedBody = init?.body;
        capturedContentType = headers.get('Content-Type');
        return Promise.resolve(jsonResponse('string', 200));
      }

      return Promise.resolve(jsonResponse({ data: updatedWithImage }, 200));
    };

    const file = new File([new Uint8Array([137, 80, 78, 71])], 'avatar.png', {
      type: 'image/png',
    });

    const result = await updateAdminProfileImage(file);
    assert.strictEqual(capturedMethod, 'PATCH');
    assert.strictEqual(capturedContentType, null);
    assert.ok(capturedBody instanceof FormData);
    const uploadedEntry = capturedBody.get('profile');
    assert.ok(uploadedEntry instanceof File);
    assert.strictEqual(uploadedEntry.name, 'avatar.png');
    assert.strictEqual(result.message, 'Profile image updated successfully.');
    assert.strictEqual(
      resolveProfileImageUrl(result.profile.profile),
      `${API_BASE_URL}/media/profiles/avatar.png`
    );
  });

  void it('changes password via POST /accounts/auth/password-change/ (201) and surfaces DRF field errors on failure', async () => {
    let capturedUrl = '';
    let capturedMethod = '';
    let capturedPayload: unknown;

    globalThis.fetch = (input, init) => {
      capturedUrl =
        typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      capturedMethod = init?.method ?? '';
      capturedPayload = typeof init?.body === 'string' ? (JSON.parse(init.body) as unknown) : null;
      return Promise.resolve(jsonResponse({ message: 'Password updated.' }, 201));
    };

    const okResult = await changeAdminPassword({
      old_password: 'oldPassword123',
      new_password: 'newPassword456',
    });
    assert.strictEqual(capturedUrl, `${API_BASE_URL}${AUTH_ENDPOINTS.PASSWORD_CHANGE}`);
    assert.strictEqual(capturedMethod, 'POST');
    assert.deepStrictEqual(capturedPayload, {
      old_password: 'oldPassword123',
      new_password: 'newPassword456',
    });
    assert.strictEqual(okResult.message, 'Password updated.');

    globalThis.fetch = () =>
      Promise.resolve(jsonResponse({ old_password: ['Old password is incorrect.'] }, 400));

    await assert.rejects(
      () =>
        changeAdminPassword({
          old_password: 'wrong',
          new_password: 'newPassword456',
        }),
      (err: unknown) => {
        assert.ok(err instanceof ApiError);
        assert.strictEqual(err.status, 400);
        assert.strictEqual(err.message, 'old password: Old password is incorrect.');
        return true;
      }
    );
  });

  void it('validates updateProfileSchema, changePasswordSchema, resolveProfileImageUrl, and extractAuthMutationMessage', () => {
    assert.strictEqual(resolveProfileImageUrl(null), null);
    assert.strictEqual(resolveProfileImageUrl('   '), null);
    assert.strictEqual(
      resolveProfileImageUrl('https://cdn.example.com/p.jpg'),
      'https://cdn.example.com/p.jpg'
    );
    assert.strictEqual(resolveProfileImageUrl('media/a.jpg'), `${API_BASE_URL}/media/a.jpg`);
    assert.strictEqual(
      extractAuthMutationMessage('string', 'Fallback message'),
      'Fallback message'
    );

    assert.strictEqual(
      updateProfileSchema.safeParse({
        full_name: 'Admin',
        phone: '+977 9800000000',
        gender: 'Male',
      }).success,
      true
    );

    assert.strictEqual(
      updateProfileSchema.safeParse({
        full_name: 'A',
        phone: '',
        gender: '',
      }).success,
      false
    );

    assert.strictEqual(
      updateProfileSchema.safeParse({
        full_name: 'Jane Doe',
        phone: '123',
        gender: '',
      }).success,
      false
    );

    const validImage = new File([new Uint8Array([1, 2, 3])], 'photo.png', { type: 'image/png' });
    const invalidFormat = new File([new Uint8Array([1, 2, 3])], 'doc.pdf', {
      type: 'application/pdf',
    });
    assert.strictEqual(profileImageFileSchema.safeParse(validImage).success, true);
    assert.strictEqual(profileImageFileSchema.safeParse(invalidFormat).success, false);

    const tooShort = changePasswordSchema.safeParse({
      old_password: 'secret',
      new_password: 'short',
      confirm_password: 'short',
    });
    assert.strictEqual(tooShort.success, false);

    const numericOnly = changePasswordSchema.safeParse({
      old_password: 'secret',
      new_password: '12345678',
      confirm_password: '12345678',
    });
    assert.strictEqual(numericOnly.success, false);

    const mismatched = changePasswordSchema.safeParse({
      old_password: 'secret',
      new_password: 'newsecret',
      confirm_password: 'different',
    });
    assert.strictEqual(mismatched.success, false);
    assert.strictEqual(
      getFirstFieldError([{ message: 'Passwords do not match' }]),
      'Passwords do not match'
    );
  });
});
