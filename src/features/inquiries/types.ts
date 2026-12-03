export interface InquiryContactData {
  name: string;
  email: string;
  phone?: string | null;
  message: string;
}

export interface Inquiry {
  id: number;
  data: InquiryContactData;
  replied: boolean;
  created_at: string;
}

export interface InquiryPatchPayload {
  replied: boolean;
}

export type InquiryOrder = 1 | -1;

export interface InquiryListQueryParams {
  page?: number;
  page_size?: number;
  order_by?: InquiryOrder;
  search?: string;
  replied?: boolean;
}

export interface InquiryListResponse {
  total: number;
  next: string | null;
  previous: string | null;
  data: Inquiry[];
}
