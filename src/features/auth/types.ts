export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponseData {
  access_token: string;
  email: string;
  refresh_token?: string;
}

export interface LoginResponse {
  data: LoginResponseData;
  message: string;
}

export interface LogoutResponse {
  message: string;
}

export interface RefreshTokenRequest {
  refresh_token: string;
}

export interface RefreshTokenResponseData {
  access_token: string;
  refresh_token?: string;
}

export interface RefreshTokenResponse {
  data: RefreshTokenResponseData;
  message: string;
}

export interface AdminUserProfile {
  id: string;
  email: string;
  full_name: string;
  phone: string;
  status: string;
  profile: string | null;
  birth_date?: string | null;
  gender: string | null;
  date_joined: string;
}

export interface ProfileDetailResponse {
  data: AdminUserProfile;
  message?: string;
}

export interface UpdateProfileInput {
  full_name: string;
  phone: string;
  gender: string;
}

export interface UpdateAdminProfileRequest {
  full_name: string;
  phone: string;
  gender?: string | null;
}

export interface ChangeAdminPasswordRequest {
  old_password: string;
  new_password: string;
}

export interface ProfileMutationPayload {
  data?: Partial<AdminUserProfile> | null;
  message?: string;
  detail?: string;
}

export type ProfileMutationResponse = string | ProfileMutationPayload | null | undefined;
