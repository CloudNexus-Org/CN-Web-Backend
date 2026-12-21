import type { Request, Response, NextFunction } from "express";
import { sendProductEnquiry } from "./product-enquiry.service.js";
import type {
  ProductEnquiryProduct,
  ProductEnquiryProductId,
  ProductEnquiryRequest,
} from "./product-enquiry.types.js";

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function isProductEnquiryProductId(
  value: unknown,
): value is ProductEnquiryProductId {
  return value === "hoodie" || value === "t-shirt";
}

function isOptionalString(value: unknown, maxLength: number): value is string | undefined {
  return value === undefined || (typeof value === "string" && value.length <= maxLength);
}

function parseProducts(value: unknown): ProductEnquiryProduct[] | null {
  if (!Array.isArray(value) || value.length < 1 || value.length > 10) {
    return null;
  }

  const products: ProductEnquiryProduct[] = [];
  for (const item of value) {
    if (!isRecord(item)) return null;

    const { productId, size, color, quantity } = item;
    if (
      !isProductEnquiryProductId(productId) ||
      typeof size !== "string" ||
      !size.trim() ||
      size.trim().length > 40 ||
      typeof color !== "string" ||
      !color.trim() ||
      color.trim().length > 40 ||
      typeof quantity !== "number" ||
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > 50
    ) {
      return null;
    }

    products.push({
      productId,
      size: size.trim(),
      color: color.trim(),
      quantity,
    });
  }

  return products;
}

export async function productEnquiryController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!isRecord(req.body)) {
      res.status(400).json({
        success: false,
        message: "A JSON request body is required",
      });
      return;
    }

    const { customerName, customerEmail, customerPhone, message } = req.body;
    const products = parseProducts(req.body.products);

    if (
      typeof customerName !== "string" ||
      !customerName.trim() ||
      customerName.trim().length > 120 ||
      typeof customerEmail !== "string" ||
      !emailRegex.test(customerEmail.trim()) ||
      customerEmail.trim().length > 254 ||
      !isOptionalString(customerPhone, 40) ||
      !isOptionalString(message, 5000) ||
      (typeof customerPhone === "string" &&
        customerPhone.trim().length > 0 &&
        customerPhone.trim().length < 7) ||
      !products
    ) {
      res.status(400).json({
        success: false,
        message:
          "Provide a valid name, email, optional phone/message, and 1-10 valid product selections",
      });
      return;
    }

    const result = await sendProductEnquiry({
      customerName: customerName.trim(),
      customerEmail: customerEmail.trim().toLowerCase(),
      customerPhone: customerPhone?.trim() || undefined,
      message: message?.trim() || undefined,
      products,
    });

    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}
