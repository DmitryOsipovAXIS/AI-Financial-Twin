import { createApp } from './app';
import { env } from './config/env';

const app = createApp();

app.listen(env.port, () => {
  console.log(`AI Financial Twin API listening on port ${env.port}`);
});
