import { Router } from "express";
import { productEnquiryController } from "./product-enquiry.controller.js";
import { RateLimiter } from "../middleware/rate-limiter.js";

const router = Router();
const productEnquiryRateLimiter = new RateLimiter(60 * 1000, 5).middleware();

router.post("/", productEnquiryRateLimiter, productEnquiryController);

export default router;
