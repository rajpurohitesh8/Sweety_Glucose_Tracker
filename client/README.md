# Sweety client

The client is a React single-page application built with Vite and Tailwind CSS.

## Development

1. Run `npm install`.
2. Copy `.env.example` to `.env`. Set `VITE_API_URL` if the server is not running at `http://localhost:5000/api`.
3. Run `npm run dev` and open the local URL printed by Vite.

Run `npm run lint` to check the client and `npm run build` to create a production build in `dist/`. Deploy the contents of `dist/` to a static host configured to serve `index.html` for client-side routes. See the project [README](../README.md) for API, database, and production setup.
