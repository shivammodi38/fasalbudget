import { defineConfig } from 'vite';
import { resolve } from 'node:path';

export default defineConfig({
  base: './',
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        farmSetup: resolve(__dirname, 'farm-setup.html'),
        findCrop: resolve(__dirname, 'find-crop.html'),
        farmingPlan: resolve(__dirname, 'farming-plan.html'),
        myPlans: resolve(__dirname, 'my-plans.html')
      }
    }
  }
});
