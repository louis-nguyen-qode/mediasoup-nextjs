declare module 'random-string' {
	interface Options {
		length?: number;
		type?: 'base64' | 'url-safe' | 'numeric' | 'alphabetic' | 'alphanumeric';
	}

	function randomString(options?: Options): string;
	export = randomString;
}
