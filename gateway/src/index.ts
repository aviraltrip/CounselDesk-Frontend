import { createApp } from './app.js';
import { config } from './config.js';

const app = createApp();
app.listen(config.PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`CounselDesk E4 Gateway listening on port ${config.PORT}`);
});
