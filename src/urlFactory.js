export function getProtooUrl({ roomId, peerId }) {
	return `wss://louis-wss.qode.world:4443/?roomId=${roomId}&peerId=${peerId}`;
}
