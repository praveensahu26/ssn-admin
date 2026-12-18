export const ROUTES = {
  root: '/',
  login: '/login',
  forgotPassword: '/forgot-password',
  verifyEmail: '/verify-email',
  resetPassword: '/reset-password',
  dashboard: '/dashboard',
  users: '/users',
  reporters: '/reporters',
  newsFeed: '/news-feed',
  newsFeedCreate: '/news-feed/create',
  adminNews: '/admin-news',
  campaigns: '/campaigns',
  chat: '/chat',
  settings: '/settings',
  reports: '/reports',
  categories: '/categories',
  notFound: '*',
} as const;

export type AppRoute = (typeof ROUTES)[keyof typeof ROUTES];
