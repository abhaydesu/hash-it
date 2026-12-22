-- CreateEnum
CREATE TYPE "ProfileSite" AS ENUM ('LEETCODE', 'CODEFORCES');

-- CreateTable
CREATE TABLE "LinkedProfile" (
    "userId" TEXT NOT NULL,
    "site" "ProfileSite" NOT NULL,
    "handle" TEXT NOT NULL,
    "data" JSONB NOT NULL,
    "fetchedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LinkedProfile_pkey" PRIMARY KEY ("userId","site")
);

-- AddForeignKey
ALTER TABLE "LinkedProfile" ADD CONSTRAINT "LinkedProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
