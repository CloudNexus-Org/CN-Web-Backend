import { Resend } from "resend";
import { getAppConfig } from "../config/index.js";
import { AppError } from "../middleware/error-handler.js";
import { createLogger } from "../lib/logger.js";
import type {
  ProductEnquiryProduct,
  ProductEnquiryRequest,
} from "./product-enquiry.types.js";

const logger = createLogger("ProductEnquiryService");

const productNames = {
  hoodie: "Hoodie",
  "t-shirt": "T-shirt",
} as const;

export async function sendProductEnquiry(data: ProductEnquiryRequest) {
  const { resendApiKey, emailFrom, isProduction, toEmail } = getAppConfig();
  const from = isProduction ? emailFrom : "onboarding@resend.dev";

  if (!resendApiKey || !from || !toEmail) {
    throw new AppError(503, "Email service is not configured");
  }

  const productsText = data.products
    .map(
      (product) =>
        `- ${productNames[product.productId]} | Size: ${product.size} | Color: ${product.color} | Quantity: ${product.quantity}`,
    )
    .join("\n");
  const productsHtml = data.products.map(renderProductRow).join("");
  const totalQuantity = data.products.reduce(
    (total, product) => total + product.quantity,
    0,
  );
  const customerMessage = data.message?.trim();
  const subject = `Product enquiry: ${data.products
    .map((product) => productNames[product.productId])
    .join(", ")}`;
  const text = [
    "New product enquiry",
    `Name: ${data.customerName}`,
    `Email: ${data.customerEmail}`,
    `Phone: ${data.customerPhone || "Not provided"}`,
    "",
    "Requested products:",
    productsText,
    "",
    `Total quantity: ${totalQuantity}`,
    `Message: ${customerMessage || "Not provided"}`,
  ].join("\n");

  const resend = new Resend(resendApiKey);
  const { data: response, error } = await resend.emails.send({
    from,
    to: toEmail,
    subject,
    text,
    html: `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
</head>
<body style="margin:0;padding:24px;background:#f3f6f8;font-family:Arial,Helvetica,sans-serif;color:#111">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:650px;margin:auto;background:#fff;border-radius:12px;overflow:hidden">
    <tr>
      <td style="background:#6DC0EC;padding:24px;text-align:center">
        <h1 style="margin:0;font-size:26px">CloudNexus</h1>
        <p style="margin:8px 0 0">New Product Enquiry</p>
      </td>
    </tr>
    <tr>
      <td style="padding:24px">
        <h2 style="margin:0 0 12px;font-size:20px">Customer Information</h2>
        <p style="line-height:1.7">
          <strong>Name:</strong> ${escapeHtml(data.customerName)}<br />
          <strong>Email:</strong> ${escapeHtml(data.customerEmail)}<br />
          <strong>Phone:</strong> ${escapeHtml(data.customerPhone || "Not provided")}
        </p>
        <h2 style="margin:24px 0 12px;font-size:20px">Requested Products</h2>
        <table role="presentation" width="100%" cellpadding="10" cellspacing="0" style="border-collapse:collapse;font-size:14px">
          <thead>
            <tr style="background:#6DC0EC">
              <th align="left">Product</th>
              <th align="left">Size</th>
              <th align="left">Color</th>
              <th align="right">Quantity</th>
            </tr>
          </thead>
          <tbody>${productsHtml}</tbody>
        </table>
        <p style="padding:14px;background:#eaf7fd;border-radius:8px">
          <strong>Total quantity:</strong> ${totalQuantity}
        </p>
        <h2 style="margin:24px 0 12px;font-size:18px">Customer Message</h2>
        <p style="padding:14px;background:#f3f6f8;border-left:4px solid #6DC0EC;line-height:1.6">
          ${
            customerMessage
              ? escapeHtml(customerMessage).replace(/\r?\n/g, "<br />")
              : "Not provided"
          }
        </p>
        <p style="text-align:center;margin-top:28px">
          <a href="mailto:${encodeURIComponent(data.customerEmail)}" style="display:inline-block;background:#6DC0EC;color:#111;padding:12px 24px;text-decoration:none;border-radius:6px;font-weight:bold">
            Contact Customer
          </a>
        </p>
      </td>
    </tr>
    <tr>
      <td style="background:#111;padding:18px;text-align:center;color:#fff">
        Product enquiry notification from CloudNexus
      </td>
    </tr>
  </table>
</body>
</html>`,
  });

  if (error) {
    logger.error("Resend email delivery failed", error);
    throw new AppError(
      502,
      `Resend rejected the email: ${error.message || "Unknown provider error"}`,
    );
  }

  return {
    success: true,
    message: "Product enquiry sent successfully",
    emailId: response?.id,
  };
}

function renderProductRow(product: ProductEnquiryProduct): string {
  return `
    <tr style="border-bottom:1px solid #e5e7eb">
      <td style="padding:10px">${escapeHtml(productNames[product.productId])}</td>
      <td style="padding:10px">${escapeHtml(product.size)}</td>
      <td style="padding:10px">${escapeHtml(product.color)}</td>
      <td align="right" style="padding:10px">${product.quantity}</td>
    </tr>`;
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };

    return entities[char];
  });
}
