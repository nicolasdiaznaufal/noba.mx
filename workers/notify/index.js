import { EmailMessage } from 'cloudflare:email';
import { run } from './notify.js';

export default {
  async scheduled(event, env) {
    await run(env, event.scheduledTime, (from, to, raw) => new EmailMessage(from, to, raw));
  },
};
