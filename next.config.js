/** @type {import('next').NextConfig} */
const nextConfig = {
	reactStrictMode: true,
	turbopack: {},
	env: {
		VITE_LISTEN_PORT: '3001',
	},
};

module.exports = nextConfig;



