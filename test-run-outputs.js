const { PrismaClient } = require("./src/generated/prisma/client");
const { Pool } = require("pg");
const { PrismaPg } = require("@prisma/adapter-pg");
require("dotenv").config();

const connectionString = process.env.DATABASE_URL;
const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  try {
    console.log("Fetching latest run from database...");
    const latestRun = await prisma.workflowRun.findFirst({
      orderBy: {
        createdAt: "desc"
      }
    });

    if (!latestRun) {
      console.log("No runs found in database!");
      return;
    }

    console.log("\n==================================================");
    console.log(`Run ID: ${latestRun.id}`);
    console.log(`Status: ${latestRun.status}`);
    console.log(`Trigger Run ID: ${latestRun.triggerRunId}`);
    console.log("==================================================");
    console.log("Node Results JSON:");
    console.log(JSON.stringify(latestRun.nodeResults, null, 2));
    console.log("==================================================");

  } catch (err) {
    console.error("Failed to query run:", err);
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
}

main();
