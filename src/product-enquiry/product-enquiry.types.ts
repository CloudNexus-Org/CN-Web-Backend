export type ProductEnquiryProductId = "hoodie" | "t-shirt";

export interface ProductEnquiryProduct {
  productId: ProductEnquiryProductId;
  size: string;
  color: string;
  quantity: number;
}

export interface ProductEnquiryRequest {
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  message?: string;
  products: ProductEnquiryProduct[];
}
