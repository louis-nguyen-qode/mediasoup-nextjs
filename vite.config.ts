import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig(async () => {
	const port = Number(process.env.VITE_LISTEN_PORT) || 3001;

	return {
		plugins: [react()],
		build: {
			chunkSizeWarningLimit: Infinity,
		},
		server: {
			host: "0.0.0.0",
			port,
			allowedHosts: [
				"louis.internal.qode.world"
			]
		},
		resolve: {
		},
	};
});
