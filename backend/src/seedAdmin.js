// Create an admin, or reset the password of an existing user and make them admin.
// Usage: npm run seed:admin   (asks for username, email and password in the terminal)
import readline from "node:readline";
import mongoose from "mongoose";
import connectDB from "./db/connection.js";
import { User } from "./models/user.model.js";

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
// Async iterator buffers lines, so input typed (or piped) before a prompt is not lost
const lines = rl[Symbol.asyncIterator]();
let muted = false;
const write = rl._writeToOutput.bind(rl);
rl._writeToOutput = (text) => !muted && write(text); // hides typed password characters

const readLine = async () => {
  const { value, done } = await lines.next();
  if (done) throw new Error("Input ended");
  return value;
};

const ask = async (question) => {
  process.stdout.write(question);
  return (await readLine()).trim();
};

const askHidden = async (question) => {
  process.stdout.write(question);
  muted = true;
  try {
    return await readLine();
  } finally {
    muted = false;
    process.stdout.write("\n");
  }
};

const main = async () => {
  await connectDB();

  const username = (await ask("Admin username: ")).toLowerCase();
  if (username.length < 3) throw new Error("Username must be at least 3 characters");

  let user = await User.findOne({ username });
  if (user) {
    const answer = await ask(`User "${username}" exists (role: ${user.role}). Reset password and make admin? (y/N): `);
    if (answer.toLowerCase() !== "y") throw new Error("Cancelled");
  } else {
    const email = await ask("Email: ");
    if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error("Invalid email");
    user = new User({ username, email });
  }

  const password = await askHidden("Password (min 8 chars): ");
  if (password.length < 8) throw new Error("Password must be at least 8 characters");
  if ((await askHidden("Repeat password: ")) !== password) throw new Error("Passwords do not match");

  user.role = "admin";
  user.password = password; // hashed by the pre("save") hook
  await user.save();

  console.log(`\nAdmin "${username}" is ready. Log in at /login`);
};

main()
  .catch((err) => {
    console.error("\nFailed:", err.message);
    process.exitCode = 1;
  })
  .finally(() => {
    rl.close();
    mongoose.disconnect();
  });
