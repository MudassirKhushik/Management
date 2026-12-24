import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import bcrypt from "bcryptjs";
import { prisma } from "@/src/lib/prisma";
import { getSubscriptionState } from "@/src/lib/subscription";

const googleConfigured = !!process.env.GOOGLE_CLIENT_ID && !!process.env.GOOGLE_CLIENT_SECRET;

// Only thrown AFTER the password was verified, so it never reveals to a
// stranger whether an account exists. The login page reads `code`.
class AccountSuspended extends CredentialsSignin {
  code = "suspended";
}
class PaymentOverdue extends CredentialsSignin {
  code = "payment_overdue";
}

export const { handlers, signIn, signOut, auth } = NextAuth({
  session: { strategy: "jwt" },
  pages: { signIn: "/portal/login" },
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "text" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        try {
          const email = String(credentials?.email ?? "").trim();
          const password = String(credentials?.password ?? "");
          if (!email || !password) return null;

          // Case-insensitive so "Agency@Mail.com" and "agency@mail.com" are the same login.
          const user = await prisma.user.findFirst({
            where: { email: { equals: email, mode: "insensitive" } },
            include: { agency: true },
          });
          if (!user) return null;

          const valid = await bcrypt.compare(password, user.passwordHash);
          if (!valid) return null;

          // Suspended agencies cannot sign in. (Super Admin has no agency.)
          if (!user.isSuperAdmin) {
            if (!user.agency || !user.agency.isActive) throw new AccountSuspended();
            if (getSubscriptionState(user.agency.subscriptionDueAt).status === "locked") {
              throw new PaymentOverdue();
            }
          }

          return {
            id: user.id,
            email: user.email,
            isSuperAdmin: user.isSuperAdmin,
            agencyId: user.agencyId,
            agencySlug: user.agency?.slug || null,
            agencyName: user.agency?.name || null,
            agencyColor: user.agency?.primaryColor || null,
            agencyLogoUrl: user.agency?.logoUrl || null,
          };
        } catch (error) {
          if (error instanceof CredentialsSignin) throw error;
          // Log the message only — never credentials, hashes or full form data.
          console.error("[auth] authorize failed:", (error as Error)?.message);
          return null;
        }
      },
    }),
    ...(googleConfigured
      ? [
          Google({
            clientId: process.env.GOOGLE_CLIENT_ID,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET,
          }),
        ]
      : []),
  ],
  callbacks: {
    async signIn({ user, account }) {
      if (account?.provider === "google") {
        const existing = await prisma.user.findFirst({
          where: { email: { equals: user.email!, mode: "insensitive" } },
          include: { agency: true },
        });
        if (!existing) return false;
        if (!existing.isSuperAdmin && (!existing.agency || !existing.agency.isActive)) return false;
        if (
          !existing.isSuperAdmin &&
          getSubscriptionState(existing.agency!.subscriptionDueAt).status === "locked"
        ) {
          return false;
        }
        return true;
      }
      return true;
    },

    async jwt({ token, user, account }) {
      if (user && account?.provider !== "google") {
        const u = user as any;
        token.isSuperAdmin = u.isSuperAdmin;
        token.agencyId = u.agencyId;
        token.agencySlug = u.agencySlug;
        token.agencyName = u.agencyName;
        token.agencyColor = u.agencyColor;
        token.agencyLogoUrl = u.agencyLogoUrl;
      }

      if (account?.provider === "google" && token.email) {
        const dbUser = await prisma.user.findFirst({
          where: { email: { equals: token.email, mode: "insensitive" } },
          include: { agency: true },
        });
        if (dbUser) {
          token.isSuperAdmin = dbUser.isSuperAdmin;
          token.agencyId = dbUser.agencyId;
          token.agencySlug = dbUser.agency?.slug || null;
          token.agencyName = dbUser.agency?.name || null;
          token.agencyColor = dbUser.agency?.primaryColor || null;
          token.agencyLogoUrl = dbUser.agency?.logoUrl || null;
        }
      }

      return token;
    },

    async session({ session, token }) {
      const s = session as any;
      if (s.user) {
        s.user.isSuperAdmin = token.isSuperAdmin as boolean;
        s.user.agencyId = token.agencyId as string | null;
        s.user.agencySlug = token.agencySlug as string | null;
        s.user.agencyName = token.agencyName as string | null;
        s.user.agencyColor = token.agencyColor as string | null;
        s.user.agencyLogoUrl = token.agencyLogoUrl as string | null;
      }
      return session;
    },
  },
});
