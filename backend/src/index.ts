import { createApp } from './app';
import { loadConfig } from './config';
import { createDatabase } from './db/database';

const config = loadConfig();
const db = createDatabase(config.databasePath);
const app = createApp({ db, jwtSecret: config.jwtSecret, corsOrigin: config.corsOrigin });

app.listen(config.port, () => {
  console.log(`Ticketly API listening on http://localhost:${config.port}`);
});
