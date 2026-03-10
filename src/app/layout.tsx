import React from 'react';
import type { Metadata, Viewport } from 'next';
import '@/scss/index.scss';

export const metadata: Metadata = {
	title: 'mediasoup demo',
	description: 'mediasoup demo - Cutting Edge WebRTC Video Conferencing',
};

export const viewport = {
	width: 'device-width',
	initialScale: 1,
	maximumScale: 1,
	userScalable: false,
};

export default function RootLayout({
	children,
}: {
	children: React.ReactNode;
}): React.ReactElement {
	return (
		<html lang="en">
			<head>
				<meta charSet="utf-8" />
				<script>{`
					window.localStorage.setItem('debug', '* -engine* -socket* -RIE* *WARN* *ERROR*');
				`}</script>
			</head>
			<body>
				<div id="mediasoup-demo-app-container">{children}</div>
				<div id="mediasoup-demo-app-media-query-detector"></div>
			</body>
		</html>
	);
}
