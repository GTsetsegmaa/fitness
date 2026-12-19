// The login the end-to-end tests use. global-setup.ts creates it with a password that's random
// for every run, and global-teardown.ts deletes it afterwards. So no usable login is ever left
// behind, and none is written in this repo.
export const TEST_USER = { email: "e2e@example.test", name: "E2E" };

const PASSWORD_ENV = "E2E_TEST_PASSWORD";

/** Called once by global setup. Playwright passes process.env on to the test workers. */
export function setTestPassword(password: string) {
  process.env[PASSWORD_ENV] = password;
}

export function testPassword(): string {
  const password = process.env[PASSWORD_ENV];
  if (!password) throw new Error(`${PASSWORD_ENV} is not set: did global-setup.ts run?`);
  return password;
}
