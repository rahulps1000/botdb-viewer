/** Compiles each page once, so the first tests don't time out waiting for the dev server. */
export default async function warmUp() {
  const url = "http://localhost:3100";
  const pages = ["/", "/viewer", "/how-to-use", "/about", "/privacy"];
  await Promise.all([...pages.map((path) => fetch(url + path)), fetch(`${url}/api/db`, { method: "POST" })]);
}
