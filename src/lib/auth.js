import { betterAuth } from "better-auth";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { MongoClient, ObjectId } from "mongodb";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { jwt } from "better-auth/plugins";

// import { Resend } from 'resend';

const client = new MongoClient(process.env.BETTER_AUTH_DB_URL);
const db = client.db("equipmentRentalDB");
const usersCollection = db.collection("user");

// const resend = new Resend(process.env.BETTER_AUTH_RESEND_API_KEY);

function validatePasswordRules(password) {
  const value = typeof password === "string" ? password : "";
  if (value.length < 6) {
    return "Password must be at least 6 characters long.";
  }
  if (!/[A-Z]/.test(value)) {
    return "Password must contain at least one uppercase letter (A-Z).";
  }
  if (!/[a-z]/.test(value)) {
    return "Password must contain at least one lowercase letter (a-z).";
  }
  return "";
}

function isSuspendedUser(user) {
  return String(user?.status || "").toLowerCase() === "suspended";
}

async function findUserById(userId) {
  if (!userId) return null;
  const oid =
    userId instanceof ObjectId
      ? userId
      : typeof userId === "string" && ObjectId.isValid(userId)
      ? new ObjectId(userId)
      : null;
  if (oid) {
    return usersCollection.findOne({ _id: oid });
  }
  return usersCollection.findOne({ id: userId });
}

export const auth = betterAuth({
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 6,
    maxPasswordLength: 128,
  },
  socialProviders: {
    google: {
      clientId: process.env.BETTER_AUTH_GOOGLE_CLIENT_ID,
      clientSecret: process.env.BETTER_AUTH_GOOGLE_CLIENT_SECRET,
    },
    github: {
      clientId: process.env.BETTER_AUTH_GITHUB_CLIENT_ID,
      clientSecret: process.env.BETTER_AUTH_GITHUB_CLIENT_SECRET,
    },
  },
  database: mongodbAdapter(db, {
    client,
  }),
  user: {
    additionalFields: {
      role: {
        type: "string",
        required: false,
        defaultValue: "Customer",
        input: false,
      },
    },
  },
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path === "/sign-up/email") {
        const passwordError = validatePasswordRules(ctx.body?.password);
        if (passwordError) {
          throw new APIError("BAD_REQUEST", { message: passwordError });
        }
      }

      if (ctx.path === "/sign-in/email") {
        const email = String(ctx.body?.email || "").trim().toLowerCase();
        if (!email) return;

        const user = await usersCollection.findOne({ email });
        if (isSuspendedUser(user)) {
          throw new APIError("FORBIDDEN", {
            message:
              "Your account has been suspended. Please contact an administrator.",
          });
        }
      }
    }),
  },
  databaseHooks: {
    session: {
      create: {
        before: async (session) => {
          let user = null;
          try {
            user = await findUserById(session?.userId);
          } catch {
            user = null;
          }

          if (isSuspendedUser(user)) {
            throw new APIError("FORBIDDEN", {
              message:
                "Your account has been suspended. Please contact an administrator.",
            });
          }
        },
      },
    },
  },
  plugins: [jwt()],
  session: {
    cookieCache: {
      enabled: true, // Enable caching session in cookie (default: `false`)
      maxAge: 300, // 5 minutes
      strategy: "jwt",
    },
  },
});
