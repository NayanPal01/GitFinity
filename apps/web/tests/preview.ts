import { preview } from "vite";

// Close the HTTP server directly, including on Windows where a shell can leave child processes alive.
export default async function startPreview() {
  const server = await preview({ preview: { port: 4173, strictPort: true } });
  return async () => { await server.close(); };
}
