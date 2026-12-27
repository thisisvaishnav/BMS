import express from "express";
import { randomBytes, scrypt } from "node:crypto";

const publicUserSelect = { id: true, username: true } as const;
type PublicUser = { id: string; username: string };

// Only the public fields are returned by the database; callers cannot accidentally
// serialize stored credentials. This narrow interface also permits isolated tests.
type UserStore = {
  findMany(args: { select: typeof publicUserSelect }): PromiseLike<PublicUser[]>;
  create(args: {
    data: { username: string; password: string };
    select: typeof publicUserSelect;
  }): PromiseLike<PublicUser>;
};

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  // OWASP's scrypt alternative configuration: N=2^15, r=8, p=3.
  const params = { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };
  const key = await new Promise<Buffer>((resolve, reject) => {
    scrypt(password, salt, 64, params, (error, derivedKey) => {
      if (error) reject(error);
      else resolve(derivedKey);
    });
  });
  // Preserve parameters and salt so a future authentication endpoint can verify it.
  return `scrypt$32768$8$3$${salt.toString("hex")}$${key.toString("hex")}`;
}

export function createApp(users: UserStore): express.Express {
  const app = express();
  app.use(express.json());

  app.get("/", async (_req, res) => {
    const publicUsers = await users.findMany({ select: publicUserSelect });
    res.send({ users: publicUsers });
  });

  app.post("/signup", async (req, res) => {
    const { username, password } = req.body ?? {};
    if (
      typeof username !== "string" || !username.trim() ||
      typeof password !== "string" || !password || Buffer.byteLength(password) > 1024
    ) {
      res.status(400).json({ message: "Invalid username or password" });
      return;
    }

    try {
      const user = await users.create({
        data: { username, password: await hashPassword(password) },
        select: publicUserSelect,
      });
      res.status(201).json({ message: "User created successfully", user });
    } catch (error) {
      if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") {
        res.status(409).json({ message: "User already exists" });
        return;
      }
      res.status(500).json({ message: "Unable to create user" });
    }
  });

  return app;
}
