/**
 * Fills the database with demo accounts, teams and sample issues.
 * Run with: npm run db:seed   (safe to run again - it skips anything that exists)
 */
import "dotenv/config";
import { db, pool } from "./db.js";
import { storage, type IssueStatus } from "./storage.js";
import { hashPassword } from "./auth.js";
import { teams, type User } from "../shared/schema.js";

const DEMO_PASSWORD = "password123";

const demoUsers = [
  { username: "admin", email: "admin@civicfix.demo", name: "City Admin", role: "admin" as const },
  { username: "authority", email: "authority@civicfix.demo", name: "Ward Officer", role: "authority" as const },
  { username: "citizen", email: "citizen@civicfix.demo", name: "Demo Citizen", role: "citizen" as const },
];

const demoTeams = [
  { name: "Roads & Potholes Team", department: "Public Works", contactPerson: "R. Patil", contactEmail: "roads@city.demo" },
  { name: "Street Lighting Team", department: "Electrical", contactPerson: "S. Khan", contactEmail: "lights@city.demo" },
  { name: "Solid Waste Team", department: "Sanitation", contactPerson: "M. Iyer", contactEmail: "waste@city.demo" },
  { name: "Animal Welfare Team", department: "Health", contactPerson: "A. Desai", contactEmail: "animals@city.demo" },
  { name: "Wall Cleaning Team", department: "Beautification", contactPerson: "K. Shah", contactEmail: "walls@city.demo" },
];

const demoIssues: {
  category: "pothole" | "streetlight" | "graffiti" | "dead_animal" | "garbage";
  title: string;
  description: string;
  address: string;
  flow: IssueStatus[];
  team?: number;
}[] = [
  {
    category: "pothole",
    title: "Large pothole near bus stop",
    description: "Deep pothole in the left lane causing two-wheelers to swerve. Gets worse when it rains.",
    address: "SV Road, Andheri West, Mumbai",
    flow: ["reviewed", "assigned", "in_progress"],
    team: 0,
  },
  {
    category: "streetlight",
    title: "Street light not working for a week",
    description: "Lamp post outside building no. 12 is completely off, the lane is dark at night.",
    address: "Linking Road, Bandra West, Mumbai",
    flow: ["reviewed", "assigned", "resolved"],
    team: 1,
  },
  {
    category: "garbage",
    title: "Garbage not collected",
    description: "Overflowing bin at the corner, not cleared for 4 days and attracting stray animals.",
    address: "Sion Circle, Sion, Mumbai",
    flow: ["reviewed", "assigned", "delayed"],
    team: 2,
  },
  {
    category: "graffiti",
    title: "Graffiti on school compound wall",
    description: "Spray paint on the newly painted wall of the municipal school.",
    address: "FC Road, Shivajinagar, Pune",
    flow: [],
  },
  {
    category: "dead_animal",
    title: "Dead dog on the roadside",
    description: "Carcass lying near the footpath since morning.",
    address: "Ghatkopar East, Mumbai",
    flow: ["reviewed"],
  },
];

async function getOrCreateUser(u: (typeof demoUsers)[number]): Promise<User> {
  const existing = await storage.getUserByEmail(u.email);
  if (existing) return existing;
  return storage.createUser({ ...u, password: await hashPassword(DEMO_PASSWORD) });
}

async function main() {
  const [admin, authority, citizen] = await Promise.all(demoUsers.map(getOrCreateUser));
  console.log("✅ Demo users ready");

  let allTeams = await storage.getTeams();
  if (allTeams.length === 0) {
    await db.insert(teams).values(demoTeams);
    allTeams = await storage.getTeams();
    console.log(`✅ Created ${allTeams.length} teams`);
  }
  const teamByName = new Map(allTeams.map((t) => [t.name, t]));

  const { total } = await storage.getIssues({ userId: citizen.id });
  if (total > 0) {
    console.log("ℹ️  Sample issues already exist - skipping");
  } else {
    for (const item of demoIssues) {
      const issue = await storage.createIssue(citizen.id, {
        category: item.category,
        title: item.title,
        description: item.description,
        address: item.address,
      });

      for (const status of item.flow) {
        if (status === "assigned" && item.team !== undefined) {
          const team = teamByName.get(demoTeams[item.team].name)!;
          await storage.assignIssue({ issueId: issue.id, teamId: team.id, assignedBy: authority.id }, team.name);
        } else if (status === "delayed") {
          await storage.recordDelayReason(issue.id, "Collection vehicle under repair");
          await storage.updateIssueStatus(issue.id, "delayed", authority.id, "Issue delayed: collection vehicle under repair");
        } else if (status === "in_progress") {
          const eta = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString();
          await storage.updateIssueStatus(issue.id, "in_progress", authority.id, "Repair work started", eta);
        } else {
          if (status === "resolved") await storage.markAssignmentComplete(issue.id);
          await storage.updateIssueStatus(issue.id, status, authority.id);
        }
      }

      await storage.createNotification({
        userId: authority.id,
        issueId: issue.id,
        status: "reported",
        message: `New ${item.category.replace("_", " ")} issue reported: ${item.title}`,
      });
    }
    console.log(`✅ Created ${demoIssues.length} sample issues`);
  }

  console.log(`\nDemo logins (password: ${DEMO_PASSWORD})`);
  for (const u of [admin, authority, citizen]) console.log(`  ${u.role.padEnd(9)} ${u.email}`);
}

main()
  .catch((err) => {
    console.error("❌ Seeding failed:", err);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
