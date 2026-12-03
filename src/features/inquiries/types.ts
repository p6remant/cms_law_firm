export interface InquiryContactData {
  name: string;
  email: string;
  phone?: string | null;
  message: string;
}

export interface Inquiry {
  id: number;
  data: InquiryContactData;
  created_at: string;
}

export interface InquiryListQueryParams {
  page?: number;
  page_size?: number;
}

export interface InquiryListResponse {
  total: number;
  next: string | null;
  previous: string | null;
  data: Inquiry[];
}
