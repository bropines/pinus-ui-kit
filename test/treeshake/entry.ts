import { button, configureKit, portal } from '../../src/index';

configureKit({ prefix: 'ts' });
portal(button({ label: 'Only a button' }));
