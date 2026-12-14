// Idempotent startup migration for data created by IssueHub v1.
import User from "../models/User.js";
import Issue from "../models/Issue.js";

export async function migrateLegacyData() {
  // v1 users logged in by email and had no username.
  const users = await User.updateMany(
    { username: { $exists: false }, email: { $type: "string", $ne: "" } },
    [{ $set: { username: { $toLower: "$email" } } }]
  );
  // Drop v1 indexes (e.g. unique email) that no longer match the schema.
  await User.syncIndexes();
  await Issue.syncIndexes();
  // v1 issues had no title or priority.
  const issues = await Issue.updateMany({ title: { $exists: false } }, [
    {
      $set: {
        title: { $ifNull: ["$problemType", "Untitled report"] },
        priority: { $ifNull: ["$priority", "Medium"] },
        anonymous: { $ifNull: ["$anonymous", false] },
      },
    },
  ]);
  if (users.modifiedCount || issues.modifiedCount) {
    console.log(`Migrated ${users.modifiedCount} legacy user(s) and ${issues.modifiedCount} legacy issue(s).`);
  }
}
