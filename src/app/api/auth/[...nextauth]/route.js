import NextAuth from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import dbConnect from "@/lib/mongodb";
import User from "@/models/User";
import bcrypt from "bcryptjs";

const NEXTAUTH_SECRET = process.env.NEXTAUTH_SECRET?.trim();
const NEXTAUTH_URL = process.env.NEXTAUTH_URL?.trim();

function normalizeCallbackUrl(url, baseUrl) {
  if (!url) return baseUrl;
  if (url.startsWith("/")) return `${baseUrl}${url}`;
  try {
    const parsedUrl = new URL(url);
    if (parsedUrl.origin === new URL(baseUrl).origin) return parsedUrl.toString();
  } catch {
    return baseUrl;
  }
  return baseUrl;
}

export const authOptions = {
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error("Please enter your email and password");
        }

        await dbConnect();
        const user = await User.findOne({
          email: credentials.email.trim().toLowerCase(),
        }).select("+password");

        if (!user) {
          throw new Error("No user found with this email. Please register first.");
        }

        if (!user.password) {
          throw new Error("This account uses a different sign-in method.");
        }

        const isValid = await bcrypt.compare(credentials.password, user.password);
        if (!isValid) {
          throw new Error("Invalid email or password");
        }

        return {
          id: user._id.toString(),
          email: user.email,
          name: user.name,
          role: user.role,
          image: user.avatar || null,
        };
      },
    }),
  ],

  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role || "user";
      }
      return token;
    },

    async session({ session, token }) {
      if (token && session.user) {
        session.user.id = token.id;
        session.user.role = token.role || "user";
      }
      return session;
    },

    async redirect({ url, baseUrl }) {
      return normalizeCallbackUrl(url, baseUrl);
    },
  },

  pages: {
    signIn: "/login",
    error: "/login",
  },

  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60,
  },

  secret: NEXTAUTH_SECRET,
  trustHost: true,
  debug: process.env.NODE_ENV !== "production",
  logger: {
    error(code, metadata) {
      console.error("[NEXTAUTH_ERROR]", code, metadata);
    },
    warn(code) {
      console.warn("[NEXTAUTH_WARN]", code);
    },
  },
};

if (process.env.NODE_ENV !== "production") {
  if (!NEXTAUTH_SECRET) {
    console.warn("[NEXTAUTH_CONFIG] NEXTAUTH_SECRET is missing.");
  }
  if (!NEXTAUTH_URL) {
    console.warn("[NEXTAUTH_CONFIG] NEXTAUTH_URL is missing.");
  }
}

const handler = NextAuth(authOptions);

export { handler as GET, handler as POST };
