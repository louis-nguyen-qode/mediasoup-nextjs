'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import UrlParse from 'url-parse';
import { Provider } from 'react-redux';
import {
	applyMiddleware as applyReduxMiddleware,
	createStore as createReduxStore,
} from 'redux';
import thunk from 'redux-thunk';
import randomString from 'random-string';
import Logger from '@/Logger';
import * as utils from '@/utils';
import randomName from '@/randomName';
import deviceInfo from '@/deviceInfo';
import RoomClient from '@/RoomClient';
import RoomContext from '@/RoomContext';
import * as cookiesManager from '@/cookiesManager';
import * as stateActions from '@/redux/stateActions';
import reducers from '@/redux/reducers';
import Room from '@/components/Room';

const logger = new Logger();
const reduxMiddlewares = [thunk];

let store = createReduxStore(
	reducers,
	undefined,
	applyReduxMiddleware(...reduxMiddlewares)
);

let roomClient: RoomClient;

export default function Page(): React.ReactElement {
	const router = useRouter();
	const initializationRef = useRef(false);
	const [isReady, setIsReady] = useState(false);

	useEffect(() => {
		if (initializationRef.current) return;
		initializationRef.current = true;

		const initialize = async () => {
			try {
				logger.debug('Initializing...');

				// Initialize utils
				await utils.initialize();

				// Make store available globally for debugging
				(window as any).STORE = store;

				RoomClient.init({ store });

				// Make run available globally
				(window as any).RUN = run;

				// Run the room client
				run();
			} catch (error) {
				logger.error('Initialization error:', error);
			}
		};

		initialize();
	}, []);

	async function run() {
		logger.debug('run() [environment:%s]', process.env.NODE_ENV);

		if ((window as any).CLIENT) {
			(window as any).CLIENT.close();
			(window as any).CLIENT = undefined;
			(window as any).CC = undefined;
		}

		const urlParser = new UrlParse(window.location.href, true);
		const peerId = randomString({ length: 8 }).toLowerCase();
		let roomId = urlParser.query.roomId as string;
		let displayName =
			(urlParser.query.displayName as string) ||
			(cookiesManager.getUser() || {}).displayName;
		const handlerName =
			(urlParser.query.handlerName as string) ||
			(urlParser.query.handler as string);
		const forceTcp = urlParser.query.forceTcp === 'true';
		const produce = urlParser.query.produce !== 'false';
		const consume = urlParser.query.consume !== 'false';
		const mic = urlParser.query.mic !== 'false';
		const webcam =
			urlParser.query.webcam === 'true'
				? true
				: urlParser.query.webcam === 'false'
					? false
					: undefined;
		const datachannel = urlParser.query.datachannel !== 'false';
		const preferLocalCodecsOrder =
			urlParser.query.preferLocalCodecsOrder === 'true';
		const forcePCMA = urlParser.query.forcePCMA === 'true';
		const forceVP8 = urlParser.query.forceVP8 === 'true';
		const forceH264 = urlParser.query.forceH264 === 'true';
		const forceVP9 = urlParser.query.forceVP9 === 'true';
		const forceAV1 = urlParser.query.forceAV1 === 'true';
		const enableWebcamLayers =
			urlParser.query.enableWebcamLayers !== 'false';
		const enableSharingLayers =
			urlParser.query.enableSharingLayers !== 'false';
		const webcamScalabilityMode =
			urlParser.query.webcamScalabilityMode as string;
		const sharingScalabilityMode =
			urlParser.query.sharingScalabilityMode as string;
		const numWebcamSimulcastStreams = urlParser.query
			.numWebcamSimulcastStreams
			? Number(urlParser.query.numWebcamSimulcastStreams)
			: 3;
		const numSharingSimulcastStreams = urlParser.query
			.numSharingSimulcastStreams
			? Number(urlParser.query.numSharingSimulcastStreams)
			: 3;
		const videoContentHint = urlParser.query.videoContentHint as string;
		const screenSharing4K = urlParser.query.screenSharing4K === 'true';
		const info = urlParser.query.info === 'true';
		const stats = urlParser.query.stats === 'true';
		const externalVideo = urlParser.query.externalVideo === 'true';
		const throttleSecret = urlParser.query.throttleSecret as string;
		const e2eKey = urlParser.query.e2eKey as string;
		const consumerReplicas = urlParser.query.consumerReplicas as string;
		const usePipeTransports =
			urlParser.query.usePipeTransports === 'true';

		if (info) {
			(window as any).SHOW_INFO = true;
		}

		if (throttleSecret) {
			(window as any).NETWORK_THROTTLE_SECRET = throttleSecret;
		}

		if (!roomId) {
			roomId = randomString({ length: 8 }).toLowerCase();

			urlParser.query.roomId = roomId;
			router.push(urlParser.toString());
		}

		// Get the effective/shareable Room URL.
		const roomUrlParser = new UrlParse(window.location.href, true);

		for (const key of Object.keys(roomUrlParser.query)) {
			// Don't keep some custom params.
			switch (key) {
				case 'roomId':
				case 'handlerName':
				case 'handler':
				case 'forceTcp':
				case 'produce':
				case 'consume':
				case 'mic':
				case 'webcam':
				case 'datachannel':
				case 'preferLocalCodecsOrder':
				case 'forcePCMA':
				case 'forceVP8':
				case 'forceH264':
				case 'forceVP9':
				case 'forceAV1':
				case 'enableWebcamLayers':
				case 'enableSharingLayers':
				case 'webcamScalabilityMode':
				case 'sharingScalabilityMode':
				case 'numWebcamSimulcastStreams':
				case 'numSharingSimulcastStreams':
				case 'videoContentHint':
				case 'screenSharing4K':
				case 'info':
				case 'stats':
				case 'externalVideo':
				case 'throttleSecret':
				case 'e2eKey':
				case 'consumerReplicas':
				case 'usePipeTransports': {
					break;
				}

				default: {
					delete roomUrlParser.query[key];
				}
			}
		}
		// Remove hash from URL
		let roomUrl = roomUrlParser.toString();
		const hashIndex = roomUrl.indexOf('#');
		if (hashIndex > -1) {
			roomUrl = roomUrl.substring(0, hashIndex);
		}

		let displayNameSet;

		// If displayName was provided via URL or Cookie, we are done.
		if (displayName) {
			displayNameSet = true;
		}
		// Otherwise pick a random name and mark as "not set".
		else {
			displayNameSet = false;
			displayName = randomName();
		}

		// Get current device info.
		const device = deviceInfo();

		store.dispatch(stateActions.setRoomUrl(roomUrl));

		store.dispatch(
			stateActions.setMe({ peerId, displayName, displayNameSet, device })
		);

		roomClient = new RoomClient({
			roomId,
			peerId,
			displayName,
			device,
			handlerName: handlerName,
			forceTcp,
			produce,
			consume,
			datachannel,
			mic,
			webcam,
			preferLocalCodecsOrder,
			forcePCMA,
			forceVP8,
			forceH264,
			forceVP9,
			forceAV1,
			enableWebcamLayers,
			enableSharingLayers,
			webcamScalabilityMode,
			sharingScalabilityMode,
			numWebcamSimulcastStreams,
			numSharingSimulcastStreams,
			videoContentHint,
			screenSharing4K,
			externalVideo,
			e2eKey,
			consumerReplicas,
			usePipeTransports,
			stats,
		});

		// NOTE: For debugging.
		(window as any).CLIENT = roomClient;
		(window as any).CC = roomClient;

		// Setup window debugging functions
		setupWindowDebugFunctions();
		
		// Mark as ready for rendering
		setIsReady(true);
	}

	function setupWindowDebugFunctions() {
		(window as any).__sendSdps = function () {
			if (roomClient._sendTransport) {
				logger.warn('>>> send transport local SDP offer:');
				logger.warn(
					(roomClient._sendTransport as any)._handler._pc.localDescription.sdp
				);

				logger.warn('>>> send transport remote SDP answer:');
				logger.warn(
					(roomClient._sendTransport as any)._handler._pc.remoteDescription.sdp
				);
			}
		};

		(window as any).__recvSdps = function () {
			if (roomClient._recvTransport) {
				logger.warn('>>> recv transport remote SDP offer:');
				logger.warn(
					(roomClient._recvTransport as any)._handler._pc.remoteDescription.sdp
				);

				logger.warn('>>> recv transport local SDP answer:');
				logger.warn(
					(roomClient._recvTransport as any)._handler._pc.localDescription.sdp
				);
			}
		};

		let dataChannelTestInterval: NodeJS.Timeout | null = null;

		(window as any).__startDataChannelTest = function () {
			let number = 0;

			const buffer = new ArrayBuffer(32);
			const view = new DataView(buffer);

			dataChannelTestInterval = setInterval(() => {
				if ((window as any).DP) {
					view.setUint32(0, number++);
					roomClient.sendChatMessage(buffer);
				}
			}, 100);
		};

		(window as any).__stopDataChannelTest = function () {
			if (dataChannelTestInterval) {
				clearInterval(dataChannelTestInterval);
			}

			const buffer = new ArrayBuffer(32);
			const view = new DataView(buffer);

			if ((window as any).DP) {
				view.setUint32(0, Math.pow(2, 32) - 1);
				(window as any).DP.send(buffer);
			}
		};

		(window as any).__testSctp = async function ({
			timeout = 100,
			bot = false,
		}: { timeout?: number; bot?: boolean } = {}) {
			let dp: any;

			if (!bot) {
				await (window as any).CLIENT.enableChatDataProducer();

				dp = (window as any).CLIENT._chatDataProducer;
			} else {
				await (window as any).CLIENT.enableBotDataProducer();

				dp = (window as any).CLIENT._botDataProducer;
			}

			logger.debug(
				'__testSctp() | DataProducer created [bot:%s, streamId:%d, readyState:%s]',
				bot ? 'true' : 'false',
				dp.sctpStreamParameters.streamId,
				dp.readyState
			);

			function send() {
				dp.send(`I am streamId ${dp.sctpStreamParameters.streamId}`);
			}

			if (dp.readyState === 'open') {
				send();
			} else {
				dp.on('open', () => {
					logger.debug(
						'testSctp() | DataChannel open [streamId:%d]',
						dp.sctpStreamParameters.streamId
					);

					send();
				});
			}

			setTimeout(
				() =>
					(window as any).__testSctp({ timeout, bot }),
				timeout
			);
		};

		setInterval(() => {
			if ((window as any).CLIENT._sendTransport) {
				(window as any).H1 =
					(window as any).CLIENT._sendTransport._handler;
				(window as any).PC1 =
					(window as any).CLIENT._sendTransport._handler._pc;
				(window as any).DP =
					(window as any).CLIENT._chatDataProducer;
			} else {
				delete (window as any).PC1;
				delete (window as any).DP;
			}

			if ((window as any).CLIENT._recvTransport) {
				(window as any).H2 =
					(window as any).CLIENT._recvTransport._handler;
				(window as any).PC2 =
					(window as any).CLIENT._recvTransport._handler._pc;
			} else {
				delete (window as any).PC2;
			}
		}, 2000);
	}

	return (
		<Provider store={store}>
			<RoomContext.Provider value={roomClient}>
				{isReady && <Room />}
			</RoomContext.Provider>
		</Provider>
	);
}
