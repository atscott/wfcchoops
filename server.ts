import {
	AngularNodeAppEngine,
	createNodeRequestHandler,
	isMainModule,
	writeResponseToNodeResponse,
} from '@angular/ssr/node';
import express from 'express';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const serverDistFolder = dirname(fileURLToPath(import.meta.url));
const browserDistFolder = resolve(serverDistFolder, '../browser');

const allowedHosts = [
	'localhost',
	'127.0.0.1',
	'*.run.app',
	'wfcchoops.com',
	'*.wfcchoops.com',
	'wfcchoops.org',
	'*.wfcchoops.org',
	'wfcchoops-f84d0.web.app',
	'wfcchoops-f84d0.firebaseapp.com',
	...(process.env['NG_ALLOWED_HOSTS']
		? process.env['NG_ALLOWED_HOSTS']
				.split(',')
				.map((host) => host.trim())
				.filter(Boolean)
		: []),
];

const server = express();
const angularApp = new AngularNodeAppEngine({ allowedHosts });

// Serve static files from /browser
server.use(
	express.static(browserDistFolder, {
		maxAge: '1y',
		index: false,
		redirect: false,
	}),
);

// Handle all other requests by rendering the Angular application
server.use((req, res, next) => {
	angularApp
		.handle(req)
		.then((response) =>
			response ? writeResponseToNodeResponse(response, res) : next(),
		)
		.catch(next);
});

if (isMainModule(import.meta.url)) {
	const port = Number(process.env['PORT'] || 3000);
	server.listen(port, '0.0.0.0', (error) => {
		if (error) {
			throw error;
		}
		console.log(`Node Express server listening on http://localhost:${port}`);
	});
}

export const reqHandler = createNodeRequestHandler(server);
export { server as app };

