import argon2 from "argon2";

export async function hashPassword(plainPassword: string): Promise<string> {
  return argon2.hash(plainPassword, {
    type: argon2.argon2id,
    memoryCost: 65536,
    timeCost: 3,
    parallelism: 1,
  });
}

export async function verifyPassword(
  storedHash: string | null | undefined,
  plainPassword: string,
): Promise<boolean> {
  if (!storedHash || !storedHash.startsWith("$argon2")) {
    return false;
  }
  try {
    return await argon2.verify(storedHash, plainPassword);
  } catch {
    return false;
  }
}
