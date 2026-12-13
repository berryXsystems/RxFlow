import { lazy, type ComponentType, type LazyExoticComponent } from 'react';

type L = LazyExoticComponent<ComponentType>;
/** Full path -> screen. Paths missing here render the polished placeholder. */
export const SCREENS: Record<string, L> = {
  '/home': lazy(() => import('./pages/home/Overview')),
  '/home/activity': lazy(() => import('./pages/home/Activity')),
  '/home/attention': lazy(() => import('./pages/home/Attention')),
};
export const EXTRA: Record<string, L> = {};
