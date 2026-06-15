import { Request, Response, NextFunction } from "express";
import { verifyToken } from "@clerk/backend";

// Extend Express Request type to attach the user ID
export interface AuthenticatedRequest extends Request {
  userId?: string;
}

const clerkSecretKey = process.env.CLERK_SECRET_KEY;
const isPlaceholderKey = !clerkSecretKey || clerkSecretKey.startsWith("sk_test_placeholder");

export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    // If Clerk is not set up and we are in dev, use a test fallback user ID
    if (isPlaceholderKey) {
      console.warn("⚠️ [Auth] Using dev mock user ID 'user_test_merlin' (Clerk keys not set)");
      req.userId = "user_test_merlin";
      next();
      return;
    }

    res.status(401).json({ error: "Unauthorized: Missing or malformed Bearer token" });
    return;
  }

  const token = authHeader.split(" ")[1];

  try {
    if (!isPlaceholderKey) {
      const decoded = await verifyToken(token, {
        secretKey: clerkSecretKey,
      });
      req.userId = decoded.sub; // Clerk User ID is in the "sub" claim
      next();
    } else {
      // Keys are missing but a token was sent, or placeholder mode is on
      console.warn("⚠️ [Auth] Bypassing verification - using dev mock user ID 'user_test_merlin'");
      req.userId = "user_test_merlin";
      next();
    }
  } catch (error: any) {
    console.error("❌ [Auth] Clerk Token verification failed:", error.message || error);
    res.status(401).json({ error: "Unauthorized: Invalid token" });
  }
}
