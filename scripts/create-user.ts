// Creates the login, or resets its password if the email already exists.
//
//   npm run user:create -- you@example.com "Your Name"
//   docker compose run --rm migrate npm run user:create -- you@example.com "Your Name"   (on the VPS)
//
// The password is asked for twice and never echoed, so it stays out of your shell history and
// off the screen. Piped input works too (one answer per line), for scripts and CI.
import { createInterface } from "node:readline/promises";
import { closeDb } from "@/db";
import { getAuth, upsertUser } from "@/lib/auth";

// Like drizzle.config.ts: load .env on your machine; in Docker the environment is already set.
try {
  process.loadEnvFile(".env");
} catch {
  // no .env file: use the environment as-is
}

type Ask = (question: string, options?: { hidden?: boolean }) => Promise<string>;

/** At a terminal: visible questions through readline, hidden ones read key by key. */
const askAtTerminal: Ask = async (question, { hidden = false } = {}) => {
  if (!hidden) {
    const rl = createInterface({ input: process.stdin, output: process.stdout });
    try {
      return (await rl.question(question)).trim();
    } finally {
      rl.close();
    }
  }

  // Raw mode: the terminal hands over each key without printing it, and we print nothing back.
  process.stdout.write(question);
  const stdin = process.stdin;
  stdin.setRawMode(true);
  stdin.setEncoding("utf8");
  stdin.resume();
  return new Promise((resolve, reject) => {
    let value = "";
    const done = () => {
      stdin.off("data", onKey);
      stdin.setRawMode(false);
      stdin.pause();
      process.stdout.write("\n");
    };
    const onKey = (chunk: string) => {
      for (const key of chunk) {
        if (key === "\r" || key === "\n") {
          done();
          resolve(value.trim());
          return;
        }
        if (key === "\u0003" || key === "\u0004") {
          // Ctrl+C or Ctrl+D
          done();
          reject(new Error("Cancelled. Nothing was changed."));
          return;
        }
        if (key === "\u007f" || key === "\b") value = value.slice(0, -1); // backspace
        else value += key;
      }
    };
    stdin.on("data", onKey);
  });
};

/** Piped input: one answer per line. Reading lines from one buffered stream means lines that
 *  arrive before their question is asked aren't lost. Piped input is never echoed. */
function askFromPipe(): { ask: Ask; close: () => void } {
  const rl = createInterface({ input: process.stdin, terminal: false });
  const lines = rl[Symbol.asyncIterator]();
  return {
    ask: async (question, { hidden = false } = {}) => {
      process.stdout.write(question + (hidden ? "\n" : ""));
      const { value, done } = await lines.next();
      if (done) throw new Error("Input ended before every question was answered.");
      return value.trim();
    },
    close: () => rl.close(),
  };
}

async function main(ask: Ask) {
  const [emailArg, nameArg] = process.argv.slice(2);
  const email = emailArg || (await ask("Email: "));
  const name = nameArg || (await ask("Name: ")) || email;

  const password = await ask("Password (12+ characters): ", { hidden: true });
  const again = await ask("Same password again: ", { hidden: true });
  if (password !== again) throw new Error("The passwords don't match. Nothing was changed.");

  const result = await upsertUser(getAuth(), { email, name, password });
  console.log(
    result === "created"
      ? `Created ${email}. Log in at /login.`
      : `Reset the password for ${email}. Every device has been logged out.`,
  );
}

const pipe = process.stdin.isTTY ? undefined : askFromPipe();

// Fail unless main() gets all the way through.
process.exitCode = 1;
main(pipe?.ask ?? askAtTerminal)
  .then(() => {
    process.exitCode = 0;
  })
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
  })
  .finally(async () => {
    pipe?.close();
    await closeDb(); // close the database pool so the process can exit
  });
