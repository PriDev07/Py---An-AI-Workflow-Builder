import { auth, currentUser } from "@clerk/nextjs/server";
import { prisma } from "./prisma";

export async function getOrCreateUser() {
  const { userId } = await auth();
  if (!userId) {
    throw new Error("Unauthorized");
  }

  let dbUser = await prisma.user.findUnique({
    where: { clerkId: userId },
  });

  if (!dbUser) {
    const user = await currentUser();
    const email = user?.emailAddresses[0]?.emailAddress || "no-email@clerk.com";
    
    dbUser = await prisma.user.create({
      data: {
        clerkId: userId,
        email,
      },
    });
  }

  return dbUser;
}
